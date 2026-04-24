import { spawn } from "node:child_process";
import { existsSync, promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import type { RenderSceneInput, RenderVideoRequest } from "@/lib/harness-presets";
import { getSignedR2ObjectUrl, putR2Object } from "@/lib/r2";
import { updateRenderJob } from "@/lib/render-job-store";

const OUTPUT_WIDTH = 1080;
const OUTPUT_HEIGHT = 1920;
const FPS = 30;
const LIB_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(LIB_DIR, "..");

type SceneTimeline = {
  scene: RenderSceneInput;
  start: number;
  end: number;
};

function getSafeFfmpegPath() {
  if (!ffmpegPath) {
    throw new Error("ffmpeg-static binary path could not be resolved.");
  }

  if (existsSync(ffmpegPath)) {
    return ffmpegPath;
  }

  const normalizedVirtualPath = ffmpegPath
    .replace(/^[\\/]+ROOT[\\/]+/i, "")
    .replace(/^[\\/]+/, "");
  const ffmpegFileName = path.basename(normalizedVirtualPath);
  const remappedPath = path.join(
    PROJECT_ROOT,
    "node_modules",
    "ffmpeg-static",
    ffmpegFileName,
  );

  if (existsSync(remappedPath)) {
    return remappedPath;
  }

  throw new Error(`ffmpeg binary was not found at ${ffmpegPath}.`);
}

function toForwardSlashPath(filePath: string) {
  return filePath.replace(/\\/g, "/");
}

function escapeDrawtext(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/%/g, "\\%");
}

function escapeFontFile(filePath: string) {
  return toForwardSlashPath(filePath).replace(/:/g, "\\:");
}

async function resolveFontFile() {
  const candidateFonts =
    process.platform === "win32"
      ? [
          "C:/Windows/Fonts/malgunbd.ttf",
          "C:/Windows/Fonts/malgun.ttf",
          "C:/Windows/Fonts/gulim.ttc",
          "C:/Windows/Fonts/arialbd.ttf",
          "C:/Windows/Fonts/segoeuib.ttf",
        ]
      : [
          "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
          "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
          "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ];

  for (const fontPath of candidateFonts) {
    try {
      await fs.access(fontPath);
      return fontPath;
    } catch {
      continue;
    }
  }

  return null;
}

function parseDataUrl(dataUrl: string) {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);

  if (!match) {
    throw new Error("보이스 데이터 URL 형식이 올바르지 않습니다.");
  }

  return {
    buffer: Buffer.from(match[2], "base64"),
  };
}

