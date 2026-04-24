/* eslint-disable @next/next/no-img-element */
"use client";

import { useDeferredValue } from "react";
import { useHarnessStore } from "@/lib/harness-store";
import {
  calculateTotalDurationSeconds,
  formatDurationLabel,
} from "@/lib/harness-presets";
import { PlayIcon, SparkIcon } from "./icons";

function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: "neutral" | "warm" | "danger" | "success";
}) {
  const styles = {
    neutral: "bg-white/10 text-white/74",
    warm: "bg-[#fff0e6] text-[#9e4b1f]",
    danger: "bg-[#3c201d] text-[#ffb09b]",
    success: "bg-[#183126] text-[#91e3b5]",
  } satisfies Record<string, string>;

  return (
    <span className={`rounded-full px-3 py-1.5 text-xs ${styles[tone]}`}>
      {label}
    </span>
  );
}

export function QuickPreviewPlayer() {
  const scenes = useHarnessStore((state) => state.scenes);
  const seoMetadata = useHarnessStore((state) => state.seoMetadata);
  const globalSettings = useHarnessStore((state) => state.globalSettings);
  const activeSceneId = useHarnessStore((state) => state.activeSceneId);
  const sceneAssets = useHarnessStore((state) => state.sceneAssets);
  const renderJob = useHarnessStore((state) => state.renderJob);
  const selectScene = useHarnessStore((state) => state.selectScene);
  const generateSceneImage = useHarnessStore((state) => state.generateSceneImage);
  const retrySceneImage = useHarnessStore((state) => state.retrySceneImage);
  const generateSceneVoice = useHarnessStore((state) => state.generateSceneVoice);
  const retrySceneVoice = useHarnessStore((state) => state.retrySceneVoice);
  const submitRenderVideo = useHarnessStore((state) => state.submitRenderVideo);
  const retryRenderVideo = useHarnessStore((state) => state.retryRenderVideo);

  const activeScene = useDeferredValue(
    scenes.find((scene) => scene.id === activeSceneId) ?? scenes[0],
  );

  if (!activeScene) {
    return null;
  }

  const activeAssets = sceneAssets[activeScene.id];
  const totalDuration = calculateTotalDurationSeconds(scenes);
  const isRendering =
    renderJob.status === "submitting" ||
    renderJob.status === "queued" ||
    renderJob.status === "processing";

  return (
    <aside className="flex flex-col gap-5">
      <section className="glass-panel floating-panel rounded-[28px] p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-[#8f7f6c]">
              Quick Preview
            </p>
            <h2 className="mt-2 text-lg font-semibold tracking-[-0.03em] text-[#1f1a14]">
              장면 자산과 최종 영상 프리뷰
            </h2>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full bg-[#1f1a14] px-4 py-2 text-sm font-medium text-white"
          >
            <PlayIcon className="h-4 w-4" />
            Preview
          </button>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              void generateSceneImage(activeScene.id);
            }}
            disabled={
              activeAssets?.image.status === "queued" ||
              activeAssets?.image.status === "processing"
            }
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1f1a14] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#34281e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <SparkIcon className="h-4 w-4" />
            {activeAssets?.image.status === "queued" ||
            activeAssets?.image.status === "processing"
              ? "이미지 생성 중..."
              : "활성 장면 이미지 생성"}
          </button>
          <button
            type="button"
            onClick={() => {
              void generateSceneVoice(activeScene.id);
            }}
            disabled={activeAssets?.voice.status === "loading"}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#4e381e12] bg-white/72 px-4 py-3 text-sm font-medium text-[#241d16] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            <SparkIcon className="h-4 w-4 text-[#ff7c52]" />
            {activeAssets?.voice.status === "loading"
              ? "보이스 생성 중..."
              : "활성 장면 보이스 생성"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            void submitRenderVideo();
          }}
          disabled={isRendering}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(90deg,#ff9d68,#ff7c52)] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <SparkIcon className="h-4 w-4" />
          {isRendering ? "최종 렌더 진행 중..." : "FFmpeg 최종 렌더 제출"}
        </button>

        <div className="mt-5 rounded-[32px] bg-[linear-gradient(180deg,#251d16_0%,#403124_100%)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div className="mx-auto aspect-[9/16] max-w-[280px] overflow-hidden rounded-[28px] border border-white/10 bg-[radial-gradient(circle_at_top,rgba(255,170,120,0.24),transparent_34%),linear-gradient(180deg,#221912_0%,#15100c_100%)] p-3 text-white shadow-[0_28px_54px_rgba(0,0,0,0.35)]">
            {renderJob.outputUrl ? (
              <video
                controls
                src={renderJob.outputUrl}
                poster={renderJob.thumbnailUrl ?? undefined}
                className="h-full w-full rounded-[20px] object-cover"
              />
            ) : (
              <>
                <div className="overflow-hidden rounded-[22px] border border-white/8 bg-black/18">
                  {activeAssets?.image.url ? (
                    <img
                      src={activeAssets.image.url}
                      alt={activeScene.title}
                      className="h-[250px] w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-[250px] items-end bg-[radial-gradient(circle_at_top_left,rgba(255,180,120,0.34),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.12),rgba(255,255,255,0.04))] p-4">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-white/50">
                          Active Scene
                        </p>
                        <h3 className="mt-3 text-xl font-semibold leading-8 tracking-[-0.04em]">
                          {activeScene.title}
                        </h3>
                        <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-white/70">
                          <span className="rounded-full bg-white/10 px-3 py-1.5">
                            {activeScene.motion}
                          </span>
                          <span className="rounded-full bg-white/10 px-3 py-1.5">
                            {activeScene.transition}
                          </span>
                          <span className="rounded-full bg-white/10 px-3 py-1.5">
                            {globalSettings.captionStyle}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="border-t border-white/8 bg-black/22 p-4">
                    <div className="flex flex-wrap gap-2">
                      {activeScene.caption_chunks.slice(0, 3).map((chunk) => (
                        <span
                          key={chunk}
                          className="rounded-full bg-white/12 px-3 py-1.5 text-xs font-semibold text-[#ffd476]"
                        >
                          {chunk}
                        </span>
                      ))}
                    </div>
                    <p className="mt-3 text-sm leading-6 text-white/84">
                      {activeScene.text}
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-4 gap-2">
                  {scenes.map((scene, index) => (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => selectScene(scene.id)}
                      className={`rounded-2xl border px-2 py-2 text-left ${
                        scene.id === activeScene.id
                          ? "border-[#ff9d68] bg-[#ff9d68]/18"
                          : "border-white/8 bg-white/6"
                      }`}
                    >
                      <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-white/50">
                        {String(index + 1).padStart(2, "0")}
                      </p>
                      <p className="mt-2 text-[11px] leading-4 text-white/84">
                        {scene.tag}
                      </p>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="glass-panel rounded-[28px] p-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-[#8f7f6c]">
          Render Control Center
        </p>

        <div className="mt-4 grid gap-3">
          <div className="rounded-[22px] border border-[#4e381e10] bg-white/72 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#241d16]">
                Final Render Job
              </p>
              <StatusBadge
                label={renderJob.status}
                tone={
                  renderJob.status === "completed"
                    ? "success"
                    : renderJob.status === "error"
                      ? "danger"
                      : renderJob.status === "queued" ||
                          renderJob.status === "processing" ||
                          renderJob.status === "submitting"
                        ? "warm"
                        : "neutral"
                }
              />
            </div>

            <p className="mt-2 text-sm leading-6 text-[#66594a]">
              {renderJob.message}
            </p>

            <div className="mt-3 h-2 rounded-full bg-[#f1e0cf]">
              <div
                className="h-2 rounded-full bg-[linear-gradient(90deg,#ff9d68,#ff7c52)]"
                style={{ width: `${Math.max(4, renderJob.progress)}%` }}
              />
            </div>

            {renderJob.jobId ? (
              <p className="mt-2 font-mono text-[11px] text-[#8a7968]">
                job: {renderJob.jobId}
              </p>
            ) : null}

            {renderJob.error ? (
              <div className="mt-3 rounded-2xl bg-[#fff1ee] p-3 text-xs leading-5 text-[#9d4528]">
                {renderJob.error}
              </div>
            ) : null}

            {renderJob.status === "error" ? (
              <button
                type="button"
                onClick={() => {
                  void retryRenderVideo();
                }}
                className="mt-3 rounded-full bg-[#1f1a14] px-4 py-2 text-sm font-medium text-white"
              >
                Retry Render
              </button>
            ) : null}

            {renderJob.outputUrl ? (
              <div className="mt-3 grid gap-2">
                <a
                  href={renderJob.outputUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-[#1f1a14] px-4 py-2 text-center text-sm font-medium text-white"
                >
                  Rendered MP4 열기
                </a>
                {renderJob.manifestUrl ? (
                  <a
                    href={renderJob.manifestUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-[#4e381e12] bg-white px-4 py-2 text-center text-sm font-medium text-[#241d16]"
                  >
                    Render Manifest 보기
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="rounded-[22px] border border-[#4e381e10] bg-white/72 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#241d16]">
                Flux.1 Pro Image Job
              </p>
              <StatusBadge
                label={activeAssets?.image.status ?? "idle"}
                tone={
                  activeAssets?.image.status === "ready"
                    ? "success"
                    : activeAssets?.image.status === "error"
                      ? "danger"
                      : activeAssets?.image.status === "queued" ||
                          activeAssets?.image.status === "processing"
                        ? "warm"
                        : "neutral"
                }
              />
            </div>

            <p className="mt-2 text-sm leading-6 text-[#66594a]">
              {activeAssets?.image.prompt
                ? "Worker가 해부학 안전 규칙을 주입한 최종 프롬프트로 Fal 큐를 돌리고 있습니다."
                : "아직 생성된 이미지가 없습니다. 활성 장면 기준으로 Fal 큐에 요청을 보낼 수 있어요."}
            </p>

            {activeAssets?.image.requestId ? (
              <p className="mt-2 font-mono text-[11px] text-[#8a7968]">
                request: {activeAssets.image.requestId}
              </p>
            ) : null}

            {activeAssets?.image.logs.length ? (
              <div className="mt-3 rounded-2xl bg-[#fff8f0] p-3 text-xs leading-5 text-[#725f4b]">
                {activeAssets.image.logs.slice(-2).map((log) => (
                  <p key={log}>{log}</p>
                ))}
              </div>
            ) : null}

            {activeAssets?.image.error ? (
              <div className="mt-3 rounded-2xl bg-[#fff1ee] p-3 text-xs leading-5 text-[#9d4528]">
                {activeAssets.image.error}
              </div>
            ) : null}

            {activeAssets?.image.status === "error" ? (
              <button
                type="button"
                onClick={() => {
                  void retrySceneImage(activeScene.id);
                }}
                className="mt-3 rounded-full bg-[#1f1a14] px-4 py-2 text-sm font-medium text-white"
              >
                Retry Image
              </button>
            ) : null}
          </div>

          <div className="rounded-[22px] border border-[#4e381e10] bg-white/72 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#241d16]">
                Fish Audio Voice Job
              </p>
              <StatusBadge
                label={activeAssets?.voice.status ?? "idle"}
                tone={
                  activeAssets?.voice.status === "ready"
                    ? "success"
                    : activeAssets?.voice.status === "error"
                      ? "danger"
                      : activeAssets?.voice.status === "loading"
                        ? "warm"
                        : "neutral"
                }
              />
            </div>

            <p className="mt-2 text-sm leading-6 text-[#66594a]">
              보이스 톤 <span className="font-semibold">{globalSettings.voiceTone}</span>
              에 맞춰 Worker에서 Fish prosody를 매핑합니다.
            </p>

            {activeAssets?.voice.audioDataUrl ? (
              <audio
                controls
                src={activeAssets.voice.audioDataUrl}
                className="mt-3 w-full"
              />
            ) : null}

            {activeAssets?.voice.referenceId ? (
              <p className="mt-2 font-mono text-[11px] text-[#8a7968]">
                reference: {activeAssets.voice.referenceId}
              </p>
            ) : null}

            {activeAssets?.voice.error ? (
              <div className="mt-3 rounded-2xl bg-[#fff1ee] p-3 text-xs leading-5 text-[#9d4528]">
                {activeAssets.voice.error}
              </div>
            ) : null}

            {activeAssets?.voice.status === "error" ? (
              <button
                type="button"
                onClick={() => {
                  void retrySceneVoice(activeScene.id);
                }}
                className="mt-3 rounded-full bg-[#1f1a14] px-4 py-2 text-sm font-medium text-white"
              >
                Retry Voice
              </button>
            ) : null}
          </div>

          <div className="rounded-[22px] border border-[#4e381e10] bg-white/72 p-4">
            <p className="text-sm font-semibold text-[#241d16]">Render Preview Metrics</p>
            <p className="mt-2 text-sm leading-6 text-[#66594a]">
              현재 추정 오디오 총 길이는{" "}
              <span className="font-semibold">
                {formatDurationLabel(totalDuration)}
              </span>
              이고, Step 4에서 이미지 노출 시간과 FFmpeg 최종 합성 길이에 함께
              반영됩니다.
            </p>
            <div className="mt-3 h-2 rounded-full bg-[#f1e0cf]">
              <div
                className="h-2 rounded-full bg-[linear-gradient(90deg,#ff9d68,#ff7c52)]"
                style={{
                  width: `${Math.min(100, 30 + totalDuration * 4)}%`,
                }}
              />
            </div>
          </div>

          <div className="rounded-[22px] border border-[#4e381e10] bg-white/72 p-4">
            <p className="text-sm font-semibold text-[#241d16]">AEO Snapshot</p>
            <p className="mt-2 text-sm leading-6 text-[#66594a]">
              {seoMetadata.aeo_summary}
            </p>
          </div>
        </div>
      </section>
    </aside>
  );
}
