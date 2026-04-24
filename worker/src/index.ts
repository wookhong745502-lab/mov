type Env = {
  FAL_KEY: string;
  FAL_MODEL_ID?: string;
  FISH_AUDIO_API_KEY: string;
  FISH_MODEL_ID?: string;
  ALLOWED_ORIGIN?: string;
  R2_BUCKET_NAME?: string;
  ASSETS_BUCKET?: R2Bucket;
};

type CastType =
  | "korean_pregnant_woman"
  | "korean_couple"
  | "husband_pov_share";

type ImageSubmitBody = {
  sceneId: string;
  presetLabel: string;
  globalSettings: {
    duration: string;
    visualStyle: string;
    voiceTone: string;
    captionStyle: string;
    motion: string;
    transition: string;
    searchSeed: string;
  };
  scene: {
    id: string;
    tag: string;
    title: string;
    purpose: string;
    text: string;
    image_prompt: string;
    motion: string;
    transition: string;
    cast_type: CastType;
    caption_chunks: string[];
    highlight_words: string[];
    shot_type: string;
    emotion_tone: string;
    search_hook_text: string;
  };
};

type VoiceBody = {
  sceneId: string;
  text: string;
  voiceTone: string;
  referenceId: string;
};

type FalImage = {
  url?: string;
  content_type?: string;
  width?: number;
  height?: number;
};

const FAL_QUEUE_BASE_URL = "https://queue.fal.run";
const FISH_API_BASE_URL = "https://api.fish.audio";
const HUMAN_ANATOMY_SAFETY_RULE =
  "Revised Human Presence & Anatomy Safety Rule: depict only adult pregnant women with anatomically accurate proportions, realistic hands, natural limbs, stable torso geometry, plausible fetal bump shape, and physically consistent posture. Avoid duplicated fingers, malformed joints, warped abdomen, broken spine, and any collapsed or distorted body parts.";

function jsonResponse(data: unknown, env: Env, init?: ResponseInit) {
  const origin = env.ALLOWED_ORIGIN ?? "http://localhost:3000";

  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type,Authorization",
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
}

function buildCharacterAnchor(presetLabel: string, castType: CastType) {
  const isHusbandShare = presetLabel.includes("남편");

  if (!isHusbandShare && castType === "korean_pregnant_woman") {
    return [
      "Character anchor:",
      "Korean pregnant woman in her late 20s or early 30s.",
      "Soft oval face, natural pale-warm skin tone, straight black hair, calm premium homewear in cream or oatmeal.",
      "Warm Korean apartment bedroom with ivory bedding, oak wood furniture, soft morning light.",
    ].join(" ");
  }

  return [
    "Character anchor for husband-share campaign:",
    "Wife: Korean pregnant woman in her early 30s, soft oval face, straight black hair with natural bangs, calm cream knit lounge set.",
    "Husband: Korean man in his early 30s, neat short black hair, clean gentle look, beige lounge wear.",
    "Environment: the same premium Korean apartment bedroom in warm oak and ivory tones.",
    "Keep the exact same couple identity, wardrobe mood, room palette, and face family across every scene.",
  ].join(" ");
}

function buildCastLock(body: ImageSubmitBody) {
  const anchor = buildCharacterAnchor(body.presetLabel, body.scene.cast_type);

  switch (body.scene.cast_type) {
    case "korean_couple":
      return [
        anchor,
        "Cast lock: one Korean adult pregnant woman and one Korean adult husband only.",
        "Both must be visible or clearly implied in a way that feels like the same couple across scenes.",
        "No extra people, no children, no mixed ethnicity ambiguity.",
      ].join(" ");
    case "husband_pov_share":
      return [
        anchor,
        "Cast lock: keep the same Korean pregnant wife as the visual center, but frame the moment from a caring husband's point of view or with his supportive presence nearby.",
        "If the husband appears, show only one husband and one pregnant wife.",
      ].join(" ");
    case "korean_pregnant_woman":
    default:
      return [
        anchor,
        "Cast lock: one Korean adult pregnant woman only.",
        "No extra people, no glamour styling, no lingerie framing, no influencer-fashion posing.",
      ].join(" ");
  }
}

function buildPromptRewriteRule(body: ImageSubmitBody) {
  if (body.presetLabel.includes("남편")) {
    return [
      "This is a husband-share reel.",
      "Prioritize relational warmth, caring couple energy, husband empathy, and believable Korean family-home realism.",
      "The result should feel like a premium Korean couple ad, not a generic stock portrait.",
    ].join(" ");
  }

  return [
    "This is a premium Moonpiece short-form still.",
    "Prioritize Korean lifestyle realism, elegant maternity comfort, and premium product-ad credibility.",
  ].join(" ");
}

