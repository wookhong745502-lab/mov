"use client";

import { create } from "zustand";
import {
  activePreset,
  buildCaptionCue,
  buildDefaultSeoMetadata,
  createInitialSceneAssets,
  createInitialScenes,
  estimateVoiceDurationSeconds,
  formatDurationLabel,
  getPresetById,
  type GenerateScriptRequest,
  type GenerateScriptResponse,
  type GlobalSettings,
  type RenderJobStatus,
  type SceneAssetState,
  type SceneDraft,
  type SeoMetadata,
  viralPresets,
} from "@/lib/harness-presets";
import {
  generateSceneVoice as generateVoiceFromWorker,
  getSceneImageResult,
  getSceneImageStatus,
  submitSceneImage,
} from "@/lib/media-worker-client";
import {
  getRenderVideoStatus,
  submitRenderVideo as submitRenderVideoJob,
} from "@/lib/render-client";
import { sleep } from "@/lib/sleep";

type ToastState = {
  title: string;
  message: string;
};

export type FishVoiceOption = {
  id: string;
  label: string;
  concept: string;
  description: string;
  languages: string[];
  tags: string[];
  likeCount: number;
};

type ScenePatch = Partial<
  Pick<
    SceneDraft,
    | "text"
    | "image_prompt"
    | "motion"
    | "transition"
    | "cast_type"
    | "caption_chunks"
    | "highlight_words"
    | "shot_type"
    | "emotion_tone"
    | "search_hook_text"
  >
>;

type RenderJobState = {
  status: "idle" | "submitting" | RenderJobStatus;
  jobId: string | null;
  progress: number;
  message: string;
  outputUrl: string | null;
  thumbnailUrl: string | null;
  manifestUrl: string | null;
  error: string | null;
};

type MasterPipelineStage =
  | "idle"
  | "script"
  | "awaiting_confirmation"
  | "assets"
  | "render"
  | "completed"
  | "error";

type MasterPipelineState = {
  stage: MasterPipelineStage;
  progress: number;
  message: string;
  pauseAfterScriptGeneration: boolean;
  isRunning: boolean;
  error: string | null;
};

type HarnessStore = {
  presets: typeof viralPresets;
  selectedPresetId: string;
  globalSettings: GlobalSettings;
  promptInput: string;
  isAdvancedMode: boolean;
  scenes: SceneDraft[];
  seoMetadata: SeoMetadata;
  activeSceneId: string;
  fishVoiceReferenceId: string;
  fishVoiceOptions: FishVoiceOption[];
  isLoadingFishVoices: boolean;
  sceneAssets: Record<string, SceneAssetState>;
  renderJob: RenderJobState;
  masterPipeline: MasterPipelineState;
  isGeneratingScript: boolean;
  toast: ToastState | null;
  applyPreset: (presetId: string) => void;
  setAdvancedMode: (value: boolean) => void;
  updatePromptInput: (value: string) => void;
  updateGlobalSetting: <K extends keyof GlobalSettings>(
    field: K,
    value: GlobalSettings[K],
  ) => void;
  loadFishVoiceOptions: () => Promise<void>;
  updateFishVoiceReferenceId: (value: string) => void;
  updateScene: (sceneId: string, patch: ScenePatch) => void;
  selectScene: (sceneId: string) => void;
  setPauseAfterScriptGeneration: (value: boolean) => void;
  generateScript: () => Promise<boolean>;
  retryGenerateScript: () => Promise<boolean>;
  generateSceneImage: (sceneId: string) => Promise<boolean>;
  retrySceneImage: (sceneId: string) => Promise<boolean>;
  generateSceneVoice: (sceneId: string) => Promise<boolean>;
  retrySceneVoice: (sceneId: string) => Promise<boolean>;
  submitRenderVideo: () => Promise<boolean>;
  retryRenderVideo: () => Promise<boolean>;
  runMasterPipeline: () => Promise<void>;
  continueMasterPipeline: () => Promise<void>;
  dismissToast: () => void;
};

