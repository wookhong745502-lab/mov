"use client";

import { useEffect } from "react";
import { useHarnessStore } from "@/lib/harness-store";
import {
  buildRenderPulse,
  calculateTotalDurationSeconds,
  captionStyleOptions,
  durationOptions,
  formatDurationLabel,
  getPresetById,
  motionOptions,
  transitionOptions,
  visualStyleOptions,
  voiceToneOptions,
} from "@/lib/harness-presets";
import { MotionIcon, SearchIcon, TransitionIcon } from "./icons";

type SelectFieldProps = {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
};

function SelectField({ label, value, options, onChange }: SelectFieldProps) {
  return (
    <label className="rounded-[22px] border border-[#4e381e10] bg-white/72 px-3 py-3">
      <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#9c8b76]">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full rounded-2xl border border-[#ead9c8] bg-[#fff9f3] px-3 py-2 text-sm font-medium text-[#2a221b] outline-none"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

export function GlobalSettingsPanel() {
  const selectedPresetId = useHarnessStore((state) => state.selectedPresetId);
  const globalSettings = useHarnessStore((state) => state.globalSettings);
  const scenes = useHarnessStore((state) => state.scenes);
  const fishVoiceReferenceId = useHarnessStore(
    (state) => state.fishVoiceReferenceId,
  );
  const fishVoiceOptions = useHarnessStore((state) => state.fishVoiceOptions);
  const isLoadingFishVoices = useHarnessStore(
    (state) => state.isLoadingFishVoices,
  );
  const isAdvancedMode = useHarnessStore((state) => state.isAdvancedMode);
  const updateGlobalSetting = useHarnessStore(
    (state) => state.updateGlobalSetting,
  );
  const loadFishVoiceOptions = useHarnessStore(
    (state) => state.loadFishVoiceOptions,
  );
  const updateFishVoiceReferenceId = useHarnessStore(
    (state) => state.updateFishVoiceReferenceId,
  );
  const setAdvancedMode = useHarnessStore((state) => state.setAdvancedMode);
  const updateScene = useHarnessStore((state) => state.updateScene);
  const activePreset = getPresetById(selectedPresetId);
  const renderPulse = buildRenderPulse(globalSettings, scenes);
  const selectedVoice =
    fishVoiceOptions.find((voice) => voice.id === fishVoiceReferenceId) ?? null;

  useEffect(() => {
    if (isAdvancedMode) {
      void loadFishVoiceOptions();
    }
  }, [isAdvancedMode, loadFishVoiceOptions]);

  return (
    <aside className="flex flex-col gap-5">
      <section className="glass-panel rounded-[28px] p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-[#8f7f6c]">
              Control Layer
            </p>
            <h2 className="mt-2 text-lg font-semibold tracking-[-0.03em] text-[#1f1a14]">
              관리자 패널
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#66594a]">
              Basic에서는 빠르게 기획하고, Advanced에서만 세부 파라미터를 여는
              구조로 정리했습니다.
            </p>
          </div>

          <label className="inline-flex items-center gap-3 rounded-full border border-[#4e381e12] bg-white/72 px-3 py-2">
            <span className="text-xs font-medium text-[#594c3e]">
              Advanced Mode
            </span>
            <button
              type="button"
              aria-pressed={isAdvancedMode}
              onClick={() => setAdvancedMode(!isAdvancedMode)}
              className={`relative h-7 w-12 rounded-full transition ${
                isAdvancedMode ? "bg-[#ff7c52]" : "bg-[#d8c7b5]"
              }`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                  isAdvancedMode ? "left-6" : "left-1"
                }`}
              />
            </button>
          </label>
        </div>

        <div className="mt-5 rounded-[24px] border border-[#4e381e12] bg-[linear-gradient(145deg,rgba(255,255,255,0.95),rgba(255,244,229,0.86))] p-4">
          <p className="text-sm font-semibold text-[#231c15]">
            {activePreset.label} 프리셋이 현재 기본 흐름에 연결되어 있습니다.
          </p>
          <p className="mt-2 text-sm leading-6 text-[#66594a]">
            지금은 프리셋과 프롬프트만 크게 보고 빠르게 초안을 만들고, 필요할 때만
            아래 고급 설정을 펼치면 됩니다.
          </p>
        </div>

        <div
          className={`grid overflow-hidden transition-all duration-300 ${
            isAdvancedMode ? "mt-5 max-h-[2400px] opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="space-y-5 pt-1">
            <dl className="grid gap-3">
              {renderPulse.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-2xl border border-[#4e381e10] bg-white/72 px-3 py-3"
                >
                  <dt className="text-sm text-[#766857]">{item.label}</dt>
                  <dd className="font-medium text-[#2a221b]">{item.value}</dd>
                </div>
              ))}
            </dl>

            <div className="grid gap-3">
              <SelectField
                label="Length"
                value={globalSettings.duration}
                options={durationOptions}
                onChange={(value) => updateGlobalSetting("duration", value)}
              />
              <SelectField
                label="Vibe"
                value={globalSettings.visualStyle}
                options={visualStyleOptions}
                onChange={(value) => updateGlobalSetting("visualStyle", value)}
              />
              <SelectField
                label="Voice Tone"
                value={globalSettings.voiceTone}
                options={voiceToneOptions}
                onChange={(value) => updateGlobalSetting("voiceTone", value)}
              />
              <SelectField
                label="Caption Style"
                value={globalSettings.captionStyle}
                options={captionStyleOptions}
                onChange={(value) => updateGlobalSetting("captionStyle", value)}
              />
              <SelectField
                label="Default Motion"
                value={globalSettings.motion}
                options={motionOptions}
                onChange={(value) => updateGlobalSetting("motion", value)}
              />
              <SelectField
                label="Default Transition"
                value={globalSettings.transition}
                options={transitionOptions}
                onChange={(value) => updateGlobalSetting("transition", value)}
              />
            </div>

            <label className="block rounded-[22px] border border-[#4e381e10] bg-white/72 px-3 py-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#9c8b76]">
                Search Seed
              </span>
              <input
                value={globalSettings.searchSeed}
                onChange={(event) =>
                  updateGlobalSetting("searchSeed", event.target.value)
                }
                className="mt-2 w-full rounded-2xl border border-[#ead9c8] bg-[#fff9f3] px-3 py-2 text-sm font-medium text-[#2a221b] outline-none"
              />
            </label>

            <label className="block rounded-[22px] border border-[#4e381e10] bg-white/72 px-3 py-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#9c8b76]">
                Voice ID
              </span>
              <select
                value={fishVoiceReferenceId}
                onChange={(event) =>
                  updateFishVoiceReferenceId(event.target.value)
                }
                className="mt-2 w-full rounded-2xl border border-[#ead9c8] bg-[#fff9f3] px-3 py-2 text-sm font-medium text-[#2a221b] outline-none"
              >
                <option value="">
                  {isLoadingFishVoices
                    ? "Fish 보이스 목록 불러오는 중..."
                    : "보이스 컨셉을 선택하세요"}
                </option>
                {fishVoiceOptions.map((voice) => (
                  <option key={voice.id} value={voice.id}>
                    {`${voice.concept} | ${voice.label}`}
                  </option>
                ))}
              </select>
              {selectedVoice ? (
                <p className="mt-2 text-xs leading-5 text-[#7f715f]">
                  {selectedVoice.description}
                </p>
              ) : null}
            </label>

            <section className="rounded-[24px] border border-[#4e381e10] bg-white/72 p-4">
              <div className="flex items-center gap-2 text-[#1f1a14]">
                <MotionIcon className="h-4 w-4 text-[#ff7c52]" />
                <h3 className="text-base font-semibold">Scene Motion</h3>
              </div>
              <div className="mt-4 space-y-3">
                {scenes.map((scene, index) => (
                  <div
                    key={scene.id}
                    className="rounded-[20px] border border-[#4e381e10] bg-[#fff9f3] px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#9a8a74]">
                          Scene {String(index + 1).padStart(2, "0")}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#2a221b]">
                          {scene.title}
                        </p>
                      </div>

                      <select
                        value={scene.motion}
                        onChange={(event) =>
                          updateScene(scene.id, { motion: event.target.value })
                        }
                        className="rounded-full border border-[#ff7c52]/30 bg-[#fff4ea] px-3 py-1.5 text-xs font-medium text-[#b75a2a] outline-none"
                      >
                        {motionOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-[24px] border border-[#4e381e10] bg-white/72 p-4">
              <div className="flex items-center gap-2 text-[#1f1a14]">
                <TransitionIcon className="h-4 w-4 text-[#ff7c52]" />
                <h3 className="text-base font-semibold">Transition Library</h3>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                {transitionOptions.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => updateGlobalSetting("transition", option)}
                    className={`rounded-2xl border px-3 py-3 text-left text-sm transition ${
                      option === globalSettings.transition
                        ? "border-[#ff7c52]/50 bg-[#fff0e6] text-[#9e4b1f]"
                        : "border-[#4e381e10] bg-white/72 text-[#685b4b]"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>

              <div className="mt-4 rounded-[22px] border border-[#4e381e10] bg-[#fff9f3] p-4">
                <div className="flex items-center gap-2 text-[#1f1a14]">
                  <SearchIcon className="h-4 w-4 text-[#ff7c52]" />
                  <p className="text-sm font-semibold">검색창 합성 준비</p>
                </div>
                <p className="mt-2 text-sm leading-6 text-[#66594a]">
                  현재 검색 시드 문구는{" "}
                  <span className="font-semibold">{globalSettings.searchSeed}</span>
                  로 유지되며 렌더 단계에서 상단 타이핑 애니메이션으로 합성됩니다.
                </p>
              </div>

              <div className="mt-4 rounded-[22px] border border-[#4e381e10] bg-[#fff9f3] p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#9c8b76]">
                  Total Voice Estimate
                </p>
                <p className="mt-2 text-xl font-semibold text-[#241d16]">
                  {formatDurationLabel(calculateTotalDurationSeconds(scenes))}
                </p>
              </div>
            </section>
          </div>
        </div>
      </section>
    </aside>
  );
}
