export type GlobalSettings = {
  duration: string;
  visualStyle: string;
  voiceTone: string;
  captionStyle: string;
  motion: string;
  transition: string;
  searchSeed: string;
};

export type ViralPreset = {
  id: string;
  label: string;
  summary: string;
  globalSettings: GlobalSettings;
};

export type SeoMetadata = {
  youtube_title: string;
  insta_caption: string;
  aeo_summary: string;
};

export type CastType =
  | "korean_pregnant_woman"
  | "korean_couple"
  | "husband_pov_share";

export type SceneDraft = {
  id: string;
  tag: string;
  title: string;
  purpose: string;
  text: string;
  image_prompt: string;
  motion: string;
  transition: string;
  voiceDurationSeconds: number;
  voiceDurationLabel: string;
  captionCue: string;
  cast_type: CastType;
  caption_chunks: string[];
  highlight_words: string[];
  shot_type: string;
  emotion_tone: string;
  search_hook_text: string;
};

export type GenerateScriptRequest = {
  presetId: string;
  presetLabel: string;
  sceneCount: number;
  promptInput: string;
  globalSettings: GlobalSettings;
  sceneBlueprints: Array<Pick<SceneDraft, "id" | "tag" | "title" | "purpose">>;
};

export type GenerateScriptResponse = {
  suggested_preset_id: string;
  scenes: Array<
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
  seo_metadata: SeoMetadata;
};

export type WorkerImageSubmitRequest = {
  sceneId: string;
  presetLabel: string;
  globalSettings: GlobalSettings;
  scene: Pick<
    SceneDraft,
    | "id"
    | "tag"
    | "title"
    | "purpose"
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
  >;
};

export type WorkerImageSubmitResponse = {
  requestId: string;
  queuePosition: number | null;
  prompt: string;
  modelId: string;
};

export type WorkerImageStatusResponse = {
  requestId: string;
  status: "IN_QUEUE" | "IN_PROGRESS" | "COMPLETED" | "FAILED";
  queuePosition: number | null;
  logs: string[];
  error?: string;
};

export type WorkerImageCandidate = {
  url: string;
  contentType: string | null;
  width: number | null;
  height: number | null;
  bytes: number | null;
  score: number;
};

export type WorkerImageResultResponse = {
  requestId: string;
  status: "COMPLETED";
  imageUrl: string;
  contentType: string | null;
  width: number | null;
  height: number | null;
  prompt: string;
  seed: number | null;
  selectedVariantIndex: number;
  candidateCount: number;
  qualityGatePassed: boolean;
  qualityNotes: string[];
  candidates: WorkerImageCandidate[];
};

export type WorkerVoiceRequest = {
  sceneId: string;
  text: string;
  voiceTone: string;
  referenceId: string;
};

export type WorkerVoiceResponse = {
  sceneId: string;
  audioDataUrl: string;
  contentType: string;
  referenceId: string;
  model: string;
};

export type SceneImageAsset = {
  status: "idle" | "queued" | "processing" | "ready" | "error";
  requestId: string | null;
  url: string | null;
  prompt: string | null;
  queuePosition: number | null;
  logs: string[];
  error: string | null;
  qualityNotes: string[];
  candidateCount: number;
  selectedVariantIndex: number | null;
};

export type SceneVoiceAsset = {
  status: "idle" | "loading" | "ready" | "error";
  audioDataUrl: string | null;
  contentType: string | null;
  referenceId: string | null;
  error: string | null;
};

export type SceneAssetState = {
  image: SceneImageAsset;
  voice: SceneVoiceAsset;
};

export const durationOptions = ["15s", "30s", "60s"] as const;
export const visualStyleOptions = ["시네마틱", "따뜻함", "실사"] as const;
export const voiceToneOptions = ["신뢰감", "경쾌함", "나긋나긋"] as const;
export const captionStyleOptions = [
  "다이내믹 자막",
  "배경박스 자막",
  "심플 자막",
] as const;
export const motionOptions = [
  "Fast Zoom",
  "Zoom In",
  "Zoom Out",
  "Slow Zoom Out",
  "Pan Right",
  "Pan Left",
  "Subtle Pan",
] as const;
export const transitionOptions = [
  "Glitch",
  "Cross Dissolve",
  "Flash",
  "Clean Cut",
] as const;

