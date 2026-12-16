import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import fs from "node:fs";
import path from "node:path";

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME &&
      process.env.R2_PUBLIC_URL
  );
}

let cachedS3: S3Client | null = null;

function getR2Client(): S3Client {
  if (!cachedS3) {
    cachedS3 = new S3Client({
      region: "auto",
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
    });
  }
  return cachedS3;
}

function guessContentType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".webp") return "image/webp";
  if (ext === ".png") return "image/png";
  if (ext === ".gif") return "image/gif";
  if (ext === ".svg") return "image/svg+xml";
  return "image/jpeg";
}

/**
 * Uploads an image buffer either to Cloudflare R2 (if configured)
 * or to local `public/uploads/<key>` (dev fallback).
 * Returns the public URL to store in the database.
 */
export async function uploadImageAsset(
  relativeKey: string,
  buffer: Buffer,
  contentType?: string
): Promise<string> {
  const cleanKey = relativeKey.replace(/^\/+/, "").replace(/\\/g, "/");
  const mime = contentType || guessContentType(cleanKey);

  if (isR2Configured()) {
    const client = getR2Client();
    await client.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME!,
        Key: cleanKey,
        Body: buffer,
        ContentType: mime,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );
    const base = process.env.R2_PUBLIC_URL!.replace(/\/+$/, "");
    return `${base}/${cleanKey}`;
  }

  // Local fallback
  const absPath = path.join(process.cwd(), "public", "uploads", cleanKey);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, buffer);
  return `/uploads/${cleanKey}`;
}
