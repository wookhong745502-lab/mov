"use client";

import { startTransition } from "react";
import { useHarnessStore } from "@/lib/harness-store";
import { getPresetById } from "@/lib/harness-presets";
import { SparkIcon } from "./icons";

export function PresetToolbar() {
  const presets = useHarnessStore((state) => state.presets);
  const selectedPresetId = useHarnessStore((state) => state.selectedPresetId);
  const applyPreset = useHarnessStore((state) => state.applyPreset);
  const isGeneratingScript = useHarnessStore(
    (state) => state.isGeneratingScript,
  );
  const activePreset = getPresetById(selectedPresetId);

  return (
    <section className="glass-panel rounded-[28px] px-4 py-4 sm:px-5">
      <div className="flex flex-col gap-3 border-b border-[#4e381e14] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-[#8f7f6c]">
            Viral Preset Rack
          </p>
          <h2 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[#1f1a14]">
            원클릭 템플릿 6종으로 글로벌 설정과 장면 모션을 즉시 동기화
          </h2>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#4e381e12] bg-white/70 px-3 py-1.5 text-xs text-[#66594a]">
          <SparkIcon className="h-4 w-4 text-[#ff7c52]" />
          활성 프리셋: {activePreset.label}
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2 2xl:grid-cols-6">
        {presets.map((preset) => {
          const isActive = preset.id === selectedPresetId;

          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={isActive}
              disabled={isGeneratingScript}
              onClick={() => {
                startTransition(() => {
                  applyPreset(preset.id);
                });
              }}
              className={`group rounded-[24px] border px-4 py-4 text-left transition duration-300 ${
                isActive
                  ? "border-[#ff7c52]/60 bg-[linear-gradient(180deg,rgba(255,124,82,0.18),rgba(255,255,255,0.88))] shadow-[0_14px_34px_rgba(255,124,82,0.18)]"
                  : "border-[#4e381e12] bg-white/70 hover:-translate-y-0.5 hover:border-[#ff7c52]/30 hover:bg-white"
              } ${isGeneratingScript ? "cursor-not-allowed opacity-70" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm font-semibold tracking-[-0.02em] text-[#1f1a14]">
                  {preset.label}
                </span>
                <span className="rounded-full border border-[#4e381e12] bg-[#fff9f1] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.24em] text-[#7d6d5d]">
                  {preset.globalSettings.duration}
                </span>
              </div>

              <p className="mt-3 text-sm leading-6 text-[#66594a]">
                {preset.summary}
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-2 text-xs text-[#7d6d5d]">
                <div className="rounded-2xl bg-[#fff8f0] px-3 py-2">
                  <dt className="font-mono uppercase tracking-[0.22em] text-[10px] text-[#9c8b76]">
                    Motion
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#2c251d]">
                    {preset.globalSettings.motion}
                  </dd>
                </div>
                <div className="rounded-2xl bg-[#fff8f0] px-3 py-2">
                  <dt className="font-mono uppercase tracking-[0.22em] text-[10px] text-[#9c8b76]">
                    Transition
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#2c251d]">
                    {preset.globalSettings.transition}
                  </dd>
                </div>
              </dl>
            </button>
          );
        })}
      </div>
    </section>
  );
}