const sceneBlueprints = [
  {
    id: "scene-01",
    tag: "Hook",
    title: "경고형 후킹",
    purpose: "첫 2초 안에 스크롤을 멈추게 만드는 문제 제기와 긴장감",
  },
  {
    id: "scene-02",
    tag: "Pain",
    title: "수면 불편 디테일",
    purpose: "임산부의 현실적인 수면 통증 포인트를 공감형으로 전달",
  },
  {
    id: "scene-03",
    tag: "Relief",
    title: "문피스 솔루션",
    purpose: "바디필로우가 어떤 체감 변화를 만드는지 장면적으로 설명",
  },
  {
    id: "scene-04",
    tag: "CTA",
    title: "검색 유도 마감",
    purpose: "브랜드 검색과 구매 행동을 바로 유도하는 마감 컷",
  },
] as const;

const seedSceneCopy = [
  {
    text: "새벽마다 배를 받칠 곳이 없어서 잠이 깨는 순간, 임산부 수면은 생각보다 빨리 무너져요.",
    image_prompt:
      "Korean pregnant woman in her late 20s to mid 30s, natural black medium hair, soft beige homewear, realistic dawn bedroom in a Korean apartment, documentary-commercial photography, emotionally tense but elegant, anatomically accurate adult pregnancy portrait, premium body pillow campaign frame",
  },
  {
    text: "허리와 골반, 다리 사이가 한 번에 무너지면 누워 있어도 몸이 쉬지를 못해요.",
    image_prompt:
      "Korean pregnant woman side-sleeping and adjusting posture in a warm apartment bedroom, realistic bedding texture, focus on back hip and leg support, premium lifestyle advertising photo, anatomically accurate adult pregnancy posture, intimate but natural composition",
  },
  {
    text: "문피스 바디필로우는 배와 허리, 다리 라인을 한 번에 받쳐줘서 잠드는 자세를 편안하게 정리해줘요.",
    image_prompt:
      "Korean pregnant woman relaxing with a premium body pillow, calm smile, neutral cream bedding, modern Korean apartment interior, realistic commercial photography, fabric detail and comfort focus, anatomically accurate adult pregnant body proportions",
  },
  {
    text: "오늘 밤 수면 루틴을 바꾸고 싶다면 지금 문피스 임산부 바디필로우를 검색해보세요.",
    image_prompt:
      "Premium pregnancy body pillow hero frame with Korean pregnant woman in soft homewear, generous top safe area for a search bar overlay, warm and premium Korean home interior, realistic advertising photo, anatomically accurate adult subject, clean 9:16 composition",
  },
] as const;

export const viralPresets: ViralPreset[] = [
  {
    id: "warning-hook",
    label: "🚨 금기/경고 훅",
    summary: "문제 경고형 첫 컷으로 시선을 빠르게 붙잡는 하이텐션 구성",
    globalSettings: {
      duration: "15s",
      visualStyle: "시네마틱",
      voiceTone: "신뢰감",
      captionStyle: "다이내믹 자막",
      motion: "Fast Zoom",
      transition: "Glitch",
      searchSeed: "임산부 바디필로우 꼭 필요할까",
    },
  },
  {
    id: "husband-share",
    label: "👨‍👩‍👦 남편 저격(공유)",
    summary: "남편도 바로 이해하고 공유하게 만드는 공감형 설명 톤",
    globalSettings: {
      duration: "30s",
      visualStyle: "따뜻함",
      voiceTone: "경쾌함",
      captionStyle: "다이내믹 자막",
      motion: "Zoom In",
      transition: "Cross Dissolve",
      searchSeed: "남편이 꼭 봐야 할 임산부 수면 루틴",
    },
  },
  {
    id: "fact-check",
    label: "🔍 AEO 팩트체크",
    summary: "검색 유도와 설명력을 함께 잡는 정보형 구성",
    globalSettings: {
      duration: "60s",
      visualStyle: "실사",
      voiceTone: "신뢰감",
      captionStyle: "배경박스 자막",
      motion: "Pan Right",
      transition: "Clean Cut",
      searchSeed: "임산부 바디필로우 수면 자세 팩트체크",
    },
  },
  {
    id: "asmr",
    label: "😴 극락 ASMR",
    summary: "나긋하고 편안한 체류형 무드로 수면 전환을 보여주는 구성",
    globalSettings: {
      duration: "30s",
      visualStyle: "시네마틱",
      voiceTone: "나긋나긋",
      captionStyle: "심플 자막",
      motion: "Slow Zoom Out",
      transition: "Cross Dissolve",
      searchSeed: "임산부 숙면 ASMR 추천",
    },
  },
  {
    id: "real-empathy",
    label: "😭 현실 공감",
    summary: "수면 고충을 현실적으로 짚어주는 공감형 릴스 구성",
    globalSettings: {
      duration: "30s",
      visualStyle: "따뜻함",
      voiceTone: "경쾌함",
      captionStyle: "배경박스 자막",
      motion: "Subtle Pan",
      transition: "Cross Dissolve",
      searchSeed: "임산부 수면이 무너지는 진짜 이유",
    },
  },
  {
    id: "time-attack",
    label: "🎁 타임어택 할인",
    summary: "혜택과 긴박감을 강조하는 빠른 전환형 판매 구성",
    globalSettings: {
      duration: "15s",
      visualStyle: "실사",
      voiceTone: "경쾌함",
      captionStyle: "다이내믹 자막",
      motion: "Fast Zoom",
      transition: "Flash",
      searchSeed: "임산부 바디필로우 타임어택 할인",
    },
  },
];

