"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { del } from "@vercel/blob";
import { checkCredentials, createSession, destroySession, requireAdmin } from "@/lib/auth";
import { dbConfigured, sql } from "@/lib/db";
import { SLUG_RE, slugify } from "@/lib/slug";

const bust = () => revalidatePath("/", "layout");
const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const flag = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "1";

function db() {
  if (!dbConfigured) throw new Error("The database isn't connected yet.");
  return sql();
}

const isBlobUrl = (u: string) => {
  try {
    return new URL(u).hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
};

async function deleteBlobs(urls: string[]) {
  const blobs = urls.filter(isBlobUrl);
  if (blobs.length && process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      await del(blobs);
    } catch (err) {
      console.error("[admin] blob delete failed", err);
    }
  }
}

// ---------------------------------------------------------------- auth -----

export async function login(formData: FormData) {
  await new Promise((r) => setTimeout(r, 600)); // slow down guessing
  if (checkCredentials(text(formData, "email"), String(formData.get("password") ?? ""))) {
    await createSession();
    redirect("/admin");
  }
  redirect("/admin/login?error=1");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

// ------------------------------------------------------------ settings -----

type Rule = "text" | "long" | "url" | "image" | "email" | "int" | "layout";
const GROUPS: Record<string, Record<string, Rule>> = {
  site: {
    site_title: "text",
    seo_description: "text",
    instagram_url: "url",
    contact_email: "email",
    contact_phone: "text",
    contact_location: "text",
    footer_text: "text",
    og_image_url: "image",
    grid_layout: "layout",
  },
  about: {
    about_title: "text",
    about_body: "long",
    about_image_url: "image",
    about_image_width: "int",
    about_image_height: "int",
    publications_title: "text",
    publications_image_url: "image",
    publications_image_width: "int",
    publications_image_height: "int",
  },
  contact: {
    contact_title: "text",
    contact_intro: "long",
    contact_success: "long",
  },
};

function validate(rule: Rule, raw: string, key: string): string {
  const v = rule === "long" ? raw.replace(/\r\n/g, "\n").trim() : raw.trim();
  const max = rule === "long" ? 20000 : 600;
  if (v.length > max) throw new Error(`“${key}” is too long.`);
  if (v === "") return v;
  switch (rule) {
    case "url":
      if (!/^https?:\/\//i.test(v)) throw new Error("Links must start with https://");
      return v;
    case "email":
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) throw new Error("That email address doesn't look right.");
      return v;
    case "image":
      if (!(v.startsWith("/seed/") || (v.startsWith("https://") && isBlobUrl(v)))) {
        throw new Error("Images must be uploaded through the admin.");
      }
      return v;
    case "int":
      return /^\d{1,5}$/.test(v) ? v : "0";
    case "layout":
      return v === "masonry" ? "masonry" : "square";
    default:
      return v;
  }
}

export async function saveSettings(formData: FormData) {
  await requireAdmin();
  const group = text(formData, "_group");
  const rules = GROUPS[group];
  if (!rules) throw new Error("Unknown settings group.");
  const back = text(formData, "_back") || "/admin/settings";
  const entries: [string, string][] = [];
  try {
    for (const [key, rule] of Object.entries(rules)) {
      if (!formData.has(key)) continue;
      entries.push([key, validate(rule, String(formData.get(key) ?? ""), key)]);
    }
  } catch (err) {
    redirect(`${back}?error=${encodeURIComponent((err as Error).message)}`);
  }
  const d = db();
  for (const [key, value] of entries) {
    await d`insert into settings (key, value) values (${key}, ${value})
            on conflict (key) do update set value = excluded.value`;
  }
  bust();
  redirect(`${back}?saved=1`);
}

// ----------------------------------------------------------- galleries -----

async function uniqueSlug(base: string, exceptId?: number): Promise<string> {
  const d = db();
  const root = slugify(base) || "gallery";
  let slug = root;
  for (let i = 2; ; i++) {
    const rows = await d<{ id: number }[]>`select id from galleries where slug = ${slug}`;
    if (rows.length === 0 || rows[0].id === exceptId) return slug;
    slug = `${root}-${i}`;
  }
}

export async function createGallery(formData: FormData) {
  await requireAdmin();
  const title = text(formData, "title");
  if (!title) redirect("/admin/photos?error=" + encodeURIComponent("Give the gallery a name."));
  const d = db();
  const slug = await uniqueSlug(title);
  const [row] = await d<{ id: number }[]>`
    insert into galleries (slug, title, sort, show_in_nav)
    values (${slug}, ${title.slice(0, 100)},
            (select coalesce(max(sort), 0) + 1 from galleries), true)
    returning id`;
  bust();
  redirect(`/admin/photos?g=${row.id}&saved=1`);
}

export async function updateGallery(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const title = text(formData, "title");
  const description = text(formData, "description").slice(0, 1000);
  let slug = slugify(text(formData, "slug"));
  const isHome = flag(formData, "is_home");
  const showInNav = flag(formData, "show_in_nav");
  const published = flag(formData, "published");
  const back = `/admin/photos?g=${id}`;
  if (!title) redirect(`${back}&error=${encodeURIComponent("The gallery needs a name.")}`);
  if (!slug || !SLUG_RE.test(slug)) slug = slugify(title);
  const d = db();
  slug = await uniqueSlug(slug, id);
  await d.begin(async (tx) => {
    if (isHome) await tx`update galleries set is_home = false where id <> ${id}`;
    await tx`update galleries set title = ${title.slice(0, 100)}, slug = ${slug},
             description = ${description}, is_home = ${isHome},
             show_in_nav = ${showInNav}, published = ${published || isHome}
             where id = ${id}`;
  });
  bust();
  redirect(`${back}&saved=1`);
}

export async function deleteGallery(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const d = db();
  const [{ count }] = await d<{ count: number }[]>`select count(*)::int as count from galleries`;
  if (count <= 1) {
    redirect(`/admin/photos?g=${id}&error=${encodeURIComponent("You can't delete the only gallery.")}`);
  }
  const photos = await d<{ url: string }[]>`select url from photos where gallery_id = ${id}`;
  const [g] = await d<{ is_home: boolean }[]>`select is_home from galleries where id = ${id}`;
  await d`delete from galleries where id = ${id}`;
  if (g?.is_home) {
    await d`update galleries set is_home = true
            where id = (select id from galleries order by sort, id limit 1)`;
  }
  await deleteBlobs(photos.map((p) => p.url));
  bust();
  redirect("/admin/photos?saved=1");
}

// -------------------------------------------------------------- photos -----

export interface PhotoRow {
  id: number;
  url: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  published: boolean;
}

export async function addPhotos(
  galleryId: number,
  items: { url: string; width: number; height: number }[],
): Promise<PhotoRow[]> {
  await requireAdmin();
  const d = db();
  const added: PhotoRow[] = [];
  for (const it of items) {
    if (!isBlobUrl(it.url)) throw new Error("Unexpected image location.");
    // New photos go to the top of the gallery.
    const [row] = await d<PhotoRow[]>`
      insert into photos (gallery_id, url, width, height, sort)
      values (${galleryId}, ${it.url}, ${Math.max(0, Math.round(it.width))},
              ${Math.max(0, Math.round(it.height))},
              (select coalesce(min(sort), 0) - 1 from photos where gallery_id = ${galleryId}))
      returning id, url, width, height, alt, caption, published`;
    added.push(row);
  }
  bust();
  return added;
}

export async function updatePhoto(
  id: number,
  fields: { alt: string; caption: string; published: boolean },
): Promise<void> {
  await requireAdmin();
  await db()`update photos set alt = ${fields.alt.trim().slice(0, 300)},
             caption = ${fields.caption.trim().slice(0, 500)},
             published = ${fields.published} where id = ${id}`;
  bust();
}

export async function deletePhoto(id: number): Promise<void> {
  await requireAdmin();
  const d = db();
  const rows = await d<{ url: string }[]>`delete from photos where id = ${id} returning url`;
  await deleteBlobs(rows.map((r) => r.url));
  bust();
}

export async function reorderPhotos(galleryId: number, orderedIds: number[]): Promise<void> {
  await requireAdmin();
  const ids = orderedIds.filter((n) => Number.isInteger(n));
  await db()`
    update photos set sort = v.ord
    from (select * from unnest(${ids}::int[]) with ordinality as t(id, ord)) v
    where photos.id = v.id and photos.gallery_id = ${galleryId}`;
  bust();
}

// ------------------------------------------------------------ messages -----

export async function markMessageRead(id: number): Promise<void> {
  await requireAdmin();
  await db()`update messages set read_at = now() where id = ${id} and read_at is null`;
  revalidatePath("/admin", "layout");
}

export async function messageAction(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const op = text(formData, "op");
  const d = db();
  switch (op) {
    case "replied":
      await d`update messages set replied_at = now(), read_at = coalesce(read_at, now()) where id = ${id}`;
      break;
    case "unread":
      await d`update messages set read_at = null where id = ${id}`;
      break;
    case "archive":
      await d`update messages set archived = true, read_at = coalesce(read_at, now()) where id = ${id}`;
      break;
    case "unarchive":
      await d`update messages set archived = false where id = ${id}`;
      break;
    case "delete":
      await d`delete from messages where id = ${id}`;
      redirect("/admin/messages");
  }
  revalidatePath("/admin", "layout");
  redirect(op === "archive" ? "/admin/messages" : `/admin/messages/${id}`);
}
