"use client";

import { useRef, useState, useTransition } from "react";
import {
  addPhotos,
  deletePhoto,
  reorderPhotos,
  updatePhoto,
  type PhotoRow,
} from "@/app/admin/actions";
import { uploadImage } from "@/lib/upload-client";
import { notifySaved } from "@/lib/admin-events";

interface UploadItem {
  key: string;
  name: string;
  pct: number;
  state: "queued" | "uploading" | "done" | "error";
  error?: string;
}

function Card({
  photo,
  index,
  total,
  onChange,
  onDelete,
  onMove,
  dragProps,
  isDragOver,
}: {
  photo: PhotoRow;
  index: number;
  total: number;
  onChange: (p: PhotoRow) => void;
  onDelete: (id: number) => void;
  onMove: (from: number, to: number) => void;
  dragProps: {
    onDragStart: (e: React.DragEvent) => void;
    onDragOver: (e: React.DragEvent) => void;
    onDrop: (e: React.DragEvent) => void;
    onDragEnd: () => void;
  };
  isDragOver: boolean;
}) {
  const [alt, setAlt] = useState(photo.alt);
  const [caption, setCaption] = useState(photo.caption);
  const [published, setPublished] = useState(photo.published);
  const [state, setState] = useState<"" | "saving" | "saved" | "error">("");
  const saved = useRef({ alt: photo.alt, caption: photo.caption, published: photo.published });
  const cardRef = useRef<HTMLDivElement>(null);

  async function save(next: { alt: string; caption: string; published: boolean }) {
    const s = saved.current;
    if (next.alt === s.alt && next.caption === s.caption && next.published === s.published) return;
    setState("saving");
    try {
      await updatePhoto(photo.id, next);
      saved.current = next;
      onChange({ ...photo, ...next });
      setState("saved");
      notifySaved();
    } catch {
      setPublished(saved.current.published);
      setState("error");
    }
  }

  return (
    <div
      ref={cardRef}
      className={`photo-card${published ? "" : " hidden-photo"}${isDragOver ? " drag-over" : ""}`}
      onDragOver={dragProps.onDragOver}
      onDrop={dragProps.onDrop}
    >
      <div className="photo-thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt={photo.alt} loading="lazy" />
        {!published && <span className="badge">Hidden</span>}
      </div>
      <div className="photo-fields">
        <input
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          onBlur={() => save({ alt, caption, published })}
          placeholder="Description for screen readers (alt text)"
          maxLength={300}
          aria-label="Alt text"
        />
        <input
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          onBlur={() => save({ alt, caption, published })}
          placeholder="Caption (shown when the photo is opened)"
          maxLength={500}
          aria-label="Caption"
        />
      </div>
      <div className="photo-actions">
        <span
          className="drag-handle"
          draggable
          title="Drag to reorder"
          onDragStart={(e) => {
            if (cardRef.current) e.dataTransfer.setDragImage(cardRef.current, 20, 20);
            dragProps.onDragStart(e);
          }}
          onDragEnd={dragProps.onDragEnd}
          aria-hidden="true"
        >
          ⠿
        </span>
        <button type="button" className="icon-btn" disabled={index === 0} onClick={() => onMove(index, 0)} title="Move to top">⤒</button>
        <button type="button" className="icon-btn" disabled={index === 0} onClick={() => onMove(index, index - 1)} title="Move up">↑</button>
        <button type="button" className="icon-btn" disabled={index === total - 1} onClick={() => onMove(index, index + 1)} title="Move down">↓</button>
        <label className="check">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => { setPublished(e.target.checked); void save({ alt, caption, published: e.target.checked }); }}
          />
          Visible
        </label>
        <button
          type="button"
          className="icon-btn danger"
          onClick={() => { if (confirm("Delete this photo permanently?")) onDelete(photo.id); }}
          title="Delete photo"
        >
          🗑
        </button>
        <span className={`save-state ${state}`}>
          {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state === "error" ? "Couldn't save" : ""}
        </span>
      </div>
    </div>
  );
}

