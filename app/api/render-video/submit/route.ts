import { NextRequest, NextResponse } from "next/server";
import { createRenderJob } from "@/lib/render-job-store";
import type { RenderVideoRequest } from "@/lib/harness-presets";

export const runtime = "nodejs";

function isRenderVideoRequest(value: unknown): value is RenderVideoRequest {
  if (!value || typeof value !== "object") {
    return false;
  }

  const payload = value as RenderVideoRequest;

  return (
    typeof payload.presetId === "string" &&
    typeof payload.presetLabel === "string" &&
    !!payload.globalSettings &&
    !!payload.seoMetadata &&
    Array.isArray(payload.scenes) &&
    payload.scenes.every(
      (scene) =>
        typeof scene.id === "string" &&
        typeof scene.imageUrl === "string" &&
        typeof scene.audioDataUrl === "string" &&
        typeof scene.motion === "string" &&
        typeof scene.transition === "string",
    )
  );
}

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "렌더 요청 본문을 JSON으로 읽지 못했습니다." },
      { status: 400 },
    );
  }

  if (!isRenderVideoRequest(body)) {
    return NextResponse.json(
      { error: "렌더 요청 스키마가 올바르지 않습니다." },
      { status: 400 },
    );
  }

  const missingAssets = body.scenes.find(
    (scene) => !scene.imageUrl || !scene.audioDataUrl,
  );

  if (missingAssets) {
    return NextResponse.json(
      { error: "모든 장면의 이미지와 보이스 자산이 준비되어야 렌더할 수 있습니다." },
      { status: 400 },
    );
  }

  const job = createRenderJob({
    status: "queued",
    progress: 3,
    message: "렌더 잡 생성 완료",
  });

  void import("@/lib/render-video").then(({ runRenderVideoJob }) => {
    void runRenderVideoJob(job.jobId, body);
  });

  return NextResponse.json({
    jobId: job.jobId,
    status: job.status,
  });
}
