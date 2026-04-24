import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is not configured.`);
  }

  return value;
}

function getBucketName() {
  return (
    process.env.R2_BUCKET_NAME ??
    process.env.NEXT_PUBLIC_R2_BUCKET_NAME ??
    "mov"
  );
}

let r2Client: S3Client | null = null;

export function getR2Client() {
  if (r2Client) {
    return r2Client;
  }

  r2Client = new S3Client({
    region: "auto",
    endpoint: getRequiredEnv("CLOUDFLARE_R2_ENDPOINT"),
    credentials: {
      accessKeyId: getRequiredEnv("CLOUDFLARE_ACCESS_KEY_ID"),
      secretAccessKey: getRequiredEnv("CLOUDFLARE_SECRET_ACCESS_KEY"),
    },
  });

  return r2Client;
}

export async function putR2Object(options: {
  key: string;
  body: Buffer | Uint8Array | string;
  contentType: string;
}) {
  const client = getR2Client();
  const bucket = getBucketName();

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: options.key,
      Body: options.body,
      ContentType: options.contentType,
    }),
  );

  return {
    bucket,
    key: options.key,
  };
}

export async function getSignedR2ObjectUrl(key: string, expiresIn = 60 * 60 * 24) {
  const client = getR2Client();
  const bucket = getBucketName();

  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
    { expiresIn },
  );
}
