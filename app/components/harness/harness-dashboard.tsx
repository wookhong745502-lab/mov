"use client";

import { useHarnessStore } from "@/lib/harness-store";
import { getPresetById } from "@/lib/harness-presets";
import { GlobalSettingsPanel } from "./global-settings-panel";
import { HarnessToaster } from "./harness-toaster";
import { LockScreen } from "./lock-screen";
import { PresetToolbar } from "./preset-toolbar";
import { QuickPreviewPlayer } from "./quick-preview-player";
import { SceneBlockEditor } from "./scene-block-editor";

export function HarnessDashboard() {
  const selectedPresetId = useHarnessStore((state) => state.selectedPresetId);
  const isGeneratingScript = useHarnessStore(
    (state) => state.isGeneratingScript,
  );
  const isAdvancedMode = useHarnessStore((state) => state.isAdvancedMode);
  const renderJob = useHarnessStore((state) => state.renderJob);
  const activePreset = getPresetById(selectedPresetId);

  return (
    <LockScreen>
      <main className="min-h-screen px-4 py-4 sm:px-6 sm:py-6">
        <HarnessToaster />

        <div className="mx-auto max-w-[1800px]">
          <section className="glass-panel rounded-[32px] px-5 py-5 sm:px-6">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-4xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.34em] text-[#8f7f6c]">
                  Dynamic Viral Harness Loaded
                </p>
                <h1 className="mt-3 text-3xl font-semibold tracking-[-0.06em] text-[#1f1a14] sm:text-5xl">
                  Moonpiece 숏폼 자동화 대시보드
                </h1>
                <p className="mt-4 max-w-3xl text-sm leading-7 text-[#66594a] sm:text-base">
                  관리자 관점의 인지 부하를 줄이기 위해 Basic과 Advanced 흐름을
                  분리했습니다. 기본 화면에서는 프리셋과 프롬프트에만 집중하고,
                  고급 설정은 필요할 때만 펼쳐집니다.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-[24px] border border-[#4e381e12] bg-white/72 px-4 py-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#9c8b76]">
                    Active Preset
                  </p>
                  <p className="mt-2 text-lg font-semibold text-[#241d16]">
                    {activePreset.label}
                  </p>
                </div>
                <div className="rounded-[24px] border border-[#4e381e12] bg-white/72 px-4 py-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#9c8b76]">
                    Current Mode
                  </p>
                  <p className="mt-2 text-lg font-semibold text-[#241d16]">
                    {isAdvancedMode ? "Advanced" : "Basic"}
                  </p>
                </div>
                <div className="rounded-[24px] border border-[#4e381e12] bg-white/72 px-4 py-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#9c8b76]">
                    Workflow
                  </p>
                  <p className="mt-2 text-lg font-semibold text-[#241d16]">
                    {isGeneratingScript
                      ? "Script..."
                      : renderJob.status === "processing" ||
                          renderJob.status === "queued" ||
                          renderJob.status === "submitting"
                        ? "Rendering..."
                        : "Ready"}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <div className="mt-6">
            <PresetToolbar />
          </div>

          <div
            className={`mt-6 grid gap-6 ${
              isAdvancedMode
                ? "xl:grid-cols-[340px_minmax(0,1fr)_360px]"
                : "xl:grid-cols-[280px_minmax(0,1fr)_360px]"
            }`}
          >
            <GlobalSettingsPanel />
            <SceneBlockEditor />
            <QuickPreviewPlayer />
          </div>
        </div>
      </main>
    </LockScreen>
  );
}
