"use client";

import { useState } from "react";
import { useHarnessStore } from "@/lib/harness-store";
import { motionOptions, transitionOptions } from "@/lib/harness-presets";
import { MotionIcon, SparkIcon, TransitionIcon } from "./icons";

function EditorSkeleton() {
  return (
    <div className="mt-5 space-y-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={`skeleton-${index + 1}`}
          className="animate-pulse rounded-[30px] border border-[#4e381e12] bg-[linear-gradient(180deg,rgba(255,255,255,0.95),rgba(255,248,239,0.88))] p-5"
        >
          <div className="h-4 w-24 rounded-full bg-[#f0ded0]" />
          <div className="mt-4 h-8 w-2/3 rounded-2xl bg-[#ead7c8]" />
          <div className="mt-4 h-20 rounded-[22px] bg-[#f5e8dd]" />
          <div className="mt-4 h-32 rounded-[24px] bg-[#f7ece2]" />
        </div>
      ))}
    </div>
  );
}

function PipelineProgressPanel() {
  const masterPipeline = useHarnessStore((state) => state.masterPipeline);
  const renderJob = useHarnessStore((state) => state.renderJob);
  const continueMasterPipeline = useHarnessStore(
    (state) => state.continueMasterPipeline,
  );

  const stages = [
    { id: "script", label: "대본 작성 중..." },
    { id: "awaiting_confirmation", label: "대본 검수 대기 중(멈춤)" },
    { id: "assets", label: "이미지/음성 생성 중..." },
    { id: "render", label: "최종 합성 중..." },
  ] as const;

  const stageIndex = stages.findIndex((stage) => stage.id === masterPipeline.stage);
  const progress =
    masterPipeline.stage === "render"
      ? Math.max(masterPipeline.progress, renderJob.progress)
      : masterPipeline.progress;

  return (
    <section className="rounded-[28px] border border-[#f0d8c3] bg-[linear-gradient(180deg,rgba(255,251,247,0.98),rgba(255,243,233,0.94))] p-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#a07f64]">
            One-Click Pipeline
          </p>
          <p className="mt-2 text-lg font-semibold text-[#241d16]">
            {masterPipeline.message}
          </p>
        </div>

        {masterPipeline.stage === "awaiting_confirmation" ? (
          <button
            type="button"
            onClick={() => {
              void continueMasterPipeline();
            }}
            className="rounded-[20px] bg-[#1f1a14] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#34281e]"
          >
            계속하기
          </button>
        ) : null}
      </div>

      <div className="mt-4 h-3 rounded-full bg-[#eddccf]">
        <div
          className="h-3 rounded-full bg-[linear-gradient(90deg,#ff9d68,#ff7c52)] transition-all"
          style={{ width: `${Math.max(4, progress)}%` }}
        />
      </div>

      <div className="mt-4 grid gap-2 md:grid-cols-4">
        {stages.map((stage, index) => {
          const isActive = masterPipeline.stage === stage.id;
          const isPassed = stageIndex > index || masterPipeline.stage === "completed";

          return (
            <div
              key={stage.id}
              className={`rounded-[20px] border px-3 py-3 text-sm ${
                isActive
                  ? "border-[#ff7c52]/40 bg-[#fff0e6] text-[#9e4b1f]"
                  : isPassed
                    ? "border-[#d6c3b2] bg-white/80 text-[#4d4033]"
                    : "border-[#ead9c8] bg-white/55 text-[#907c68]"
              }`}
            >
              {stage.label}
            </div>
          );
        })}
      </div>

      {masterPipeline.stage === "awaiting_confirmation" ? (
        <p className="mt-4 rounded-[20px] border border-[#ead9c8] bg-white/74 px-4 py-3 text-sm leading-6 text-[#66594a]">
          대본 검수 및 수정 후 <span className="font-semibold">[계속하기]</span>{" "}
          버튼을 누르세요.
        </p>
      ) : null}

      {masterPipeline.error ? (
        <p className="mt-4 rounded-[20px] border border-[#f2c7b5] bg-[#fff1ee] px-4 py-3 text-sm leading-6 text-[#9d4528]">
          {masterPipeline.error}
        </p>
      ) : null}
    </section>
  );
}