function buildScenePrompt(body: ImageSubmitBody) {
  const captionBurst = body.scene.caption_chunks.join(" | ");
  const highlightWords = body.scene.highlight_words.join(", ");

  return [
    HUMAN_ANATOMY_SAFETY_RULE,
    buildCastLock(body),
    buildPromptRewriteRule(body),
    `Moonpiece branded short-form still for preset ${body.presetLabel}.`,
    `Visual style: ${body.globalSettings.visualStyle}. Caption style: ${body.globalSettings.captionStyle}.`,
    `Scene role: ${body.scene.tag}. Scene purpose: ${body.scene.purpose}.`,
    `Shot type: ${body.scene.shot_type}. Emotion tone: ${body.scene.emotion_tone}.`,
    `Camera motion preparation: ${body.scene.motion}. Transition pairing: ${body.scene.transition}.`,
    `Narration context: ${body.scene.text}`,
    `Caption burst pacing: ${captionBurst}`,
    `Highlighted keywords: ${highlightWords}`,
    body.scene.image_prompt,
    "Create a premium 9:16 vertical commercial frame with clean breathing room and strong lower-third subtitle readability.",
    "Use realistic commercial photography, premium Korean lifestyle art direction, stable brand-world continuity, and product-friendly composition.",
    "No deformed hands, no warped belly, no uncanny face, no duplicate limbs, no extra people, no text baked into the image.",
    "No fake search bar or top search UI inside the image.",
    "Return the most polished, ad-ready Korean lifestyle photography look possible.",
  ].join("\n");
}

