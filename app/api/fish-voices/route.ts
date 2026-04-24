import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 3600;

type FishVoiceApiItem = {
  _id?: string;
  title?: string;
  description?: string;
  tags?: string[];
  languages?: string[];
  like_count?: number;
};

type FishVoiceOption = {
  id: string;
  label: string;
  concept: string;
  description: string;
  languages: string[];
  tags: string[];
  likeCount: number;
};

const curatedKoreanVoiceIds = [
  "5c71ab35290241ed842d036e4bb0e5da",
  "a86d9eac550d4814b9b4f6fc53661930",
];

const curatedVoiceOverrides: Record<
  string,
  Pick<FishVoiceOption, "concept" | "description">
> = {
  "5c71ab35290241ed842d036e4bb0e5da": {
    concept: "한국어 여성 나레이션형 차분한 톤",
    description:
      "한국어 광고/설명형 숏폼에 우선 추천하는 아나운서 톤 보이스입니다.",
  },
  "a86d9eac550d4814b9b4f6fc53661930": {
    concept: "한국어 대체 보이스",
    description:
      "공개 한국어 보이스 풀이 적을 때만 보조로 노출하는 대체 보이스입니다.",
  },
};

async function getFishApiKey() {
  if (process.env.FISH_AUDIO_API_KEY) {
    return process.env.FISH_AUDIO_API_KEY;
  }

  try {
    const raw = await fs.readFile(path.join(process.cwd(), ".dev.vars"), "utf8");
    const line = raw
      .split(/\r?\n/)
      .find((entry) => entry.startsWith("FISH_AUDIO_API_KEY="));

    return line?.split("=").slice(1).join("=") ?? null;
  } catch {
    return null;
  }
}

function normalizeTags(item: FishVoiceApiItem) {
  return Array.isArray(item.tags)
    ? item.tags.map((tag) => String(tag).toLowerCase())
    : [];
}

function normalizeLanguages(item: FishVoiceApiItem) {
  return Array.isArray(item.languages)
    ? item.languages.map((language) => String(language).toLowerCase())
    : [];
}

function inferGender(tags: string[]) {
  if (tags.includes("female")) {
    return "여성";
  }

  if (tags.includes("male")) {
    return "남성";
  }

  return "중성";
}

function inferStyle(tags: string[]) {
  if (tags.includes("advertisement") || tags.includes("social-media")) {
    return "광고형";
  }

  if (tags.includes("conversational")) {
    return "대화형";
  }

  if (tags.includes("narration")) {
    return "나레이션형";
  }

  return "범용";
}

function inferMood(tags: string[]) {
  if (tags.includes("warm")) {
    return "따뜻한 톤";
  }

  if (tags.includes("calm")) {
    return "차분한 톤";
  }

  if (tags.includes("energetic")) {
    return "경쾌한 톤";
  }

  if (tags.includes("authoritative")) {
    return "신뢰감 톤";
  }

  return "기본 톤";
}

function buildConcept(item: FishVoiceApiItem) {
  const tags = normalizeTags(item);
  return `한국어 ${inferGender(tags)} ${inferStyle(tags)} ${inferMood(tags)}`;
}

function scoreVoice(item: FishVoiceApiItem) {
  const tags = normalizeTags(item);
  const languages = normalizeLanguages(item);

  let score = typeof item.like_count === "number" ? item.like_count : 0;

  if (item._id === "5c71ab35290241ed842d036e4bb0e5da") {
    score += 50_000;
  }

  if (item._id === "a86d9eac550d4814b9b4f6fc53661930") {
    score -= 4_000;
  }

  if (languages.includes("ko")) {
    score += 10_000;
  } else {
    score -= 10_000;
  }

  if (tags.includes("advertisement")) {
    score += 2000;
  }
  if (tags.includes("social-media")) {
    score += 1600;
  }
  if (tags.includes("conversational")) {
    score += 1400;
  }
  if (tags.includes("narration")) {
    score += 1200;
  }
  if (tags.includes("warm") || tags.includes("calm")) {
    score += 600;
  }
  if (tags.includes("anime") || tags.includes("character-voice")) {
    score -= 4000;
  }
  if (tags.includes("sports commentary")) {
    score -= 2500;
  }

  return score;
}

async function fetchFishVoicePage(
  apiKey: string,
  pageNumber: number,
  pageSize: number,
) {
  const response = await fetch(
    `https://api.fish.audio/model?page_size=${pageSize}&page_number=${pageNumber}`,
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(`Fish voice list fetch failed with ${response.status}.`);
  }

  return (await response.json()) as {
    items?: FishVoiceApiItem[];
  };
}

function toOption(item: FishVoiceApiItem): FishVoiceOption | null {
  if (!item._id || !item.title) {
    return null;
  }

  const tags = Array.isArray(item.tags) ? item.tags.map(String) : [];
  const languages = Array.isArray(item.languages)
    ? item.languages.map(String)
    : [];
  const override = curatedVoiceOverrides[item._id];
  const concept = override?.concept ?? buildConcept(item);
  const description =
    override?.description ||
    item.description?.trim() ||
    `${concept}으로 문피스 숏폼 나레이션에 맞춘 추천 보이스입니다.`;

  return {
    id: item._id,
    label: item.title.trim(),
    concept,
    description,
    languages,
    tags,
    likeCount: item.like_count ?? 0,
  };
}

export async function GET() {
  const apiKey = await getFishApiKey();

  if (!apiKey) {
    return NextResponse.json(
      { error: "FISH_AUDIO_API_KEY is not configured on the server." },
      { status: 500 },
    );
  }

  try {
    const pages = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        fetchFishVoicePage(apiKey, index + 1, 120),
      ),
    );

    const allItems = pages.flatMap((page) => page.items ?? []);
    const koreanOnly = allItems.filter((item) =>
      normalizeLanguages(item).includes("ko"),
    );

    const recommendedSource =
      koreanOnly
        .filter((item) => !normalizeTags(item).includes("character-voice"))
        .filter((item) => !normalizeTags(item).includes("anime"))
        .sort((left, right) => scoreVoice(right) - scoreVoice(left))
        .slice(0, 12);

    const curatedFallback = allItems.filter((item) =>
      curatedKoreanVoiceIds.includes(item._id ?? ""),
    );

    const source = recommendedSource.length ? recommendedSource : curatedFallback;

    const voices = source
      .map(toOption)
      .filter((voice): voice is FishVoiceOption => !!voice);

    return NextResponse.json({
      voices,
      warning:
        voices.length < 2
          ? "한국어 공개 보이스 풀이 매우 적어 결과가 제한적일 수 있습니다."
          : null,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Fish voice list fetch failed.",
      },
      { status: 500 },
    );
  }
}
