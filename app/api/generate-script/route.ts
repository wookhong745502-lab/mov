import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import {
  motionOptions,
  transitionOptions,
  viralPresets,
  type CastType,
  type GenerateScriptRequest,
  type GenerateScriptResponse,
} from "@/lib/harness-presets";

export const runtime = "nodejs";

const MODEL_NAME = "gemini-2.5-flash";
const castTypeOptions: CastType[] = [
  "korean_pregnant_woman",
  "korean_couple",
  "husband_pov_share",
];

const responseJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["suggested_preset_id", "scenes", "seo_metadata"],
  properties: {
    suggested_preset_id: {
      type: "string",
      enum: viralPresets.map((preset) => preset.id),
    },
    scenes: {
      type: "array",
      minItems: 4,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "text",
          "image_prompt",
          "motion",
          "transition",
          "cast_type",
          "caption_chunks",
          "highlight_words",
          "shot_type",
          "emotion_tone",
          "search_hook_text",
        ],
        properties: {
          text: { type: "string" },
          image_prompt: { type: "string" },
          motion: { type: "string", enum: [...motionOptions] },
          transition: { type: "string", enum: [...transitionOptions] },
          cast_type: { type: "string", enum: castTypeOptions },
          caption_chunks: {
            type: "array",
            minItems: 2,
            maxItems: 4,
            items: { type: "string" },
          },
          highlight_words: {
            type: "array",
            minItems: 1,
            maxItems: 4,
            items: { type: "string" },
          },
          shot_type: { type: "string" },
          emotion_tone: { type: "string" },
          search_hook_text: { type: "string" },
        },
      },
    },
    seo_metadata: {
      type: "object",
      additionalProperties: false,
      required: ["youtube_title", "insta_caption", "aeo_summary"],
      properties: {
        youtube_title: { type: "string" },
        insta_caption: { type: "string" },
        aeo_summary: { type: "string" },
      },
    },
  },
} as const;

function isGenerateScriptRequest(value: unknown): value is GenerateScriptRequest {
  if (!value || typeof value !== "object") {
    return false;
  }

  const payload = value as GenerateScriptRequest;

  return (
    typeof payload.presetId === "string" &&
    typeof payload.presetLabel === "string" &&
    typeof payload.sceneCount === "number" &&
    typeof payload.promptInput === "string" &&
    !!payload.globalSettings &&
    Array.isArray(payload.sceneBlueprints)
  );
}

function isGenerateScriptResponse(value: unknown): value is GenerateScriptResponse {
  if (!value || typeof value !== "object") {
    return false;
  }

  const response = value as GenerateScriptResponse;

  return (
    typeof response.suggested_preset_id === "string" &&
    Array.isArray(response.scenes) &&
    response.scenes.length === 4 &&
    response.scenes.every(
      (scene) =>
        typeof scene.text === "string" &&
        typeof scene.image_prompt === "string" &&
        typeof scene.motion === "string" &&
        typeof scene.transition === "string" &&
        typeof scene.cast_type === "string" &&
        castTypeOptions.includes(scene.cast_type as CastType) &&
        Array.isArray(scene.caption_chunks) &&
        scene.caption_chunks.every((chunk) => typeof chunk === "string") &&
        Array.isArray(scene.highlight_words) &&
        scene.highlight_words.every((word) => typeof word === "string") &&
        typeof scene.shot_type === "string" &&
        typeof scene.emotion_tone === "string" &&
        typeof scene.search_hook_text === "string",
    ) &&
    !!response.seo_metadata &&
    typeof response.seo_metadata.youtube_title === "string" &&
    typeof response.seo_metadata.insta_caption === "string" &&
    typeof response.seo_metadata.aeo_summary === "string"
  );
}

function buildHusbandShareAnchorBlock() {
  return `
[Husband-Share Couple Anchor]
- Wife anchor: Korean pregnant woman, early 30s, soft oval face, straight black hair with natural bangs, cream knit lounge set.
- Husband anchor: Korean man, early 30s, neat short black hair, warm gentle expression, beige lounge wear.
- Home anchor: premium Korean apartment bedroom, ivory bedding, oak wood furniture, soft daylight.
- Keep the exact same couple identity across all 4 scenes.
- Scene 1 and 2 may focus on the wife, but the campaign should still feel like the same couple story.
- Scene 3 and 4 should make the husband-share emotional payoff clearer.
  `.trim();
}