async function readRequestJson<T>(request: Request) {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

function getFalModelId(env: Env) {
  return env.FAL_MODEL_ID ?? "fal-ai/flux-pro/v1.1";
}

function getFalPollingModelId(modelId: string) {
  const segments = modelId.split("/").filter(Boolean);

  if (segments.length <= 2) {
    return modelId;
  }

  return segments.slice(0, -1).join("/");
}

function getFishModelId(env: Env) {
  return env.FISH_MODEL_ID ?? "s2-pro";
}

async function fetchFalJson<T>(env: Env, path: string, init?: RequestInit) {
  const response = await fetch(`${FAL_QUEUE_BASE_URL}/${path}`, {
    ...init,
    headers: {
      Authorization: `Key ${env.FAL_KEY}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const raw = await response.text();
  const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};

  if (!response.ok) {
    const errorMessage =
      typeof parsed.detail === "string"
        ? parsed.detail
        : typeof parsed.message === "string"
          ? parsed.message
          : "Fal API request failed.";

    throw new Error(errorMessage);
  }

  return parsed as T;
}

function toneToProsody(voiceTone: string) {
  switch (voiceTone) {
    case "신뢰감":
      return { speed: 0.96, volume: 1 };
    case "경쾌함":
      return { speed: 1.08, volume: 2 };
    case "나긋나긋":
      return { speed: 0.9, volume: 0 };
    default:
      return { speed: 1, volume: 0 };
  }
}

function resolveVoiceProsody(voiceTone: string) {
  if (voiceTone.includes("신뢰")) {
    return { speed: 0.98, volume: 0 };
  }

  if (voiceTone.includes("경쾌")) {
    return { speed: 1.02, volume: 0 };
  }

  if (voiceTone.includes("나긋") || voiceTone.includes("차분")) {
    return { speed: 0.92, volume: -1 };
  }

  return toneToProsody(voiceTone);
}

function normalizeNarrationText(text: string) {
  const cleaned = text
    .replace(/[#*_~`]/g, " ")
    .replace(/[|/]/g, ", ")
    .replace(/\s+/g, " ")
    .replace(/([,.!?]){2,}/g, "$1")
    .trim();

  const punctuated =
    cleaned.endsWith(".") || cleaned.endsWith("!") || cleaned.endsWith("?")
      ? cleaned
      : `${cleaned}.`;

  return punctuated
    .replace(/남편분들/g, "남편분들,")
    .replace(/문피스 바디필로우/g, "문피스 바디필로우,")
    .replace(/문피스 임산부 바디필로우/g, "문피스 임산부 바디필로우,");
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;

  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, index + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

async function measureImageBytes(url: string) {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      return null;
    }

    const buffer = await response.arrayBuffer();
    return buffer.byteLength;
  } catch {
    return null;
  }
}

async function scoreCandidate(image: FalImage) {
  const notes: string[] = [];
  const bytes = image.url ? await measureImageBytes(image.url) : null;
  let score = 0;

  if (image.content_type?.includes("jpeg") || image.content_type?.includes("jpg")) {
    score += 22;
  } else if (image.content_type?.includes("png")) {
    score -= 20;
    notes.push("png candidate deprioritized");
  } else {
    notes.push("content-type missing");
  }

  if (typeof image.width === "number" && typeof image.height === "number") {
    const ratio = image.width / image.height;
    const targetRatio = 9 / 16;
    const delta = Math.abs(ratio - targetRatio);

    if (image.height > image.width) {
      score += 24;
    } else {
      score -= 16;
      notes.push("not vertical enough");
    }

    if (delta <= 0.05) {
      score += 20;
    } else if (delta <= 0.1) {
      score += 10;
    }

    if (image.height >= 1400) {
      score += 12;
    }
  } else {
    notes.push("missing dimensions");
  }

  if (bytes !== null) {
    if (bytes >= 220_000) {
      score += 20;
    } else if (bytes >= 140_000) {
      score += 14;
    } else if (bytes >= 95_000) {
      score += 10;
    } else {
      score -= 24;
      notes.push("file too small");
    }
  } else {
    notes.push("byte size unavailable");
  }

  if (!image.url) {
    score -= 40;
    notes.push("missing image url");
  }

  return {
    url: image.url ?? "",
    contentType: image.content_type ?? null,
    width: image.width ?? null,
    height: image.height ?? null,
    bytes,
    score,
    notes,
  };
}

async function rankCandidates(images: FalImage[]) {
  const scored = await Promise.all(images.map((image) => scoreCandidate(image)));
  const sorted = [...scored].sort((left, right) => right.score - left.score);
  const best = sorted[0];
  const qualityNotes = [...(best?.notes ?? [])];

  if (!best) {
    qualityNotes.push("no candidates available");
  } else if (best.score < 46) {
    qualityNotes.push("candidate quality score too low");
  }

  const qualityGatePassed =
    !!best &&
    (best.contentType?.includes("jpeg") || best.contentType?.includes("jpg")) &&
    best.score >= 46 &&
    typeof best.height === "number" &&
    typeof best.width === "number" &&
    best.height > best.width &&
    (best.bytes ?? 0) >= 95_000;

  return {
    best,
    qualityGatePassed,
    qualityNotes,
    candidates: scored,
  };
}

async function handleImageSubmit(request: Request, env: Env) {
  const body = await readRequestJson<ImageSubmitBody>(request);

  if (!body?.scene?.image_prompt || !body.sceneId) {
    return jsonResponse(
      { error: "이미지 생성 요청 본문이 올바르지 않습니다." },
      env,
      { status: 400 },
    );
  }

  const modelId = getFalModelId(env);
  const payload = {
    prompt: buildScenePrompt(body),
    aspect_ratio: "9:16",
    num_images: 3,
    output_format: "jpeg",
    safety_tolerance: "2",
    enhance_prompt: false,
  };

  try {
    const result = await fetchFalJson<{
      request_id: string;
      queue_position?: number;
    }>(env, modelId, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return jsonResponse(
      {
        requestId: result.request_id,
        queuePosition: result.queue_position ?? null,
        prompt: payload.prompt,
        modelId,
      },
      env,
    );
  } catch (error) {
    return jsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Fal image request failed.",
      },
      env,
      { status: 500 },
    );
  }
}

async function handleImageStatus(url: URL, env: Env) {
  const requestId = url.searchParams.get("requestId");

  if (!requestId) {
    return jsonResponse({ error: "requestId is required." }, env, { status: 400 });
  }

  const modelId = getFalPollingModelId(getFalModelId(env));

  try {
    const result = await fetchFalJson<{
      status: "IN_QUEUE" | "IN_PROGRESS" | "COMPLETED";
      queue_position?: number;
      logs?: Array<{ message?: string }>;
      error?: { message?: string };
    }>(env, `${modelId}/requests/${requestId}/status`, {
      method: "GET",
    });

    return jsonResponse(
      {
        requestId,
        status: result.error ? "FAILED" : result.status,
        queuePosition: result.queue_position ?? null,
        logs: Array.isArray(result.logs)
          ? result.logs
              .map((log) => log.message)
              .filter((value): value is string => typeof value === "string")
          : [],
        error: result.error?.message,
      },
      env,
    );
  } catch (error) {
    return jsonResponse(
      {
        requestId,
        status: "FAILED",
        queuePosition: null,
        logs: [],
        error:
          error instanceof Error
            ? error.message
            : "Fal image status request failed.",
      },
      env,
      { status: 500 },
    );
  }
}