async function downloadFile(url: string, destination: string) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`자산 다운로드에 실패했습니다: ${url}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(destination, buffer);
}

async function writeVoiceFile(dataUrl: string, destination: string) {
  const parsed = parseDataUrl(dataUrl);
  await fs.writeFile(destination, parsed.buffer);
}

function mapTransitionToXfade(transition: string) {
  switch (transition) {
    case "Glitch":
      return "pixelize";
    case "Flash":
      return "fadewhite";
    case "Clean Cut":
      return "fade";
    case "Cross Dissolve":
    default:
      return "fade";
  }
}

function getTransitionDuration(scene: RenderSceneInput) {
  const base =
    scene.transition === "Glitch"
      ? 0.28
      : scene.transition === "Flash"
        ? 0.16
        : scene.transition === "Clean Cut"
          ? 0.06
          : 0.46;

  const energetic =
    scene.emotion_tone.includes("urgent") ||
    scene.emotion_tone.includes("fast") ||
    scene.emotion_tone.includes("tense");
  const gentle =
    scene.emotion_tone.includes("gentle") ||
    scene.emotion_tone.includes("warm") ||
    scene.emotion_tone.includes("relief");

  if (energetic) {
    return Math.max(0.12, +(base - 0.05).toFixed(3));
  }

  if (gentle) {
    return Math.min(0.64, +(base + 0.06).toFixed(3));
  }

  return +base.toFixed(3);
}

function getMotionIntensity(scene: RenderSceneInput) {
  const energetic =
    scene.emotion_tone.includes("urgent") ||
    scene.emotion_tone.includes("fast") ||
    scene.emotion_tone.includes("tense");
  const gentle =
    scene.emotion_tone.includes("gentle") ||
    scene.emotion_tone.includes("warm") ||
    scene.emotion_tone.includes("relief");

  return {
    zoomBoost: energetic ? 1.18 : gentle ? 1.08 : 1.12,
    speedBoost: energetic ? 1.26 : gentle ? 0.82 : 1,
  };
}

function buildZoompanExpression(scene: RenderSceneInput, frames: number) {
  const intensity = getMotionIntensity(scene);

  switch (scene.motion) {
    case "Fast Zoom":
      return {
        z: `if(lte(on,1),1.0,min(zoom+${(0.0042 * intensity.speedBoost).toFixed(4)},${intensity.zoomBoost.toFixed(2)}))`,
        x: "iw/2-(iw/zoom/2)",
        y: "ih/2-(ih/zoom/2)",
      };
    case "Zoom In":
      return {
        z: `if(lte(on,1),1.0,min(zoom+${(0.0018 * intensity.speedBoost).toFixed(4)},${Math.max(1.1, intensity.zoomBoost - 0.04).toFixed(2)}))`,
        x: "iw/2-(iw/zoom/2)",
        y: "ih/2-(ih/zoom/2)",
      };
    case "Zoom Out":
    case "Slow Zoom Out":
      return {
        z: `if(lte(on,1),${Math.max(1.08, intensity.zoomBoost).toFixed(2)},max(zoom-${(0.0010 * intensity.speedBoost).toFixed(4)},1.0))`,
        x: "iw/2-(iw/zoom/2)",
        y: "ih/2-(ih/zoom/2)",
      };
    case "Pan Right":
      return {
        z: "1.08",
        x: `(iw-iw/zoom)*on/${Math.max(frames - 1, 1)}`,
        y: "ih/2-(ih/zoom/2)",
      };
    case "Pan Left":
      return {
        z: "1.08",
        x: `(iw-iw/zoom)*(1-on/${Math.max(frames - 1, 1)})`,
        y: "ih/2-(ih/zoom/2)",
      };
    case "Subtle Pan":
      return {
        z: "1.05",
        x: `(iw-iw/zoom)*0.5 + ((sin(on/12))*18)`,
        y: "ih/2-(ih/zoom/2)",
      };
    default:
      return {
        z: "1.08",
        x: "iw/2-(iw/zoom/2)",
        y: "ih/2-(ih/zoom/2)",
      };
  }
}

function buildTimeline(request: RenderVideoRequest) {
  const timeline: SceneTimeline[] = [];
  let start = 0;

  request.scenes.forEach((scene, index) => {
    const previous = request.scenes[index - 1];
    const previousTransition = previous ? getTransitionDuration(previous) : 0;

    if (previous) {
      start = timeline[index - 1].end - previousTransition;
    }

    timeline.push({
      scene,
      start,
      end: start + scene.voiceDurationSeconds,
    });
  });

  return timeline;
}

function buildCaptionFilters(
  inputLabel: string,
  timeline: SceneTimeline[],
  captionStyle: string,
  fontFile: string | null,
) {
  const outputLabel = "vcaptions";
  const filters: string[] = [];
  const fontSize = captionStyle === "심플 자막" ? 58 : 64;
  const textPrefix = fontFile ? `fontfile='${escapeFontFile(fontFile)}':` : "";
  const boxColor =
    captionStyle === "배경박스 자막" ? "0x101010@0.42" : "0x101010@0.30";

  for (const sceneTiming of timeline) {
    const chunks = sceneTiming.scene.caption_chunks.length
      ? sceneTiming.scene.caption_chunks.slice(0, 3)
      : [sceneTiming.scene.text];
    const totalWindow = Math.max(1.4, sceneTiming.end - sceneTiming.start - 0.3);
    const step = totalWindow / chunks.length;

    chunks.forEach((chunk, chunkIndex) => {
      const start = sceneTiming.start + 0.18 + chunkIndex * step;
      const end = Math.min(sceneTiming.end - 0.1, start + Math.max(0.52, step * 0.74));
      const isHighlighted = sceneTiming.scene.highlight_words.some(
        (word) => word && chunk.includes(word),
      );
      const fontColor = isHighlighted ? "0xffc949" : "0xffffff";
      const boxY = 1460;
      const textY = 1520;
      const escaped = escapeDrawtext(chunk);

      filters.push(
        `drawbox=x=118:y=${boxY}:w=844:h=124:color=${boxColor}:t=fill:enable='between(t,${start.toFixed(2)},${end.toFixed(2)})'`,
      );
      filters.push(
        `drawtext=${textPrefix}text='${escaped}':fontcolor=${fontColor}:fontsize='if(lt(t,${(start + 0.16).toFixed(2)}),${fontSize}+16*(1-(t-${start.toFixed(
          2,
        )})/0.16),${fontSize})':x=(w-text_w)/2:y=${textY}:borderw=4:bordercolor=0x111111@0.92:shadowx=0:shadowy=5:shadowcolor=0x000000@0.28:enable='between(t,${start.toFixed(2)},${end.toFixed(2)})'`,
      );
    });
  }

  return `[${inputLabel}]${filters.join(",")}[${outputLabel}]`;
}