function buildUserPrompt(payload: GenerateScriptRequest) {
  const blueprintGuide = payload.sceneBlueprints
    .map((scene, index) => `${index + 1}. ${scene.tag} | ${scene.title} | ${scene.purpose}`)
    .join("\n");

  const presetGuide = viralPresets
    .map((preset) => `${preset.id}: ${preset.label} / ${preset.summary}`)
    .join("\n");

  const isHusbandShare =
    payload.presetId === "husband-share" || payload.promptInput.includes("남편");

  return `
Moonpiece 임산부 바디필로우 숏폼 대본과 메타데이터를 생성하세요.

[Campaign Context]
- brand: Moonpiece
- product: pregnancy body pillow
- selected preset: ${payload.presetLabel}
- user prompt: ${payload.promptInput}
- duration: ${payload.globalSettings.duration}
- visual style: ${payload.globalSettings.visualStyle}
- voice tone: ${payload.globalSettings.voiceTone}
- caption style: ${payload.globalSettings.captionStyle}
- default motion: ${payload.globalSettings.motion}
- default transition: ${payload.globalSettings.transition}

[Available Presets]
${presetGuide}

[Scene Order]
${blueprintGuide}

[Casting Lock Rules]
- All humans must be Korean adults only.
- "korean_pregnant_woman" means one Korean pregnant woman only, in a premium Korean home environment.
- "korean_couple" means one Korean pregnant woman and one Korean adult husband only.
- "husband_pov_share" means the wife is the visual center, but the framing should feel like a caring husband's perspective or supportive presence.
- Avoid mixed ethnicity ambiguity, glamour styling, lingerie framing, distorted anatomy, or exaggerated belly size.
- Image prompts must preserve the same face family, hair tone, wardrobe mood, and room palette across scenes.

${isHusbandShare ? buildHusbandShareAnchorBlock() : ""}

[Caption Rules]
- Write scene text in Korean and make it feel like high-performing short-form ad copy, not blog narration.
- caption_chunks must be short and punchy, usually 4 to 9 Korean characters.
- Return 2 to 4 caption chunks per scene only.
- highlight_words must contain the most scroll-stopping keywords in that scene.
- Scene 1 should open with a hard hook.
- Scene 4 should close with a direct conversion CTA.
- Do not make overlapping or overly long subtitle chunks.

[Image Prompt Rules]
- Write image_prompt in English for Flux.1 Pro.
- Make the prompt feel like premium Korean commercial still photography.
- Include realistic Korean apartment interior, natural black hair, soft neutral homewear, elegant maternity styling, and clean vertical framing.
- Do not ask for a search bar overlay or top search UI.
- Naturally reinforce stable cast continuity and premium body-pillow advertising composition.
- Include anatomically realistic adult pregnancy cues only.

[Output Rules]
- Return exactly ${payload.sceneCount} scenes.
- suggested_preset_id must be the preset id that best matches the user prompt.
- motion and transition must use the allowed enum values only.
- shot_type and emotion_tone should be short English control strings.
- search_hook_text may still be returned as short hook metadata, but it will not be rendered as a search bar.
- Write seo_metadata in Korean.
- Return valid JSON only.
  `.trim();
}

export async function POST(request: NextRequest) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured on the server." },
      { status: 500 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "요청 본문을 JSON으로 읽지 못했습니다." },
      { status: 400 },
    );
  }

  if (!isGenerateScriptRequest(body)) {
    return NextResponse.json(
      { error: "대본 생성 요청 스키마가 올바르지 않습니다." },
      { status: 400 },
    );
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: buildUserPrompt(body),
      config: {
        temperature: 0.68,
        responseMimeType: "application/json",
        responseJsonSchema,
        systemInstruction:
          "You are Moonpiece's lead short-form strategist. Return only valid JSON that matches the schema exactly. No markdown, no extra prose.",
      },
    });

    if (!response.text) {
      throw new Error("Gemini returned an empty response.");
    }

    const parsed = JSON.parse(response.text) as unknown;

    if (!isGenerateScriptResponse(parsed)) {
      throw new Error("Gemini returned JSON, but the payload shape was invalid.");
    }

    return NextResponse.json(parsed);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Gemini 호출 중 알 수 없는 오류가 발생했습니다.",
      },
      { status: 500 },
    );
  }
}