export const activePreset = viralPresets[0];

export function getPresetById(presetId: string) {
  return viralPresets.find((preset) => preset.id === presetId) ?? activePreset;
}

export function estimateVoiceDurationSeconds(text: string) {
  const compact = text.replace(/\s+/g, "");
  const estimated = compact.length / 5.4;
  return Math.max(2.2, Math.round(estimated * 10) / 10);
}

export function formatDurationLabel(seconds: number) {
  return `${seconds.toFixed(1)}s`;
}

function splitCaptionChunks(text: string) {
  const normalized = text.replace(/\s+/g, " ").trim();
  const sentenceChunks = normalized
    .split(/[.!?]|다요|해요|해요\./)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  const base = sentenceChunks.length ? sentenceChunks : [normalized];
  const result: string[] = [];

  for (const chunk of base) {
    if (chunk.length <= 14) {
      result.push(chunk);
      continue;
    }

    const words = chunk.split(" ");
    let current = "";

    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (next.length > 12 && current) {
        result.push(current);
        current = word;
      } else {
        current = next;
      }
    }

    if (current) {
      result.push(current);
    }
  }

  return result.slice(0, 4);
}

function dedupeHighlights(text: string) {
  const prioritized = [
    "남편",
    "임산부",
    "수면",
    "숙면",
    "허리",
    "골반",
    "다리",
    "바디필로우",
    "문피스",
    "할인",
    "새벽",
    "검색",
  ];

  return prioritized.filter((word) => text.includes(word)).slice(0, 3);
}

function inferCastType(presetId: string, sceneTag: string): CastType {
  if (presetId === "husband-share") {
    return sceneTag === "Pain" ? "husband_pov_share" : "korean_couple";
  }

  return "korean_pregnant_woman";
}

function inferShotType(sceneTag: string) {
  switch (sceneTag) {
    case "Hook":
      return "tight-emotional-close-up";
    case "Pain":
      return "side-sleep-detail-shot";
    case "Relief":
      return "comfort-medium-shot";
    case "CTA":
      return "hero-product-shot";
    default:
      return "commercial-medium-shot";
  }
}

function inferEmotionTone(presetId: string, sceneTag: string) {
  if (sceneTag === "CTA") {
    return presetId === "time-attack" ? "urgent-conversion" : "warm-conversion";
  }

  switch (presetId) {
    case "warning-hook":
      return "tense-attention";
    case "husband-share":
      return "warm-shared-concern";
    case "fact-check":
      return "trustworthy-informative";
    case "asmr":
      return "gentle-relief";
    case "real-empathy":
      return "relatable-empathy";
    case "time-attack":
      return "fast-energetic";
    default:
      return "balanced-commercial";
  }
}

function inferSearchHookText(preset: ViralPreset, sceneTag: string) {
  if (sceneTag === "Hook") {
    return preset.globalSettings.searchSeed;
  }

  if (sceneTag === "CTA") {
    return "문피스 임산부 바디필로우";
  }

  return preset.globalSettings.searchSeed;
}

export function buildCaptionCue(
  captionStyle: string,
  text: string,
  purpose: string,
  captionChunks?: string[],
) {
  const chunks = captionChunks?.length ? captionChunks : splitCaptionChunks(text);
  const summary = chunks.slice(0, 2).join(" / ");
  return `${captionStyle} · ${summary || text.slice(0, 26)} · ${purpose}`;
}