function buildCtaFilter(
  inputLabel: string,
  request: RenderVideoRequest,
  finalDuration: number,
  fontFile: string | null,
) {
  const ctaStart = Math.max(0, finalDuration - 1.9);
  const lastScene = request.scenes[request.scenes.length - 1];
  const headline = escapeDrawtext(lastScene.caption_chunks.at(-1) ?? "문피스 지금 보기");
  const subline = escapeDrawtext("오늘 밤 수면 루틴을 바꿔보세요");
  const textPrefix = fontFile ? `fontfile='${escapeFontFile(fontFile)}':` : "";

  return [
    `[${inputLabel}]drawbox=x=72:y=1640:w=936:h=208:color=0x160f0c@0.76:t=fill:enable='between(t,${ctaStart.toFixed(2)},${finalDuration.toFixed(2)})'`,
    `drawbox=x=72:y=1640:w=936:h=208:color=0xff8d59@0.32:t=3:enable='between(t,${ctaStart.toFixed(2)},${finalDuration.toFixed(2)})'`,
    `drawtext=${textPrefix}text='${headline}':fontcolor=0xffffff:fontsize=58:x=(w-text_w)/2:y=1686:borderw=4:bordercolor=0x111111@0.9:enable='between(t,${ctaStart.toFixed(2)},${finalDuration.toFixed(2)})'`,
    `drawtext=${textPrefix}text='${subline}':fontcolor=0xffcf9f:fontsize=34:x=(w-text_w)/2:y=1774:borderw=2:bordercolor=0x111111@0.7:enable='between(t,${ctaStart.toFixed(2)},${finalDuration.toFixed(2)})'[vout]`,
  ].join(",");
}

