"use client";

import { useHarnessStore } from "@/lib/harness-store";

export function HarnessToaster() {
  const toast = useHarnessStore((state) => state.toast);
  const dismissToast = useHarnessStore((state) => state.dismissToast);
  const retryGenerateScript = useHarnessStore(
    (state) => state.retryGenerateScript,
  );

  if (!toast) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 w-full max-w-sm px-4">
      <div
        aria-live="assertive"
        className="toast-card pointer-events-auto rounded-[24px] border border-[#ff7c52]/30 bg-[linear-gradient(180deg,rgba(41,29,21,0.96),rgba(26,20,15,0.96))] p-4 text-white shadow-[0_22px_44px_rgba(0,0,0,0.28)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">{toast.title}</p>
            <p className="mt-2 text-sm leading-6 text-white/78">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={dismissToast}
            className="rounded-full border border-white/12 px-2 py-1 text-xs text-white/74"
          >
            닫기
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => {
              void retryGenerateScript();
            }}
            className="rounded-full bg-[#ff7c52] px-4 py-2 text-sm font-medium text-white"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={dismissToast}
            className="rounded-full border border-white/12 px-4 py-2 text-sm font-medium text-white/80"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
