import "server-only";
import { cache } from "react";
import { dbConfigured, sql } from "./db";
import seed from "../../content/seed.json";

export type Settings = Record<string, string>;

export interface Gallery {
  id: number;
  slug: string;
  title: string;
  description: string;
  sort: number;
  is_home: boolean;
  show_in_nav: boolean;
  published: boolean;
}

export interface Photo {
  id: number;
  gallery_id: number;
  url: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  sort: number;
  published: boolean;
}

export const DEFAULT_SETTINGS: Settings = { ...seed.settings };

// ---- Seed fallback (used only when no database is configured) -------------

const seedGalleries: Gallery[] = seed.galleries.map((g, i) => ({
  id: i + 1,
  slug: g.slug,
  title: g.title,
  description: g.description,
  sort: i,
  is_home: g.is_home,
  show_in_nav: g.show_in_nav,
  published: true,
}));

const seedPhotos: Photo[] = (() => {
  let id = 1;
  const out: Photo[] = [];
  seed.galleries.forEach((g, gi) => {
    g.photos.forEach((p, pi) => {
      out.push({
        id: id++,
        gallery_id: gi + 1,
        url: p.url,
        width: p.width,
        height: p.height,
        alt: p.alt,
        caption: p.caption,
        sort: pi,
        published: true,
      });
    });
  });
  return out;
})();

// ---- Queries ---------------------------------------------------------------

export const getSettings = cache(async (): Promise<Settings> => {
  if (!dbConfigured) return { ...DEFAULT_SETTINGS };
  const rows = await sql()<{ key: string; value: string }[]>`
    select key, value from settings`;
  const merged = { ...DEFAULT_SETTINGS };
  for (const r of rows) merged[r.key] = r.value;
  return merged;
});

export async function getGalleries(
  opts: { includeUnpublished?: boolean } = {},
): Promise<Gallery[]> {
  if (!dbConfigured) return seedGalleries;
  const rows = await sql()<Gallery[]>`
    select id, slug, title, description, sort, is_home, show_in_nav, published
    from galleries
    ${opts.includeUnpublished ? sql()`` : sql()`where published`}
    order by sort, id`;
  return [...rows];
}

export async function getPhotos(
  galleryId: number,
  opts: { includeUnpublished?: boolean } = {},
): Promise<Photo[]> {
  if (!dbConfigured) {
    return seedPhotos.filter((p) => p.gallery_id === galleryId);
  }
  const rows = await sql()<Photo[]>`
    select id, gallery_id, url, width, height, alt, caption, sort, published
    from photos
    where gallery_id = ${galleryId}
    ${opts.includeUnpublished ? sql()`` : sql()`and published`}
    order by sort, id`;
  return [...rows];
}

/** Galleries to show in the site navigation. */
export const getNavGalleries = cache(async (): Promise<Gallery[]> => {
  const all = await getGalleries();
  return all.filter((g) => g.show_in_nav && !g.is_home);
});

/** The gallery shown on the home page (flagged home, else the first one). */
export const getHomeGallery = cache(async (): Promise<Gallery | null> => {
  const all = await getGalleries();
  return all.find((g) => g.is_home) ?? all[0] ?? null;
});

export const getGalleryBySlug = cache(
  async (slug: string): Promise<Gallery | null> => {
    const all = await getGalleries();
    return all.find((g) => g.slug === slug) ?? null;
  },
);
