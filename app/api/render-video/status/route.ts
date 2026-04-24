import { NextRequest, NextResponse } from "next/server";
import { getRenderJob } from "@/lib/render-job-store";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const jobId = request.nextUrl.searchParams.get("jobId");

  if (!jobId) {
    return NextResponse.json(
      { error: "jobId가 필요합니다." },
      { status: 400 },
    );
  }

  const job = getRenderJob(jobId);

  if (!job) {
    return NextResponse.json(
      { error: "렌더 잡을 찾지 못했습니다." },
      { status: 404 },
    );
  }

  return NextResponse.json(job);
}