function normalizeCaptionChunks(text: string, captionChunks?: string[]) {
  if (captionChunks?.length) {
    return captionChunks.filter(Boolean).slice(0, 5);
  }

  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(/[,.!?]|그리고|그래서|하지만/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .flatMap((chunk) => {
      if (chunk.length <= 12) {
        return [chunk];
      }

      const words = chunk.split(" ");
      const parts: string[] = [];
      let current = "";

      for (const word of words) {
        const next = current ? `${current} ${word}` : word;
        if (next.length > 12 && current) {
          parts.push(current);
          current = word;
        } else {
          current = next;
        }
      }

      if (current) {
        parts.push(current);
      }

      return parts;
    })
    .slice(0, 4);
}

function syncScene(scene: SceneDraft, settings: GlobalSettings) {
  const voiceDurationSeconds = estimateVoiceDurationSeconds(scene.text);
  const captionChunks = normalizeCaptionChunks(scene.text, scene.caption_chunks);

  return {
    ...scene,
    caption_chunks: captionChunks,
    highlight_words: scene.highlight_words.filter(Boolean).slice(0, 4),
    search_hook_text: scene.search_hook_text || settings.searchSeed,
    voiceDurationSeconds,
    voiceDurationLabel: formatDurationLabel(voiceDurationSeconds),
    captionCue: buildCaptionCue(
      settings.captionStyle,
      scene.text,
      scene.purpose,
      captionChunks,
    ),
  };
}

function isGenerateScriptResponse(value: unknown): value is GenerateScriptResponse {
  if (!value || typeof value !== "object") {
    return false;
  }

  const response = value as GenerateScriptResponse;

  if (!Array.isArray(response.scenes) || !response.seo_metadata) {
    return false;
  }

  const hasValidScenes = response.scenes.every(
    (scene) =>
      typeof scene?.text === "string" &&
      typeof scene?.image_prompt === "string" &&
      typeof scene?.motion === "string" &&
      typeof scene?.transition === "string" &&
      typeof scene?.cast_type === "string" &&
      Array.isArray(scene?.caption_chunks) &&
      scene.caption_chunks.every((chunk) => typeof chunk === "string") &&
      Array.isArray(scene?.highlight_words) &&
      scene.highlight_words.every((word) => typeof word === "string") &&
      typeof scene?.shot_type === "string" &&
      typeof scene?.emotion_tone === "string" &&
      typeof scene?.search_hook_text === "string",
  );

  const metadata = response.seo_metadata;
  const hasValidMetadata =
    typeof metadata.youtube_title === "string" &&
    typeof metadata.insta_caption === "string" &&
    typeof metadata.aeo_summary === "string";

  return (
    typeof response.suggested_preset_id === "string" &&
    hasValidScenes &&
    hasValidMetadata
  );
}

function getSceneById(state: Pick<HarnessStore, "scenes">, sceneId: string) {
  return state.scenes.find((scene) => scene.id === sceneId);
}

function createIdleRenderJob(): RenderJobState {
  return {
    status: "idle",
    jobId: null,
    progress: 0,
    message: "렌더 대기 중",
    outputUrl: null,
    thumbnailUrl: null,
    manifestUrl: null,
    error: null,
  };
}

function createIdleMasterPipeline(): MasterPipelineState {
  return {
    stage: "idle",
    progress: 0,
    message: "원클릭 마스터 생성 대기 중",
    pauseAfterScriptGeneration: true,
    isRunning: false,
    error: null,
  };
}

function buildPresetState(presetId: string, currentScenes: SceneDraft[]) {
  const preset = getPresetById(presetId);

  return {
    selectedPresetId: preset.id,
    globalSettings: { ...preset.globalSettings },
    scenes: currentScenes.map((scene) =>
      syncScene(
        {
          ...scene,
          motion: preset.globalSettings.motion,
          transition: preset.globalSettings.transition,
          search_hook_text: preset.globalSettings.searchSeed,
        },
        preset.globalSettings,
      ),
    ),
    seoMetadata: buildDefaultSeoMetadata(preset),
  };
}

export const useHarnessStore = create<HarnessStore>((set, get) => ({
  presets: viralPresets,
  selectedPresetId: activePreset.id,
  globalSettings: { ...activePreset.globalSettings },
  promptInput:
    "남편이 바로 공감하고 저장하고 싶어지는 문피스 임산부 바디필로우 숏폼을 만들어줘.",
  isAdvancedMode: false,
  scenes: createInitialScenes(activePreset.globalSettings),
  seoMetadata: buildDefaultSeoMetadata(activePreset),
  activeSceneId: "scene-01",
  fishVoiceReferenceId: "",
  fishVoiceOptions: [],
  isLoadingFishVoices: false,
  sceneAssets: createInitialSceneAssets(createInitialScenes(activePreset.globalSettings)),
  renderJob: createIdleRenderJob(),
  masterPipeline: createIdleMasterPipeline(),
  isGeneratingScript: false,
  toast: null,
  applyPreset: (presetId) => {
    set((state) => ({
      ...buildPresetState(presetId, state.scenes),
      toast: null,
    }));
  },
  setAdvancedMode: (value) => {
    set({ isAdvancedMode: value });
  },
  updatePromptInput: (value) => {
    set({ promptInput: value });
  },
  updateGlobalSetting: (field, value) => {
    set((state) => {
      const nextSettings = {
        ...state.globalSettings,
        [field]: value,
      };

      const nextScenes = state.scenes.map((scene) =>
        syncScene(
          {
            ...scene,
            motion: field === "motion" ? String(value) : scene.motion,
            transition: field === "transition" ? String(value) : scene.transition,
            search_hook_text:
              field === "searchSeed" ? String(value) : scene.search_hook_text,
          },
          nextSettings,
        ),
      );

      return {
        globalSettings: nextSettings,
        scenes: nextScenes,
      };
    });
  },
  loadFishVoiceOptions: async () => {
    if (get().isLoadingFishVoices || get().fishVoiceOptions.length > 0) {
      return;
    }

    set({ isLoadingFishVoices: true });

    try {
      const response = await fetch("/api/fish-voices", { method: "GET" });
      const raw = await response.text();
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;

      if (!response.ok) {
        const message =
          parsed && typeof parsed === "object" && "error" in parsed
            ? String(parsed.error)
            : "Fish 보이스 목록을 불러오지 못했습니다.";

        throw new Error(message);
      }

      const voices =
        parsed &&
        typeof parsed === "object" &&
        "voices" in parsed &&
        Array.isArray(parsed.voices)
          ? (parsed.voices as FishVoiceOption[])
          : [];

      set({
        fishVoiceOptions: voices,
        isLoadingFishVoices: false,
      });
    } catch (error) {
      set({
        isLoadingFishVoices: false,
        toast: {
          title: "Fish 보이스 목록 로드 실패",
          message:
            error instanceof Error
              ? `${error.message} 잠시 후 다시 시도할 수 있어요.`
              : "Fish 보이스 목록을 불러오는 중 오류가 발생했습니다.",
        },
      });
    }
  },
  updateFishVoiceReferenceId: (value) => {
    set({ fishVoiceReferenceId: value });
  },
  setPauseAfterScriptGeneration: (value) => {
    set((state) => ({
      masterPipeline: {
        ...state.masterPipeline,
        pauseAfterScriptGeneration: value,
      },
    }));
  },
  updateScene: (sceneId, patch) => {
    set((state) => ({
      scenes: state.scenes.map((scene) =>
        scene.id === sceneId ? syncScene({ ...scene, ...patch }, state.globalSettings) : scene,
      ),
    }));
  },
  selectScene: (sceneId) => set({ activeSceneId: sceneId }),
  generateScript: async () => {
    const state = get();
    const preset = getPresetById(state.selectedPresetId);
    const payload: GenerateScriptRequest = {
      presetId: preset.id,
      presetLabel: preset.label,
      sceneCount: state.scenes.length,
      promptInput: state.promptInput,
      globalSettings: { ...state.globalSettings },
      sceneBlueprints: state.scenes.map(({ id, tag, title, purpose }) => ({
        id,
        tag,
        title,
        purpose,
      })),
    };

    set({
      isGeneratingScript: true,
      toast: null,
    });

    try {
      const response = await fetch("/api/generate-script", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const raw = await response.text();
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;

      if (!response.ok) {
        const message =
          parsed && typeof parsed === "object" && "error" in parsed
            ? String(parsed.error)
            : "Gemini 대본 생성에 실패했습니다.";

        throw new Error(message);
      }

      if (!isGenerateScriptResponse(parsed)) {
        throw new Error("Gemini 응답이 확장 JSON 스키마와 맞지 않습니다.");
      }

      set((current) => {
        const recommendedState = buildPresetState(parsed.suggested_preset_id, current.scenes);
        const nextScenes = recommendedState.scenes.map((scene, index) =>
          syncScene(
            {
              ...scene,
              text: parsed.scenes[index]?.text ?? scene.text,
              image_prompt: parsed.scenes[index]?.image_prompt ?? scene.image_prompt,
              motion: parsed.scenes[index]?.motion ?? scene.motion,
              transition: parsed.scenes[index]?.transition ?? scene.transition,
              cast_type: parsed.scenes[index]?.cast_type ?? scene.cast_type,
              caption_chunks: parsed.scenes[index]?.caption_chunks ?? scene.caption_chunks,
              highlight_words:
                parsed.scenes[index]?.highlight_words ?? scene.highlight_words,
              shot_type: parsed.scenes[index]?.shot_type ?? scene.shot_type,
              emotion_tone: parsed.scenes[index]?.emotion_tone ?? scene.emotion_tone,
              search_hook_text:
                parsed.scenes[index]?.search_hook_text ?? scene.search_hook_text,
            },
            recommendedState.globalSettings,
          ),
        );

        return {
          selectedPresetId: recommendedState.selectedPresetId,
          globalSettings: recommendedState.globalSettings,
          scenes: nextScenes,
          seoMetadata: parsed.seo_metadata,
          activeSceneId: nextScenes[0]?.id ?? current.activeSceneId,
          isGeneratingScript: false,
        };
      });

      return true;
    } catch (error) {
      set({
        isGeneratingScript: false,
        toast: {
          title: "Gemini 대본 생성 실패",
          message:
            error instanceof Error
              ? `${error.message} Retry 버튼으로 같은 설정을 다시 보낼 수 있어요.`
              : "일시적인 오류가 발생했습니다. Retry로 다시 시도해 주세요.",
        },
      });
      return false;
    }
  },
  retryGenerateScript: async () => {
    set({ toast: null });
    return get().generateScript();
  },
  generateSceneImage: async (sceneId) => {
    const state = get();
    const scene = getSceneById(state, sceneId);
    const preset = getPresetById(state.selectedPresetId);

    if (!scene) {
      return false;
    }

    set((current) => ({
      sceneAssets: {
        ...current.sceneAssets,
        [sceneId]: {
          ...current.sceneAssets[sceneId],
          image: {
            ...current.sceneAssets[sceneId].image,
            status: "queued",
            requestId: null,
            url: null,
            prompt: null,
            queuePosition: null,
            logs: [],
            error: null,
            qualityNotes: [],
            candidateCount: 0,
            selectedVariantIndex: null,
          },
        },
      },
    }));

    try {
      let lastError: Error | null = null;

      for (let generationAttempt = 0; generationAttempt < 2; generationAttempt += 1) {
        try {
          const submit = await submitSceneImage({
            sceneId,
            presetLabel: preset.label,
            globalSettings: state.globalSettings,
            scene: {
              id: scene.id,
              tag: scene.tag,
              title: scene.title,
              purpose: scene.purpose,
              text: scene.text,
              image_prompt: scene.image_prompt,
              motion: scene.motion,
              transition: scene.transition,
              cast_type: scene.cast_type,
              caption_chunks: scene.caption_chunks,
              highlight_words: scene.highlight_words,
              shot_type: scene.shot_type,
              emotion_tone: scene.emotion_tone,
              search_hook_text: scene.search_hook_text,
            },
          });

          set((current) => ({
            sceneAssets: {
              ...current.sceneAssets,
              [sceneId]: {
                ...current.sceneAssets[sceneId],
                image: {
                  ...current.sceneAssets[sceneId].image,
                  status: "queued",
                  requestId: submit.requestId,
                  prompt: submit.prompt,
                  queuePosition: submit.queuePosition,
                },
              },
            },
          }));

          for (let attempt = 0; attempt < 50; attempt += 1) {
            const status = await getSceneImageStatus(submit.requestId);

            set((current) => ({
              sceneAssets: {
                ...current.sceneAssets,
                [sceneId]: {
                  ...current.sceneAssets[sceneId],
                  image: {
                    ...current.sceneAssets[sceneId].image,
                    status:
                      status.status === "COMPLETED"
                        ? "processing"
                        : status.status === "IN_PROGRESS"
                          ? "processing"
                          : status.status === "FAILED"
                            ? "error"
                            : "queued",
                    requestId: status.requestId,
                    queuePosition: status.queuePosition,
                    logs:
                      generationAttempt === 0
                        ? status.logs
                        : [`자동 재시도 ${generationAttempt + 1}회차`, ...status.logs],
                    error: status.error ?? null,
                  },
                },
              },
            }));

            if (status.status === "FAILED") {
              throw new Error(status.error ?? "Fal 이미지 생성에 실패했습니다.");
            }

            if (status.status === "COMPLETED") {
              const result = await getSceneImageResult(submit.requestId);

              if (!result.qualityGatePassed) {
                throw new Error(
                  result.qualityNotes[0] ?? "이미지 품질 게이트를 통과하지 못했습니다.",
                );
              }

              set((current) => ({
                sceneAssets: {
                  ...current.sceneAssets,
                  [sceneId]: {
                    ...current.sceneAssets[sceneId],
                    image: {
                      ...current.sceneAssets[sceneId].image,
                      status: "ready",
                      requestId: result.requestId,
                      url: result.imageUrl,
                      prompt: result.prompt,
                      queuePosition: null,
                      error: null,
                      qualityNotes: result.qualityNotes,
                      candidateCount: result.candidateCount,
                      selectedVariantIndex: result.selectedVariantIndex,
                    },
                  },
                },
              }));

              return true;
            }

            await sleep(1500);
          }

          throw new Error("Fal 이미지 생성 대기 시간이 초과되었습니다.");
        } catch (error) {
          lastError = error instanceof Error ? error : new Error("이미지 생성 실패");

          if (generationAttempt === 0) {
            set((current) => ({
              sceneAssets: {
                ...current.sceneAssets,
                [sceneId]: {
                  ...current.sceneAssets[sceneId],
                  image: {
                    ...current.sceneAssets[sceneId].image,
                    status: "processing",
                    logs: [
                      "품질 점검 또는 요청 실패로 자동 재시도를 진행합니다.",
                      ...current.sceneAssets[sceneId].image.logs,
                    ],
                    error: null,
                  },
                },
              },
            }));
            await sleep(900);
            continue;
          }
        }
      }

      throw lastError ?? new Error("이미지 생성에 실패했습니다.");
    } catch (error) {
      set((current) => ({
        sceneAssets: {
          ...current.sceneAssets,
          [sceneId]: {
            ...current.sceneAssets[sceneId],
            image: {
              ...current.sceneAssets[sceneId].image,
              status: "error",
              error:
                error instanceof Error
                  ? error.message
                  : "이미지 생성 중 오류가 발생했습니다.",
            },
          },
        },
        toast: {
          title: "이미지 생성 실패",
          message:
            error instanceof Error
              ? `${error.message} Retry로 다시 요청할 수 있어요.`
              : "Fal 이미지 생성 중 오류가 발생했습니다.",
        },
      }));
      return false;
    }
  },
  retrySceneImage: async (sceneId) => {
    return get().generateSceneImage(sceneId);
  },
  generateSceneVoice: async (sceneId) => {
    const state = get();
    const scene = getSceneById(state, sceneId);

    if (!scene) {
      return false;
    }

    if (!state.fishVoiceReferenceId.trim()) {
      set({
        toast: {
          title: "Fish Voice Reference ID 필요",
          message:
            "Fish Audio 음성 TTS에는 reference_id가 필요합니다. 좌측 패널에서 보이스를 선택하거나 직접 입력한 뒤 다시 시도해 주세요.",
        },
      });
      return false;
    }

    set((current) => ({
      sceneAssets: {
        ...current.sceneAssets,
        [sceneId]: {
          ...current.sceneAssets[sceneId],
          voice: {
            ...current.sceneAssets[sceneId].voice,
            status: "loading",
            audioDataUrl: null,
            error: null,
          },
        },
      },
    }));

    try {
      const result = await generateVoiceFromWorker({
        sceneId,
        text: scene.text,
        voiceTone: state.globalSettings.voiceTone,
        referenceId: state.fishVoiceReferenceId.trim(),
      });

      set((current) => ({
        sceneAssets: {
          ...current.sceneAssets,
          [sceneId]: {
            ...current.sceneAssets[sceneId],
            voice: {
              status: "ready",
              audioDataUrl: result.audioDataUrl,
              contentType: result.contentType,
              referenceId: result.referenceId,
              error: null,
            },
          },
        },
      }));
      return true;
    } catch (error) {
      set((current) => ({
        sceneAssets: {
          ...current.sceneAssets,
          [sceneId]: {
            ...current.sceneAssets[sceneId],
            voice: {
              ...current.sceneAssets[sceneId].voice,
              status: "error",
              error:
                error instanceof Error
                  ? error.message
                  : "Fish Audio 생성 중 오류가 발생했습니다.",
            },
          },
        },
        toast: {
          title: "보이스 생성 실패",
          message:
            error instanceof Error
              ? `${error.message} Retry로 다시 생성할 수 있어요.`
              : "Fish Audio 요청 중 오류가 발생했습니다.",
        },
      }));
      return false;
    }
  },
  retrySceneVoice: async (sceneId) => {
    return get().generateSceneVoice(sceneId);
  },
  submitRenderVideo: async () => {
    const state = get();
    const missingAssetScene = state.scenes.find((scene) => {
      const assets = state.sceneAssets[scene.id];
      return !assets?.image.url || !assets?.voice.audioDataUrl;
    });

    if (missingAssetScene) {
      set({
        activeSceneId: missingAssetScene.id,
        toast: {
          title: "렌더 자산이 부족합니다",
          message:
            "최종 렌더 전에는 모든 장면의 이미지와 보이스가 준비되어 있어야 합니다. 해당 장면부터 먼저 생성해 주세요.",
        },
      });
      return false;
    }

    set({
      renderJob: {
        status: "submitting",
        jobId: null,
        progress: 5,
        message: "렌더 작업을 제출하는 중",
        outputUrl: null,
        thumbnailUrl: null,
        manifestUrl: null,
        error: null,
      },
      toast: null,
    });

    try {
      const submit = await submitRenderVideoJob({
        presetId: state.selectedPresetId,
        presetLabel: getPresetById(state.selectedPresetId).label,
        globalSettings: state.globalSettings,
        seoMetadata: state.seoMetadata,
        scenes: state.scenes.map((scene) => ({
          id: scene.id,
          tag: scene.tag,
          title: scene.title,
          purpose: scene.purpose,
          text: scene.text,
          image_prompt: scene.image_prompt,
          motion: scene.motion,
          transition: scene.transition,
          voiceDurationSeconds: scene.voiceDurationSeconds,
          voiceDurationLabel: scene.voiceDurationLabel,
          cast_type: scene.cast_type,
          caption_chunks: scene.caption_chunks,
          highlight_words: scene.highlight_words,
          shot_type: scene.shot_type,
          emotion_tone: scene.emotion_tone,
          search_hook_text: scene.search_hook_text,
          imageUrl: state.sceneAssets[scene.id].image.url ?? "",
          audioDataUrl: state.sceneAssets[scene.id].voice.audioDataUrl ?? "",
        })),
      });

      set({
        renderJob: {
          status: submit.status,
          jobId: submit.jobId,
          progress: 12,
          message: "FFmpeg 렌더 큐에 등록됨",
          outputUrl: null,
          thumbnailUrl: null,
          manifestUrl: null,
          error: null,
        },
      });

      for (let attempt = 0; attempt < 180; attempt += 1) {
        const status = await getRenderVideoStatus(submit.jobId);

        set({
          renderJob: {
            status: status.status,
            jobId: status.jobId,
            progress: status.progress,
            message: status.message,
            outputUrl: status.outputUrl,
            thumbnailUrl: status.thumbnailUrl,
            manifestUrl: status.manifestUrl,
            error: status.error,
          },
        });

        if (status.status === "completed") {
          return true;
        }

        if (status.status === "error") {
          throw new Error(status.error ?? "영상 렌더가 실패했습니다.");
        }

        await sleep(2000);
      }

      throw new Error("렌더 상태 대기 시간이 초과되었습니다.");
    } catch (error) {
      set({
        renderJob: {
          status: "error",
          jobId: get().renderJob.jobId,
          progress: get().renderJob.progress,
          message: "렌더 실패",
          outputUrl: null,
          thumbnailUrl: null,
          manifestUrl: null,
          error:
            error instanceof Error
              ? error.message
              : "영상 렌더 중 오류가 발생했습니다.",
        },
        toast: {
          title: "영상 렌더 실패",
          message:
            error instanceof Error
              ? `${error.message} Retry로 같은 자산으로 다시 렌더할 수 있어요.`
              : "영상 렌더 중 오류가 발생했습니다.",
        },
      });
      return false;
    }
  },
  retryRenderVideo: async () => {
    return get().submitRenderVideo();
  },
  runMasterPipeline: async () => {
    set((state) => ({
      masterPipeline: {
        ...state.masterPipeline,
        stage: "script",
        progress: 18,
        message: "대본 작성 중...",
        isRunning: true,
        error: null,
      },
      toast: null,
    }));

    const scriptOk = await get().generateScript();

    if (!scriptOk) {
      set((state) => ({
        masterPipeline: {
          ...state.masterPipeline,
          stage: "error",
          progress: 100,
          message: "대본 생성 실패",
          isRunning: false,
          error: "대본 생성 단계에서 파이프라인이 중단되었습니다.",
        },
      }));
      return;
    }

    if (get().masterPipeline.pauseAfterScriptGeneration) {
      set((state) => ({
        masterPipeline: {
          ...state.masterPipeline,
          stage: "awaiting_confirmation",
          progress: 34,
          message: "대본 검수 대기 중(멈춤)",
          isRunning: false,
          error: null,
        },
      }));
      return;
    }

    await get().continueMasterPipeline();
  },
  continueMasterPipeline: async () => {
    const state = get();

    if (
      state.masterPipeline.stage !== "awaiting_confirmation" &&
      state.masterPipeline.stage !== "script"
    ) {
      return;
    }

    set((current) => ({
      masterPipeline: {
        ...current.masterPipeline,
        stage: "assets",
        progress: 42,
        message: "이미지/음성 생성 중...",
        isRunning: true,
        error: null,
      },
    }));

    const scenes = get().scenes;

    for (const [index, scene] of scenes.entries()) {
      const imageOk = await get().generateSceneImage(scene.id);
      const voiceOk = await get().generateSceneVoice(scene.id);

      if (!imageOk || !voiceOk) {
        set((current) => ({
          masterPipeline: {
            ...current.masterPipeline,
            stage: "error",
            progress: 100,
            message: "이미지/음성 생성 실패",
            isRunning: false,
            error: `${index + 1}번 장면 자산 생성에서 파이프라인이 중단되었습니다.`,
          },
        }));
        return;
      }

      set((current) => ({
        masterPipeline: {
          ...current.masterPipeline,
          stage: "assets",
          progress: 42 + Math.round(((index + 1) / scenes.length) * 28),
          message: "이미지/음성 생성 중...",
        },
      }));
    }

    set((current) => ({
      masterPipeline: {
        ...current.masterPipeline,
        stage: "render",
        progress: 74,
        message: "최종 합성 중...",
        isRunning: true,
        error: null,
      },
    }));

    const renderOk = await get().submitRenderVideo();

    if (!renderOk) {
      set((current) => ({
        masterPipeline: {
          ...current.masterPipeline,
          stage: "error",
          progress: 100,
          message: "최종 합성 실패",
          isRunning: false,
          error: "FFmpeg 렌더 단계에서 파이프라인이 중단되었습니다.",
        },
      }));
      return;
    }

    set((current) => ({
      masterPipeline: {
        ...current.masterPipeline,
        stage: "completed",
        progress: 100,
        message: "원클릭 마스터 생성 완료",
        isRunning: false,
        error: null,
      },
    }));
  },
  dismissToast: () => set({ toast: null }),
}));
