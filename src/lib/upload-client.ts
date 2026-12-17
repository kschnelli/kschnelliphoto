"use client";

import { upload } from "@vercel/blob/client";

export interface UploadedImage {
  url: string;
  width: number;
  height: number;
}

const ACCEPTED = /^image\/(jpeg|png|webp)$/;

/** Downscale very large photos in the browser so uploads are fast. */
async function prepare(file: File, maxEdge: number) {
  if (!ACCEPTED.test(file.type)) {
    throw new Error(
      `“${file.name}” isn't a JPG, PNG or WebP image. (iPhone HEIC photos need to be exported as JPG first.)`,
    );
  }
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= 10 * 1024 * 1024) {
    const out = { blob: file as Blob, width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return out;
  }
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser couldn't process this image.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.9));
  if (!blob) throw new Error("Your browser couldn't process this image.");
  return { blob, width, height };
}

export async function uploadImage(
  file: File,
  opts: { folder?: string; maxEdge?: number; onProgress?: (pct: number) => void } = {},
): Promise<UploadedImage> {
  const { blob, width, height } = await prepare(file, opts.maxEdge ?? 2600);
  const base =
    file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "photo";
  const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
  const result = await upload(`${opts.folder ?? "photos"}/${base}.${ext}`, blob, {
    access: "public",
    handleUploadUrl: "/api/admin/upload",
    contentType: blob.type,
    multipart: blob.size > 8 * 1024 * 1024,
    onUploadProgress: (e) => opts.onProgress?.(e.percentage),
  });
  return { url: result.url, width, height };
}