function createSceneMeta(preset: ViralPreset, blueprint: (typeof sceneBlueprints)[number], text: string) {
  const captionChunks = splitCaptionChunks(text);

  return {
    cast_type: inferCastType(preset.id, blueprint.tag),
    caption_chunks: captionChunks,
    highlight_words: dedupeHighlights(text),
    shot_type: inferShotType(blueprint.tag),
    emotion_tone: inferEmotionTone(preset.id, blueprint.tag),
    search_hook_text: inferSearchHookText(preset, blueprint.tag),
  } satisfies Pick<
    SceneDraft,
    | "cast_type"
    | "caption_chunks"
    | "highlight_words"
    | "shot_type"
    | "emotion_tone"
    | "search_hook_text"
  >;
}

export function createInitialScenes(settings: GlobalSettings): SceneDraft[] {
  const preset =
    viralPresets.find((item) => item.globalSettings.searchSeed === settings.searchSeed) ??
    activePreset;

  return sceneBlueprints.map((blueprint, index) => {
    const copy = seedSceneCopy[index];
    const voiceDurationSeconds = estimateVoiceDurationSeconds(copy.text);
    const meta = createSceneMeta(preset, blueprint, copy.text);

    return {
      ...blueprint,
      text: copy.text,
      image_prompt: copy.image_prompt,
      motion: settings.motion,
      transition: settings.transition,
      voiceDurationSeconds,
      voiceDurationLabel: formatDurationLabel(voiceDurationSeconds),
      captionCue: buildCaptionCue(
        settings.captionStyle,
        copy.text,
        blueprint.purpose,
        meta.caption_chunks,
      ),
      ...meta,
    };
  });
}

export function buildDefaultSeoMetadata(preset: ViralPreset): SeoMetadata {
  return {
    youtube_title: `${preset.label} | 문피스 임산부 바디필로우 수면 루틴 제안`,
    insta_caption: `${preset.label} 무드로 바로 써볼 수 있는 문피스 숏폼 초안입니다. 오늘 밤 수면 루틴을 바꾸고 싶다면 문피스 임산부 바디필로우를 검색해보세요. #문피스 #임산부바디필로우 #임산부숙면`,
    aeo_summary: `${preset.globalSettings.searchSeed} 검색 의도에 맞춰 문피스 바디필로우의 수면 보조 역할과 사용 포인트를 설명하는 검색형 요약입니다.`,
  };
}

export function calculateTotalDurationSeconds(scenes: SceneDraft[]) {
  return scenes.reduce((sum, scene) => sum + scene.voiceDurationSeconds, 0);
}

export function buildRenderPulse(settings: GlobalSettings, scenes: SceneDraft[]) {
  return [
    { label: "포맷", value: "9:16 / Reels / Shorts" },
    { label: "러닝타임", value: `${formatDurationLabel(calculateTotalDurationSeconds(scenes))} 추정` },
    { label: "검색창 레이어", value: "ON" },
    { label: "컷 전환", value: `기본 ${settings.transition}` },
  ];
}

export function createEmptySceneAssetState(): SceneAssetState {
  return {
    image: {
      status: "idle",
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
    voice: {
      status: "idle",
      audioDataUrl: null,
      contentType: null,
      referenceId: null,
      error: null,
    },
  };
}

export function createInitialSceneAssets(scenes: SceneDraft[]) {
  return Object.fromEntries(
    scenes.map((scene) => [scene.id, createEmptySceneAssetState()]),
  ) as Record<string, SceneAssetState>;
}

export type RenderSceneInput = {
  id: string;
  tag: string;
  title: string;
  purpose: string;
  text: string;
  image_prompt: string;
  motion: string;
  transition: string;
  voiceDurationSeconds: number;
  voiceDurationLabel: string;
  cast_type: CastType;
  caption_chunks: string[];
  highlight_words: string[];
  shot_type: string;
  emotion_tone: string;
  search_hook_text: string;
  imageUrl: string;
  audioDataUrl: string;
};

export type RenderVideoRequest = {
  presetId: string;
  presetLabel: string;
  globalSettings: GlobalSettings;
  seoMetadata: SeoMetadata;
  scenes: RenderSceneInput[];
};

export type RenderJobStatus = "queued" | "processing" | "completed" | "error";

export type RenderVideoSubmitResponse = {
  jobId: string;
  status: RenderJobStatus;
};

export type RenderVideoStatusResponse = {
  jobId: string;
  status: RenderJobStatus;
  progress: number;
  message: string;
  outputUrl: string | null;
  thumbnailUrl: string | null;
  manifestUrl: string | null;
  error: string | null;
  updatedAt: string;
};
