import { createHash } from "crypto";
import { mkdir, writeFile, readFile } from "fs/promises";
import path from "path";
import { UPLOAD_DIR } from "@/lib/constants";

export function hashBuffer(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

function bucketDir(bucket: string): string {
  return path.join(/* turbopackIgnore: true */ process.cwd(), UPLOAD_DIR, bucket);
}

/**
 * `bucket` is a screeningJobId for JD-scoped uploads, or the literal
 * "talent-pool" for JD-independent uploads — either way it's just the
 * storage subfolder key.
 */
export async function saveResumeFile(
  bucket: string,
  resumeId: string,
  originalFilename: string,
  buffer: Buffer,
): Promise<string> {
  const dir = bucketDir(bucket);
  await mkdir(dir, { recursive: true });
  const ext = path.extname(originalFilename);
  const safeName = `${resumeId}${ext}`;
  const fullPath = path.join(dir, safeName);
  await writeFile(fullPath, buffer);
  return path.join(UPLOAD_DIR, bucket, safeName);
}

export async function readResumeFile(storedPath: string): Promise<Buffer> {
  const fullPath = path.isAbsolute(storedPath)
    ? storedPath
    : path.join(/* turbopackIgnore: true */ process.cwd(), storedPath);
  return readFile(fullPath);
}