function buildFilterGraph(request: RenderVideoRequest, fontFile: string | null) {
  const videoFilters: string[] = [];
  const audioFilters: string[] = [];
  const timeline = buildTimeline(request);
  const durations = request.scenes.map((scene) => scene.voiceDurationSeconds);

  request.scenes.forEach((scene, index) => {
    const frames = Math.max(1, Math.round(scene.voiceDurationSeconds * FPS));
    const zoompan = buildZoompanExpression(scene, frames);

    videoFilters.push(
      `[${index}:v]scale=1600:-2,zoompan=z='${zoompan.z}':x='${zoompan.x}':y='${zoompan.y}':d=${frames}:s=${OUTPUT_WIDTH}x${OUTPUT_HEIGHT}:fps=${FPS},trim=duration=${scene.voiceDurationSeconds.toFixed(
        3,
      )},settb=AVTB,setsar=1,format=yuv420p[v${index}]`,
    );

    const audioIndex = request.scenes.length + index;
    audioFilters.push(`[${audioIndex}:a]aresample=44100,asetpts=N/SR/TB[a${index}]`);
  });

  const xfadeFilters: string[] = [];
  let currentVideoLabel = "v0";
  let cumulativeVideoDuration = durations[0];

  for (let index = 1; index < request.scenes.length; index += 1) {
    const previousScene = request.scenes[index - 1];
    const transitionDuration = getTransitionDuration(previousScene);
    const xfadeLabel = `vx${index}`;
    const offset = Math.max(0, cumulativeVideoDuration - transitionDuration);

    xfadeFilters.push(
      `[${currentVideoLabel}][v${index}]xfade=transition=${mapTransitionToXfade(
        previousScene.transition,
      )}:duration=${transitionDuration.toFixed(3)}:offset=${offset.toFixed(3)}[${xfadeLabel}]`,
    );

    currentVideoLabel = xfadeLabel;
    cumulativeVideoDuration += durations[index] - transitionDuration;
  }

  const acrossfadeFilters: string[] = [];
  let currentAudioLabel = "a0";

  for (let index = 1; index < request.scenes.length; index += 1) {
    const previousScene = request.scenes[index - 1];
    const transitionDuration = getTransitionDuration(previousScene);
    const audioLabel = `ax${index}`;

    acrossfadeFilters.push(
      `[${currentAudioLabel}][a${index}]acrossfade=d=${transitionDuration.toFixed(3)}:c1=tri:c2=tri[${audioLabel}]`,
    );

    currentAudioLabel = audioLabel;
  }

  const finalDuration = Math.max(0.1, cumulativeVideoDuration);
  const captionFilter = buildCaptionFilters(
    currentVideoLabel,
    timeline,
    request.globalSettings.captionStyle,
    fontFile,
  );
  const ctaFilter = buildCtaFilter("vcaptions", request, finalDuration, fontFile);

  return {
    filterGraph: [
      ...videoFilters,
      ...audioFilters,
      ...xfadeFilters,
      ...acrossfadeFilters,
      captionFilter,
      ctaFilter,
      `[${currentAudioLabel}]volume=1.0[aout]`,
    ].join(";"),
  };
}

async function runFfmpeg(args: string[]) {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(getSafeFfmpegPath(), args, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stderr = "";

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(stderr || `ffmpeg exited with code ${code}`));
    });
  });
}

async function createThumbnail(videoPath: string, destination: string) {
  await runFfmpeg([
    "-y",
    "-ss",
    "00:00:01.000",
    "-i",
    videoPath,
    "-frames:v",
    "1",
    destination,
  ]);
}

function buildManifest(request: RenderVideoRequest, outputKey: string, thumbnailKey: string) {
  return JSON.stringify(
    {
      presetId: request.presetId,
      presetLabel: request.presetLabel,
      globalSettings: request.globalSettings,
      seoMetadata: request.seoMetadata,
      scenes: request.scenes.map((scene) => ({
        id: scene.id,
        tag: scene.tag,
        title: scene.title,
        purpose: scene.purpose,
        motion: scene.motion,
        transition: scene.transition,
        voiceDurationSeconds: scene.voiceDurationSeconds,
        castType: scene.cast_type,
        captionChunks: scene.caption_chunks,
        highlightWords: scene.highlight_words,
        shotType: scene.shot_type,
        emotionTone: scene.emotion_tone,
      })),
      outputKey,
      thumbnailKey,
      createdAt: new Date().toISOString(),
    },
    null,
    2,
  );
}