async function handleImageResult(url: URL, env: Env) {
  const requestId = url.searchParams.get("requestId");

  if (!requestId) {
    return jsonResponse({ error: "requestId is required." }, env, { status: 400 });
  }

  const modelId = getFalPollingModelId(getFalModelId(env));

  try {
    const result = await fetchFalJson<{
      images?: FalImage[];
      prompt?: string;
      seed?: number;
    }>(env, `${modelId}/requests/${requestId}`, {
      method: "GET",
    });

    const images = result.images?.filter((image) => !!image.url) ?? [];

    if (!images.length) {
      throw new Error("No image candidates returned by Fal.");
    }

    const ranked = await rankCandidates(images);

    if (!ranked.best?.url) {
      throw new Error("No usable image candidate passed ranking.");
    }

    return jsonResponse(
      {
        requestId,
        status: "COMPLETED",
        imageUrl: ranked.best.url,
        contentType: ranked.best.contentType,
        width: ranked.best.width,
        height: ranked.best.height,
        prompt: result.prompt ?? "",
        seed: result.seed ?? null,
        selectedVariantIndex: ranked.candidates.findIndex(
          (candidate) => candidate.url === ranked.best?.url,
        ),
        candidateCount: ranked.candidates.length,
        qualityGatePassed: ranked.qualityGatePassed,
        qualityNotes: ranked.qualityNotes,
        candidates: ranked.candidates,
      },
      env,
    );
  } catch (error) {
    return jsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Fal image result request failed.",
      },
      env,
      { status: 500 },
    );
  }
}

async function handleVoiceGenerate(request: Request, env: Env) {
  const body = await readRequestJson<VoiceBody>(request);

  if (!body?.text || !body.referenceId) {
    return jsonResponse(
      { error: "Fish Audio requires text and referenceId." },
      env,
      { status: 400 },
    );
  }

  const fishModelId = getFishModelId(env);
  const normalizedText = normalizeNarrationText(body.text);

  try {
    const response = await fetch(`${FISH_API_BASE_URL}/v1/tts`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.FISH_AUDIO_API_KEY}`,
        "Content-Type": "application/json",
        model: fishModelId,
      },
      body: JSON.stringify({
        text: normalizedText,
        reference_id: body.referenceId,
        format: "mp3",
        sample_rate: 44100,
        mp3_bitrate: 128,
        normalize: true,
        chunk_length: 260,
        min_chunk_length: 80,
        latency: "balanced",
        temperature: 0.35,
        top_p: 0.7,
        repetition_penalty: 1.15,
        condition_on_previous_chunks: true,
        prosody: resolveVoiceProsody(body.voiceTone),
      }),
    });

    if (!response.ok) {
      const raw = await response.text();
      const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
      const message =
        parsed && typeof parsed.message === "string"
          ? parsed.message
          : "Fish Audio TTS generation failed.";

      throw new Error(message);
    }

    const contentType = response.headers.get("content-type") ?? "audio/mpeg";
    const audioBuffer = await response.arrayBuffer();
    const audioDataUrl = `data:${contentType};base64,${arrayBufferToBase64(audioBuffer)}`;

    return jsonResponse(
      {
        sceneId: body.sceneId,
        audioDataUrl,
        contentType,
        referenceId: body.referenceId,
        model: fishModelId,
      },
      env,
    );
  } catch (error) {
    return jsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Fish Audio request failed.",
      },
      env,
      { status: 500 },
    );
  }
}

const worker = {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return jsonResponse({ ok: true }, env, { status: 204 });
    }

    if (request.method === "POST" && url.pathname === "/api/media/image/submit") {
      return handleImageSubmit(request, env);
    }

    if (request.method === "GET" && url.pathname === "/api/media/image/status") {
      return handleImageStatus(url, env);
    }

    if (request.method === "GET" && url.pathname === "/api/media/image/result") {
      return handleImageResult(url, env);
    }

    if (request.method === "POST" && url.pathname === "/api/media/voice/generate") {
      return handleVoiceGenerate(request, env);
    }

    return jsonResponse({ error: "Not found" }, env, { status: 404 });
  },
};

export default worker;
