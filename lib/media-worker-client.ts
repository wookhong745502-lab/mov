import type {
  WorkerImageResultResponse,
  WorkerImageStatusResponse,
  WorkerImageSubmitRequest,
  WorkerImageSubmitResponse,
  WorkerVoiceRequest,
  WorkerVoiceResponse,
} from "@/lib/harness-presets";

const workerBaseUrl =
  process.env.NEXT_PUBLIC_MEDIA_WORKER_BASE_URL?.replace(/\/$/, "") ??
  "http://127.0.0.1:8787";

async function requestJson<T>(path: string, init?: RequestInit) {
  const response = await fetch(`${workerBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const raw = await response.text();
  const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};

  if (!response.ok) {
    const message =
      typeof parsed.error === "string"
        ? parsed.error
        : "미디어 Worker 호출에 실패했습니다.";

    throw new Error(message);
  }

  return parsed as T;
}

export function submitSceneImage(request: WorkerImageSubmitRequest) {
  return requestJson<WorkerImageSubmitResponse>("/api/media/image/submit", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export function getSceneImageStatus(requestId: string) {
  return requestJson<WorkerImageStatusResponse>(
    `/api/media/image/status?requestId=${encodeURIComponent(requestId)}`,
  );
}

export function getSceneImageResult(requestId: string) {
  return requestJson<WorkerImageResultResponse>(
    `/api/media/image/result?requestId=${encodeURIComponent(requestId)}`,
  );
}

export function generateSceneVoice(request: WorkerVoiceRequest) {
  return requestJson<WorkerVoiceResponse>("/api/media/voice/generate", {
    method: "POST",
    body: JSON.stringify(request),
  });
}
