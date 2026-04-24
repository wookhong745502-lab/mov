import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const sourceDir =
  "C:\\project\\mov\\output\\quality-shortform\\2026-04-24T02-06-06-034Z-husband-share-manual-v2";
const outputDir = path.join(
  "C:\\project\\mov\\output\\quality-shortform",
  `${new Date().toISOString().replace(/[:.]/g, "-")}-husband-share-voice-refresh`,
);

const voiceReferenceId = "5c71ab35290241ed842d036e4bb0e5da";
const voiceTone = "신뢰감";

const scenes = [
  {
    id: "scene-01",
    tag: "Hook",
    title: "남편분들 보세요",
    purpose: "첫 장면에서 공감과 문제 제기를 강하게 주는 도입",
    text: "남편분들, 아내가 밤마다 뒤척이는 이유를 같이 알아야 진짜 도움이 됩니다.",
    motion: "Zoom In",
    transition: "Cross Dissolve",
    voiceDurationSeconds: 0,
    voiceDurationLabel: "",
    cast_type: "korean_couple",
    caption_chunks: ["남편분들", "이건 꼭", "보셔야 해요"],
    highlight_words: ["남편분들", "꼭"],
    shot_type: "warm-couple-close-up",
    emotion_tone: "warm-shared-concern",
    search_hook_text: "",
  },
  {
    id: "scene-02",
    tag: "Pain",
    title: "왜 자꾸 깨는지",
    purpose: "허리, 골반, 다리 쪽 불편을 공감형으로 전달",
    text: "배가 커질수록 허리와 골반이 쉽게 무너져서 잠이 들어도 자꾸 깨게 됩니다.",
    motion: "Zoom In",
    transition: "Cross Dissolve",
    voiceDurationSeconds: 0,
    voiceDurationLabel: "",
    cast_type: "husband_pov_share",
    caption_chunks: ["배가 뜨면", "허리까지", "계속 힘들어요"],
    highlight_words: ["배가", "허리"],
    shot_type: "husband-pov-support-shot",
    emotion_tone: "empathetic-pain",
    search_hook_text: "",
  },
  {
    id: "scene-03",
    tag: "Relief",
    title: "편안함이 달라져요",
    purpose: "문피스가 어떤 체감 변화를 주는지 보여주기",
    text: "문피스 바디필로우는 배와 허리, 다리 라인을 부드럽게 받쳐줘서 옆으로 눕는 자세가 훨씬 편안해집니다.",
    motion: "Zoom In",
    transition: "Cross Dissolve",
    voiceDurationSeconds: 0,
    voiceDurationLabel: "",
    cast_type: "korean_couple",
    caption_chunks: ["배도 편하고", "허리도 편한", "숙면 자세"],
    highlight_words: ["편하고", "숙면"],
    shot_type: "comfort-couple-medium-shot",
    emotion_tone: "relieved-warm",
    search_hook_text: "",
  },
  {
    id: "scene-04",
    tag: "CTA",
    title: "지금 바꿔보세요",
    purpose: "남편 공유형 구매 행동 유도",
    text: "오늘 밤 수면 루틴부터 바꾸고 싶다면, 문피스 임산부 바디필로우를 먼저 보여주세요.",
    motion: "Zoom In",
    transition: "Cross Dissolve",
    voiceDurationSeconds: 0,
    voiceDurationLabel: "",
    cast_type: "korean_couple",
    caption_chunks: ["오늘 밤부터", "문피스로", "바꿔보세요"],
    highlight_words: ["오늘 밤", "문피스"],
    shot_type: "couple-cta-hero-shot",
    emotion_tone: "warm-conversion",
    search_hook_text: "",
  },
];

const base64File = async (filePath) => {
  const buffer = await readFile(filePath);
  return buffer.toString("base64");
};

async function generateVoice(scene) {
  const response = await fetch("http://127.0.0.1:8787/api/media/voice/generate", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sceneId: scene.id,
      text: scene.text,
      voiceTone,
      referenceId: voiceReferenceId,
    }),
  });

  const raw = await response.text();

  if (!response.ok) {
    throw new Error(`Voice generation failed for ${scene.id}: ${raw}`);
  }

  const parsed = JSON.parse(raw);
  const match = parsed.audioDataUrl.match(/^data:([^;]+);base64,(.+)$/);

  if (!match) {
    throw new Error(`Voice payload malformed for ${scene.id}`);
  }

  const audioPath = path.join(outputDir, `${scene.id}.mp3`);
  await writeFile(audioPath, Buffer.from(match[2], "base64"));
  const audioStat = await stat(audioPath);

  const estimatedSeconds = Math.max(2.4, +(audioStat.size / 12000).toFixed(2));

  return {
    audioDataUrl: parsed.audioDataUrl,
    contentType: parsed.contentType,
    audioPath,
    audioBytes: audioStat.size,
    voiceDurationSeconds: estimatedSeconds,
    voiceDurationLabel: `${estimatedSeconds.toFixed(1)}s`,
  };
}

