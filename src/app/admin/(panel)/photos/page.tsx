import { dbConfigured } from "@/lib/db";
import { getGalleries, getPhotos } from "@/lib/content";
import PhotoManager from "@/components/admin/PhotoManager";
import Flash from "../Flash";
import Link from "next/link";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { createGallery, deleteGallery, updateGallery } from "../../actions";

export const dynamic = "force-dynamic";

export default async function PhotosPage({
  searchParams,
}: {
  searchParams: Promise<{ g?: string; saved?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const galleries = await getGalleries({ includeUnpublished: true });
  const current = galleries.find((g) => String(g.id) === sp.g) ?? galleries.find((g) => g.is_home) ?? galleries[0];
  const photos = current ? await getPhotos(current.id, { includeUnpublished: true }) : [];
  const storageReady = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

  return (
    <>
      <h1>Photos &amp; galleries</h1>
      <Flash saved={sp.saved} error={sp.error} />

      <div className="tabs">
        {galleries.map((g) => (
          <Link key={g.id} href={`/admin/photos?g=${g.id}`} className={g.id === current?.id ? "active" : ""}>
            {g.title}
            {g.is_home && <span className="tag">Home</span>}
            {!g.published && <span className="tag">Hidden</span>}
          </Link>
        ))}
        <details className="new-gallery">
          <summary>+ New gallery</summary>
          <form action={createGallery} className="inline-form">
            <input name="title" placeholder="Gallery name, e.g. Portraits" required maxLength={100} />
            <button className="btn-small">Create</button>
          </form>
        </details>
      </div>

      {current && (
        <>
          <details className="panel">
            <summary>Gallery settings</summary>
            <form action={updateGallery} className="stack">
              <input type="hidden" name="id" value={current.id} />
              <label className="field">
                <span className="field-label">Name</span>
                <input name="title" defaultValue={current.title} required maxLength={100} />
              </label>
              <label className="field">
                <span className="field-label">Web address</span>
                <input name="slug" defaultValue={current.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" />
                <span className="hint">/gallery/{current.slug}</span>
              </label>
              <label className="field">
                <span className="field-label">Introduction (optional)</span>
                <textarea name="description" defaultValue={current.description} rows={3} maxLength={1000} />
              </label>
              <label className="check"><input type="checkbox" name="is_home" defaultChecked={current.is_home} /> Show this gallery on the home page</label>
              <label className="check"><input type="checkbox" name="show_in_nav" defaultChecked={current.show_in_nav} /> Show in the site menu</label>
              <label className="check"><input type="checkbox" name="published" defaultChecked={current.published} /> Published (visible to visitors)</label>
              <div className="row">
                <button className="btn">Save gallery</button>
              </div>
            </form>
            <form
              action={deleteGallery}
              className="danger-zone"
            >
              <input type="hidden" name="id" value={current.id} />
              <p className="hint">Deleting a gallery permanently removes all of its photos.</p>
              <ConfirmButton label="Delete this gallery" message={`Delete “${current.title}” and all its photos? This can't be undone.`} />
            </form>
          </details>

          <PhotoManager
            key={current.id}
            galleryId={current.id}
            storageReady={storageReady && dbConfigured}
            initial={photos.map((p) => ({
              id: p.id, url: p.url, width: p.width, height: p.height,
              alt: p.alt, caption: p.caption, published: p.published,
            }))}
          />
        </>
      )}
    </>
  );
}

