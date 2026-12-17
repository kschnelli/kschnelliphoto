"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

export interface GridPhoto {
  id: number;
  url: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
}

export default function PhotoGrid({
  photos,
  layout,
  fallbackAlt,
}: {
  photos: GridPhoto[];
  layout: "square" | "masonry";
  fallbackAlt: string;
}) {
  const [open, setOpen] = useState<number | null>(null);

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback(
    (dir: 1 | -1) =>
      setOpen((i) => (i === null ? i : (i + dir + photos.length) % photos.length)),
    [photos.length],
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close, step]);

  if (photos.length === 0) {
    return <p className="empty">No photos in this gallery yet.</p>;
  }

  const current = open === null ? null : photos[open];

  return (
    <>
      <div className={layout === "masonry" ? "grid-masonry" : "grid-square"}>
        {photos.map((p, i) => (
          <button
            key={p.id}
            type="button"
            className="tile"
            onClick={() => setOpen(i)}
            aria-label={`View photo ${i + 1} of ${photos.length}`}
          >
            {layout === "masonry" ? (
              <Image
                src={p.url}
                alt={p.alt || fallbackAlt}
                width={p.width || 1600}
                height={p.height || 1067}
                sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 33vw"
                priority={i < 3}
              />
            ) : (
              <Image
                src={p.url}
                alt={p.alt || fallbackAlt}
                fill
                sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 33vw"
                style={{ objectFit: "cover" }}
                priority={i < 3}
              />
            )}
          </button>
        ))}
      </div>

      {current && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={close}>
          <span className="lb-count">
            {(open ?? 0) + 1} / {photos.length}
          </span>
          <button type="button" className="lb-close" onClick={close} aria-label="Close">
            ×
          </button>
          <button
            type="button"
            className="lb-prev"
            onClick={(e) => { e.stopPropagation(); step(-1); }}
            aria-label="Previous photo"
          >
            ‹
          </button>
          <div className="lightbox-stage">
            <Image
              key={current.id}
              src={current.url}
              alt={current.alt || fallbackAlt}
              fill
              sizes="100vw"
              quality={85}
              priority
            />
          </div>
          <button
            type="button"
            className="lb-next"
            onClick={(e) => { e.stopPropagation(); step(1); }}
            aria-label="Next photo"
          >
            ›
          </button>
          <div className="lightbox-caption">{current.caption}</div>
        </div>
      )}
    </>
  );
}