export async function runRenderVideoJob(jobId: string, request: RenderVideoRequest) {
  const workingDir = await fs.mkdtemp(path.join(os.tmpdir(), `moonpiece-render-${jobId}-`));

  try {
    updateRenderJob(jobId, {
      status: "processing",
      progress: 8,
      message: "장면 자산을 다운로드하는 중",
      error: null,
    });

    const imagePaths: string[] = [];
    const audioPaths: string[] = [];

    for (const [index, scene] of request.scenes.entries()) {
      const imagePath = path.join(workingDir, `scene-${index + 1}.jpg`);
      const audioPath = path.join(workingDir, `scene-${index + 1}.mp3`);

      await downloadFile(scene.imageUrl, imagePath);
      await writeVoiceFile(scene.audioDataUrl, audioPath);

      imagePaths.push(imagePath);
      audioPaths.push(audioPath);

      updateRenderJob(jobId, {
        progress: 10 + Math.round(((index + 1) / request.scenes.length) * 18),
        message: `장면 ${index + 1} 자산 준비 완료`,
      });
    }

    updateRenderJob(jobId, {
      progress: 34,
      message: "FFmpeg 필터 그래프를 구성하는 중",
    });

    const fontFile = await resolveFontFile();
    const { filterGraph } = buildFilterGraph(request, fontFile);
    const outputVideoPath = path.join(workingDir, "output.mp4");
    const thumbnailPath = path.join(workingDir, "thumbnail.jpg");

    const ffmpegArgs = [
      "-y",
      ...imagePaths.flatMap((imagePath) => [
        "-loop",
        "1",
        "-framerate",
        String(FPS),
        "-i",
        imagePath,
      ]),
      ...audioPaths.flatMap((audioPath) => ["-i", audioPath]),
      "-filter_complex",
      filterGraph,
      "-map",
      "[vout]",
      "-map",
      "[aout]",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "20",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      "-shortest",
      outputVideoPath,
    ];

    updateRenderJob(jobId, {
      progress: 46,
      message: "모션, 자막, CTA 연출로 렌더링 중",
    });

    await runFfmpeg(ffmpegArgs);
    await createThumbnail(outputVideoPath, thumbnailPath);

    updateRenderJob(jobId, {
      progress: 82,
      message: "R2로 결과물을 업로드하는 중",
    });

    const outputBuffer = await fs.readFile(outputVideoPath);
    const thumbnailBuffer = await fs.readFile(thumbnailPath);

    const outputKey = `renders/${jobId}/final.mp4`;
    const thumbnailKey = `renders/${jobId}/thumbnail.jpg`;
    const manifestKey = `renders/${jobId}/manifest.json`;

    await putR2Object({
      key: outputKey,
      body: outputBuffer,
      contentType: "video/mp4",
    });

    await putR2Object({
      key: thumbnailKey,
      body: thumbnailBuffer,
      contentType: "image/jpeg",
    });

    await putR2Object({
      key: manifestKey,
      body: buildManifest(request, outputKey, thumbnailKey),
      contentType: "application/json",
    });

    const [outputUrl, thumbnailUrl, manifestUrl] = await Promise.all([
      getSignedR2ObjectUrl(outputKey),
      getSignedR2ObjectUrl(thumbnailKey),
      getSignedR2ObjectUrl(manifestKey),
    ]);

    updateRenderJob(jobId, {
      status: "completed",
      progress: 100,
      message: "렌더 완료",
      outputUrl,
      thumbnailUrl,
      manifestUrl,
      error: null,
    });
  } catch (error) {
    updateRenderJob(jobId, {
      status: "error",
      progress: 100,
      message: "렌더 실패",
      error:
        error instanceof Error
          ? error.message
          : "영상 렌더 중 알 수 없는 오류가 발생했습니다.",
    });
  } finally {
    await fs.rm(workingDir, { recursive: true, force: true });
  }
}