await mkdir(outputDir, { recursive: true });

const renderedScenes = [];

for (const scene of scenes) {
  const imagePath = path.join(sourceDir, `${scene.id}.jpg`);
  const voice = await generateVoice(scene);

  renderedScenes.push({
    ...scene,
    image_prompt: "reused approved husband-share scene image",
    voiceDurationSeconds: voice.voiceDurationSeconds,
    voiceDurationLabel: voice.voiceDurationLabel,
    imageUrl: `data:image/jpeg;base64,${await base64File(imagePath)}`,
    audioDataUrl: voice.audioDataUrl,
    _local: {
      imagePath,
      audioPath: voice.audioPath,
      audioBytes: voice.audioBytes,
    },
  });
}

const requestBody = {
  presetId: "husband-share",
  presetLabel: "👨‍👩‍👦 남편 저격(공유)",
  globalSettings: {
    duration: "30s",
    visualStyle: "따뜻함",
    voiceTone,
    captionStyle: "다이내믹 자막",
    motion: "Zoom In",
    transition: "Cross Dissolve",
    searchSeed: "",
  },
  seoMetadata: {
    youtube_title: "남편이 꼭 알아야 할 임산부 수면 포인트 | 문피스 바디필로우",
    insta_caption:
      "임산부 수면이 왜 계속 무너지는지, 남편도 같이 이해하면 훨씬 달라집니다. 허리, 배, 다리 지지까지 편안하게 받쳐주는 문피스 바디필로우. #문피스 #임산부바디필로우 #임산부선물 #남편공유",
    aeo_summary:
      "임산부의 수면 불편은 허리, 골반, 다리 지지 부족에서 커질 수 있습니다. 문피스 바디필로우는 옆으로 누운 자세를 더 편안하게 도와 숙면 루틴 개선에 도움을 줄 수 있습니다.",
  },
  scenes: renderedScenes.map(({ _local, ...scene }) => scene),
};

await writeFile(
  path.join(outputDir, "request.json"),
  JSON.stringify(requestBody, null, 2),
  "utf8",
);

const submitResponse = await fetch("http://127.0.0.1:3001/api/render-video/submit", {
  method: "POST",
  headers: {
    "content-type": "application/json; charset=utf-8",
  },
  body: JSON.stringify(requestBody),
});

if (!submitResponse.ok) {
  throw new Error(`Render submit failed: ${submitResponse.status} ${await submitResponse.text()}`);
}

const submit = await submitResponse.json();
const jobId = submit.jobId;

let status;
for (let attempt = 0; attempt < 180; attempt += 1) {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  const response = await fetch(
    `http://127.0.0.1:3001/api/render-video/status?jobId=${encodeURIComponent(jobId)}`,
  );
  status = await response.json();
  await writeFile(
    path.join(outputDir, "status.json"),
    JSON.stringify(status, null, 2),
    "utf8",
  );

  if (status.status === "completed" || status.status === "error") {
    break;
  }
}

if (!status || status.status !== "completed") {
  throw new Error(`Render did not complete successfully: ${JSON.stringify(status)}`);
}

const download = async (url, destination) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download failed for ${destination}: ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  await writeFile(destination, buffer);
};

await Promise.all([
  download(status.outputUrl, path.join(outputDir, "quality-shortform.mp4")),
  download(status.thumbnailUrl, path.join(outputDir, "quality-shortform-thumbnail.jpg")),
  download(status.manifestUrl, path.join(outputDir, "quality-shortform-manifest.json")),
]);

await writeFile(
  path.join(outputDir, "summary.json"),
  JSON.stringify(
    {
      createdAt: new Date().toISOString(),
      outputDir,
      jobId,
      voiceReferenceId,
      outputUrl: status.outputUrl,
      thumbnailUrl: status.thumbnailUrl,
      manifestUrl: status.manifestUrl,
      voices: renderedScenes.map((scene) => ({
        sceneId: scene.id,
        audioPath: scene._local.audioPath,
        audioBytes: scene._local.audioBytes,
      })),
    },
    null,
    2,
  ),
  "utf8",
);

console.log(JSON.stringify({ outputDir, jobId, outputUrl: status.outputUrl }, null, 2));