function SceneSettingsPopover({
  sceneId,
  motion,
  transition,
  isOpen,
  onToggle,
}: {
  sceneId: string;
  motion: string;
  transition: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const updateScene = useHarnessStore((state) => state.updateScene);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onToggle();
        }}
        className="rounded-full border border-[#4e381e12] bg-white/86 px-3 py-2 text-xs font-medium text-[#6b5d4e] shadow-[0_12px_26px_rgba(58,41,24,0.08)]"
      >
        설정
      </button>

      {isOpen ? (
        <div
          onClick={(event) => event.stopPropagation()}
          className="absolute right-0 top-12 z-20 w-72 rounded-[24px] border border-[#ead9c8] bg-[#fffaf5] p-4 shadow-[0_22px_60px_rgba(58,41,24,0.16)]"
        >
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <MotionIcon className="h-4 w-4 text-[#ff7c52]" />
                <p className="text-sm font-semibold text-[#241d16]">카메라 모션</p>
              </div>
              <select
                value={motion}
                onChange={(event) =>
                  updateScene(sceneId, { motion: event.target.value })
                }
                className="mt-3 w-full rounded-2xl border border-[#ead9c8] bg-white px-3 py-3 text-sm font-medium text-[#2a221b] outline-none"
              >
                {motionOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <TransitionIcon className="h-4 w-4 text-[#ff7c52]" />
                <p className="text-sm font-semibold text-[#241d16]">전환 효과</p>
              </div>
              <select
                value={transition}
                onChange={(event) =>
                  updateScene(sceneId, { transition: event.target.value })
                }
                className="mt-3 w-full rounded-2xl border border-[#ead9c8] bg-white px-3 py-3 text-sm font-medium text-[#2a221b] outline-none"
              >
                {transitionOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function SceneBlockEditor() {
  const [openSettingsId, setOpenSettingsId] = useState<string | null>(null);
  const scenes = useHarnessStore((state) => state.scenes);
  const seoMetadata = useHarnessStore((state) => state.seoMetadata);
  const globalSettings = useHarnessStore((state) => state.globalSettings);
  const activeSceneId = useHarnessStore((state) => state.activeSceneId);
  const isGeneratingScript = useHarnessStore(
    (state) => state.isGeneratingScript,
  );
  const promptInput = useHarnessStore((state) => state.promptInput);
  const isAdvancedMode = useHarnessStore((state) => state.isAdvancedMode);
  const masterPipeline = useHarnessStore((state) => state.masterPipeline);
  const updatePromptInput = useHarnessStore((state) => state.updatePromptInput);
  const updateScene = useHarnessStore((state) => state.updateScene);
  const selectScene = useHarnessStore((state) => state.selectScene);
  const generateScript = useHarnessStore((state) => state.generateScript);
  const setPauseAfterScriptGeneration = useHarnessStore(
    (state) => state.setPauseAfterScriptGeneration,
  );
  const runMasterPipeline = useHarnessStore((state) => state.runMasterPipeline);

  return (
    <section className="glass-panel rounded-[32px] p-5 lg:p-6">
      <div className="flex flex-col gap-4 border-b border-[#4e381e14] pb-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-[#8f7f6c]">
              Script Control
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#1f1a14]">
              프롬프트 한 줄로 초안 만들기
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[#66594a]">
              키워드 입력 한 번으로 대본부터 렌더까지 자동으로 넘길 수 있고,
              검수 모드를 켜면 대본 단계에서 잠시 멈춘 뒤 승인 후 다음 단계로
              넘어갑니다.
            </p>
          </div>

          <div className="flex flex-col gap-3 xl:items-end">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isGeneratingScript || masterPipeline.isRunning}
                onClick={() => {
                  void generateScript();
                }}
                className="inline-flex items-center justify-center gap-2 rounded-[22px] border border-[#4e381e12] bg-white/72 px-5 py-3 text-sm font-medium text-[#241d16] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                <SparkIcon className="h-4 w-4 text-[#ff7c52]" />
                {isGeneratingScript ? "대본 생성 중..." : "Gemini 대본 생성"}
              </button>
              <button
                type="button"
                disabled={isGeneratingScript || masterPipeline.isRunning}
                onClick={() => {
                  void runMasterPipeline();
                }}
                className="inline-flex items-center justify-center gap-2 rounded-[22px] bg-[#1f1a14] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#34281e] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <SparkIcon className="h-4 w-4" />
                {masterPipeline.isRunning
                  ? "원클릭 마스터 실행 중..."
                  : "원클릭 마스터 생성"}
              </button>
            </div>
            <label className="inline-flex items-center gap-2 rounded-full border border-[#ead9c8] bg-white/72 px-3 py-2 text-sm text-[#5f5245]">
              <input
                type="checkbox"
                checked={masterPipeline.pauseAfterScriptGeneration}
                onChange={(event) =>
                  setPauseAfterScriptGeneration(event.target.checked)
                }
                className="h-4 w-4 accent-[#ff7c52]"
              />
              대본 생성 후 일시정지 (검수 모드)
            </label>
          </div>
        </div>

        <div className="rounded-[28px] border border-[#ffcfb8] bg-[linear-gradient(180deg,rgba(255,247,240,0.96),rgba(255,239,225,0.92))] p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#a07f64]">
            Prompt Input
          </p>
          <textarea
            value={promptInput}
            onChange={(event) => updatePromptInput(event.target.value)}
            placeholder="예: 남편이 보고 바로 공유하게 되는 따뜻한 공감형 숏폼으로 만들어줘."
            className="mt-3 min-h-[120px] w-full rounded-[24px] border border-[#ead9c8] bg-white px-4 py-4 text-base leading-7 text-[#352c22] outline-none"
          />
        </div>

        <PipelineProgressPanel />

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-[22px] border border-[#4e381e10] bg-white/72 px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#9c8b76]">
              Runtime
            </p>
            <p className="mt-2 text-lg font-semibold text-[#2a221b]">
              {globalSettings.duration}
            </p>
          </div>
          <div className="rounded-[22px] border border-[#4e381e10] bg-white/72 px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#9c8b76]">
              Caption
            </p>
            <p className="mt-2 text-lg font-semibold text-[#2a221b]">
              {globalSettings.captionStyle}
            </p>
          </div>
          <div className="rounded-[22px] border border-[#4e381e10] bg-white/72 px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#9c8b76]">
              Search Seed
            </p>
            <p className="mt-2 text-sm font-semibold text-[#2a221b]">
              {globalSettings.searchSeed}
            </p>
          </div>
        </div>
      </div>

      {isGeneratingScript ? (
        <EditorSkeleton />
      ) : (
        <div className="mt-5">
          {scenes.map((scene, index) => {
            const isActive = activeSceneId === scene.id;
            const isOpen = openSettingsId === scene.id;

            return (
              <div key={scene.id} className="group">
                <article
                  onClick={() => {
                    selectScene(scene.id);
                    if (!isOpen) {
                      setOpenSettingsId(null);
                    }
                  }}
                  className={`group relative rounded-[30px] border p-5 shadow-[0_16px_36px_rgba(80,53,23,0.08)] transition ${
                    isActive
                      ? "border-[#ff7c52]/40 bg-[linear-gradient(180deg,rgba(255,246,239,0.98),rgba(255,238,225,0.92))]"
                      : "border-[#4e381e12] bg-[linear-gradient(180deg,rgba(255,255,255,0.95),rgba(255,248,239,0.88))]"
                  }`}
                >
                  <div className="absolute right-5 top-5 z-10 opacity-0 transition group-hover:opacity-100">
                    <SceneSettingsPopover
                      sceneId={scene.id}
                      motion={scene.motion}
                      transition={scene.transition}
                      isOpen={isOpen}
                      onToggle={() =>
                        setOpenSettingsId((current) =>
                          current === scene.id ? null : scene.id,
                        )
                      }
                    />
                  </div>

                  <div className="max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#1f1a14] px-3 py-1 text-xs font-medium text-white">
                        {scene.tag}
                      </span>
                      <span className="rounded-full border border-[#4e381e10] bg-[#fff8f0] px-3 py-1 text-xs text-[#7a6b5b]">
                        {scene.purpose}
                      </span>
                      <span className="rounded-full border border-[#4e381e10] bg-[#fff8f0] px-3 py-1 text-xs text-[#7a6b5b]">
                        Voice {scene.voiceDurationLabel}
                      </span>
                    </div>

                    <h3 className="mt-4 text-[1.35rem] font-semibold tracking-[-0.04em] text-[#1f1a14]">
                      {scene.title}
                    </h3>

                    <label className="mt-4 block">
                      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#9c8b76]">
                        Scene Text
                      </span>
                      <textarea
                        value={scene.text}
                        onChange={(event) =>
                          updateScene(scene.id, { text: event.target.value })
                        }
                        className="mt-2 min-h-[132px] w-full rounded-[22px] border border-[#e7d5c6] bg-[#fffdf9] px-4 py-3 text-sm leading-7 text-[#352c22] outline-none"
                      />
                    </label>
                  </div>

                  <div className="mt-5 grid gap-4 2xl:grid-cols-[minmax(0,1fr)_280px]">
                    <label className="rounded-[24px] border border-dashed border-[#d4bba2] bg-[#fffdf9] p-4">
                      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#9c8b76]">
                        Flux Prompt Block
                      </span>
                      <textarea
                        value={scene.image_prompt}
                        onChange={(event) =>
                          updateScene(scene.id, {
                            image_prompt: event.target.value,
                          })
                        }
                        className="mt-3 min-h-[160px] w-full resize-none rounded-[20px] border border-[#ead9c8] bg-white px-4 py-3 text-sm leading-7 text-[#5a4e40] outline-none"
                      />
                    </label>

                    <div className="rounded-[24px] border border-[#4e381e10] bg-white/74 p-4">
                      <p className="text-sm font-semibold text-[#241d16]">
                        Caption Cue
                      </p>
                      <p className="mt-3 rounded-2xl bg-[#1f1a14] px-3 py-3 text-sm leading-6 text-[#fff7ef]">
                        {scene.captionCue}
                      </p>

                      <div className="mt-4 space-y-4">
                        <div>
                          <div className="flex items-center justify-between text-sm text-[#66594a]">
                            <span>오디오</span>
                            <span>{scene.voiceDurationLabel}</span>
                          </div>
                          <div className="mt-2 h-2 rounded-full bg-[#f3e6d9]">
                            <div
                              className="h-2 rounded-full bg-[linear-gradient(90deg,#ff9d68,#ff7c52)]"
                              style={{
                                width: `${Math.min(
                                  100,
                                  35 + scene.voiceDurationSeconds * 8,
                                )}%`,
                              }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-sm text-[#66594a]">
                            <span>이미지 노출</span>
                            <span>{scene.voiceDurationLabel}</span>
                          </div>
                          <div className="mt-2 h-2 rounded-full bg-[#f3e6d9]">
                            <div
                              className="h-2 rounded-full bg-[linear-gradient(90deg,#ffd18d,#f0aa62)]"
                              style={{
                                width: `${Math.min(
                                  100,
                                  38 + scene.voiceDurationSeconds * 8,
                                )}%`,
                              }}
                            />
                          </div>
                        </div>

                        {isAdvancedMode ? (
                          <div className="rounded-2xl border border-[#ead9c8] bg-[#fff9f3] px-3 py-3 text-xs text-[#7a6b5b]">
                            Motion {scene.motion} / Transition {scene.transition}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </article>

                {index < scenes.length - 1 ? (
                  <div className="flex items-center justify-center py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenSettingsId((current) =>
                          current === scene.id ? null : scene.id,
                        )
                      }
                      className={`rounded-full border px-4 py-2 text-xs font-medium shadow-[0_10px_28px_rgba(255,124,82,0.12)] transition ${
                        openSettingsId === scene.id
                          ? "border-[#ff7c52]/25 bg-[#fff7f1] text-[#a55325] opacity-100"
                          : "border-[#4e381e10] bg-white/40 text-[#a18c76] opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      {scene.transition}
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}

          <section className="mt-6 rounded-[28px] border border-[#4e381e12] bg-white/72 p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-[#8f7f6c]">
              SEO Metadata
            </p>
            <div className="mt-4 grid gap-3 xl:grid-cols-3">
              <div className="rounded-[22px] border border-[#4e381e10] bg-[#fff8f0] p-4">
                <p className="text-sm font-semibold text-[#241d16]">
                  YouTube Title
                </p>
                <p className="mt-2 text-sm leading-6 text-[#66594a]">
                  {seoMetadata.youtube_title}
                </p>
              </div>
              <div className="rounded-[22px] border border-[#4e381e10] bg-[#fff8f0] p-4">
                <p className="text-sm font-semibold text-[#241d16]">
                  Insta Caption
                </p>
                <p className="mt-2 text-sm leading-6 text-[#66594a]">
                  {seoMetadata.insta_caption}
                </p>
              </div>
              <div className="rounded-[22px] border border-[#4e381e10] bg-[#fff8f0] p-4">
                <p className="text-sm font-semibold text-[#241d16]">AEO Summary</p>
                <p className="mt-2 text-sm leading-6 text-[#66594a]">
                  {seoMetadata.aeo_summary}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
