"use client";

import { FormEvent, useMemo, useState } from "react";

const STORAGE_KEY = "moonpiece-admin-unlocked";

type LockScreenProps = {
  children: React.ReactNode;
};

export function LockScreen({ children }: LockScreenProps) {
  const [isUnlocked, setIsUnlocked] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    try {
      return window.localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const adminPassword = useMemo(
    () => process.env.NEXT_PUBLIC_ADMIN_PASSWORD ?? "wookhong745502",
    [],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (password === adminPassword) {
      try {
        window.localStorage.setItem(STORAGE_KEY, "true");
      } catch {
        // noop
      }
      setIsUnlocked(true);
      setError("");
      return;
    }

    setError("비밀번호가 일치하지 않습니다.");
  };

  if (isUnlocked) {
    return <>{children}</>;
  }

  return (
    <div className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center bg-[#120d09]/92 px-4">
      <div className="w-full max-w-md rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(28,20,14,0.94),rgba(17,12,8,0.98))] p-8 shadow-[0_28px_80px_rgba(0,0,0,0.45)]">
        <p className="font-mono text-[11px] uppercase tracking-[0.34em] text-[#c2b29f]">
          Admin Guard
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.05em] text-white">
          관리자 비밀번호를 입력하세요
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#d4c4b2]">
          관리자 비밀번호를 입력하세요 (wookhong745502)
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="관리자 비밀번호"
            className="w-full rounded-[22px] border border-white/10 bg-white/8 px-4 py-3 text-sm text-white outline-none placeholder:text-[#b49d87]"
          />
          {error ? (
            <p className="text-sm text-[#ff9f7d]">{error}</p>
          ) : (
            <p className="text-xs text-[#aa9885]">
              인증 후에는 브라우저에 임시 저장되어 새로고침해도 다시 묻지 않습니다.
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-[22px] bg-[#ff7c52] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#f16b3f]"
          >
            대시보드 열기
          </button>
        </form>
      </div>
    </div>
  );
}
