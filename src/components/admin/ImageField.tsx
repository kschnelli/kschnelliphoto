"use client";

import { useRef, useState } from "react";
import { uploadImage } from "@/lib/upload-client";

export default function ImageField({
  label,
  name,
  widthName,
  heightName,
  initialUrl,
  initialWidth,
  initialHeight,
  storageReady,
  maxEdge = 2000,
}: {
  label: string;
  name: string;
  widthName?: string;
  heightName?: string;
  initialUrl: string;
  initialWidth?: string;
  initialHeight?: string;
  storageReady: boolean;
  maxEdge?: number;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [w, setW] = useState(initialWidth ?? "");
  const [h, setH] = useState(initialHeight ?? "");
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setBusy(0);
    try {
      const res = await uploadImage(file, { folder: "site", maxEdge, onProgress: setBusy });
      setUrl(res.url);
      setW(String(res.width));
      setH(String(res.height));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <input type="hidden" name={name} value={url} />
      {widthName && <input type="hidden" name={widthName} value={w} />}
      {heightName && <input type="hidden" name={heightName} value={h} />}
      <div className="image-field">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="image-field-preview" />
        ) : (
          <div className="image-field-preview empty">No image</div>
        )}
        <div className="image-field-actions">
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <button
            type="button"
            className="btn-small"
            disabled={busy !== null || !storageReady}
            onClick={() => input.current?.click()}
          >
            {busy !== null ? `Uploading… ${Math.round(busy)}%` : url ? "Replace image" : "Upload image"}
          </button>
          {url && busy === null && (
            <button
              type="button"
              className="btn-small ghost"
              onClick={() => { setUrl(""); setW(""); setH(""); }}
            >
              Remove
            </button>
          )}
          {!storageReady && <p className="hint">Connect Vercel Blob storage to upload images.</p>}
          {error && <p className="error-text">{error}</p>}
        </div>
      </div>
    </div>
  );
}
