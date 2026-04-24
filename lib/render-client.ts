import type {
  RenderVideoRequest,
  RenderVideoStatusResponse,
  RenderVideoSubmitResponse,
} from "@/lib/harness-presets";

async function readJson<T>(response: Response) {
  const raw = await response.text();
  const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};

  if (!response.ok) {
    const message =
      typeof parsed.error === "string"
        ? parsed.error
        : "영상 렌더 API 호출에 실패했습니다.";

    throw new Error(message);
  }

  return parsed as T;
}

export async function submitRenderVideo(request: RenderVideoRequest) {
  const response = await fetch("/api/render-video/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  return readJson<RenderVideoSubmitResponse>(response);
}

export async function getRenderVideoStatus(jobId: string) {
  const response = await fetch(
    `/api/render-video/status?jobId=${encodeURIComponent(jobId)}`,
    {
      cache: "no-store",
    },
  );

  return readJson<RenderVideoStatusResponse>(response);
}