export default function PhotoManager({
  galleryId,
  initial,
  storageReady,
}: {
  galleryId: number;
  initial: PhotoRow[];
  storageReady: boolean;
}) {
  const [photos, setPhotos] = useState<PhotoRow[]>(initial);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [error, setError] = useState("");
  const [dragId, setDragId] = useState<number | null>(null);
  const [overId, setOverId] = useState<number | null>(null);
  const [, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = uploads.some((u) => u.state === "queued" || u.state === "uploading");

  function commit(next: PhotoRow[]) {
    setPhotos(next);
    startTransition(async () => {
      try {
        await reorderPhotos(galleryId, next.map((p) => p.id));
        notifySaved();
      } catch {
        setError("Couldn't save the new order. Refresh and try again.");
      }
    });
  }

  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= photos.length) return;
    const next = [...photos];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    commit(next);
  }

  function remove(id: number) {
    setPhotos((p) => p.filter((x) => x.id !== id));
    startTransition(async () => {
      try {
        await deletePhoto(id);
        notifySaved();
      } catch {
        setError("Couldn't delete that photo. Refresh and try again.");
      }
    });
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError("");
    const list = Array.from(files);
    const items: UploadItem[] = list.map((f, i) => ({
      key: `${Date.now()}-${i}`,
      name: f.name,
      pct: 0,
      state: "queued",
    }));
    setUploads(items);
    const patch = (key: string, p: Partial<UploadItem>) =>
      setUploads((cur) => cur.map((u) => (u.key === key ? { ...u, ...p } : u)));

    // New photos are inserted at the top, so upload in reverse to keep the
    // order the files were selected in.
    for (let i = list.length - 1; i >= 0; i--) {
      const item = items[i];
      patch(item.key, { state: "uploading" });
      try {
        const res = await uploadImage(list[i], {
          onProgress: (pct) => patch(item.key, { pct }),
        });
        const [row] = await addPhotos(galleryId, [res]);
        setPhotos((cur) => [row, ...cur]);
        notifySaved();
        patch(item.key, { state: "done", pct: 100 });
      } catch (err) {
        patch(item.key, { state: "error", error: (err as Error).message });
      }
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  return (
    <div>
      <div
        className="dropzone"
        onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }}
        onDrop={(e) => {
          if (e.dataTransfer.files.length) { e.preventDefault(); void onFiles(e.dataTransfer.files); }
        }}
      >
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          onChange={(e) => void onFiles(e.target.files)}
        />
        <button
          type="button"
          className="btn"
          disabled={busy || !storageReady}
          onClick={() => fileInput.current?.click()}
        >
          {busy ? "Uploading…" : "Upload photos"}
        </button>
        <span className="hint">
          {storageReady
            ? "…or drop image files here. JPG, PNG or WebP. New photos appear at the top."
            : "Photo storage isn't connected yet — see the Dashboard checklist."}
        </span>
      </div>

      {uploads.length > 0 && (
        <ul className="uploads">
          {uploads.map((u) => (
            <li key={u.key} className={u.state}>
              <span className="u-name">{u.name}</span>
              <span className="u-state">
                {u.state === "uploading" ? `${Math.round(u.pct)}%` : u.state === "done" ? "✓ Added" : u.state === "error" ? u.error : "Waiting…"}
              </span>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="error-text">{error}</p>}

      <p className="hint count">{photos.length} photo{photos.length === 1 ? "" : "s"} · drag the ⠿ handle (or use the arrows) to reorder</p>

      <div className="photo-list">
        {photos.map((p, i) => (
          <Card
            key={p.id}
            photo={p}
            index={i}
            total={photos.length}
            onChange={(np) => setPhotos((cur) => cur.map((x) => (x.id === np.id ? np : x)))}
            onDelete={remove}
            onMove={move}
            isDragOver={overId === p.id && dragId !== p.id}
            dragProps={{
              onDragStart: (e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(p.id)); setDragId(p.id); },
              onDragOver: (e) => { if (dragId !== null) { e.preventDefault(); setOverId(p.id); } },
              onDrop: (e) => {
                if (dragId === null) return;
                e.preventDefault();
                const from = photos.findIndex((x) => x.id === dragId);
                move(from, i);
                setDragId(null);
                setOverId(null);
              },
              onDragEnd: () => { setDragId(null); setOverId(null); },
            }}
          />
        ))}
      </div>
    </div>
  );
}
