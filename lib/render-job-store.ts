import { randomUUID } from "node:crypto";
import type { RenderVideoStatusResponse } from "@/lib/harness-presets";

type RenderJobMap = Map<string, RenderVideoStatusResponse>;

declare global {
  var __moonpieceRenderJobs: RenderJobMap | undefined;
}

function getJobMap() {
  if (!global.__moonpieceRenderJobs) {
    global.__moonpieceRenderJobs = new Map<string, RenderVideoStatusResponse>();
  }

  return global.__moonpieceRenderJobs;
}

export function createRenderJob(initial?: Partial<RenderVideoStatusResponse>) {
  const jobId = randomUUID();
  const job: RenderVideoStatusResponse = {
    jobId,
    status: "queued",
    progress: 0,
    message: "렌더 잡 대기 중",
    outputUrl: null,
    thumbnailUrl: null,
    manifestUrl: null,
    error: null,
    updatedAt: new Date().toISOString(),
    ...initial,
  };

  getJobMap().set(jobId, job);

  return job;
}

export function getRenderJob(jobId: string) {
  return getJobMap().get(jobId) ?? null;
}

export function updateRenderJob(
  jobId: string,
  patch: Partial<RenderVideoStatusResponse>,
) {
  const existing = getRenderJob(jobId);

  if (!existing) {
    return null;
  }

  const next: RenderVideoStatusResponse = {
    ...existing,
    ...patch,
    jobId,
    updatedAt: new Date().toISOString(),
  };

  getJobMap().set(jobId, next);

  return next;
}
