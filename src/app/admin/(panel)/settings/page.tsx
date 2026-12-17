import { getSettings } from "@/lib/content";
import ImageField from "@/components/admin/ImageField";
import Flash from "../Flash";
import { saveSettings } from "../../actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const s = await getSettings();
  const storageReady = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  return (
    <>
      <h1>Site settings</h1>
      <Flash saved={sp.saved} error={sp.error} />
      <form action={saveSettings} className="stack card">
        <input type="hidden" name="_group" value="site" />
        <input type="hidden" name="_back" value="/admin/settings" />
        <label className="field">
          <span className="field-label">Site name</span>
          <input name="site_title" defaultValue={s.site_title} required maxLength={120} />
          <span className="hint">Shown in the header and browser tab.</span>
        </label>
        <label className="field">
          <span className="field-label">Search / social description</span>
          <textarea name="seo_description" defaultValue={s.seo_description} rows={2} maxLength={300} />
          <span className="hint">One or two sentences. Appears in Google results and link previews.</span>
        </label>
        <ImageField label="Link preview image" name="og_image_url" initialUrl={s.og_image_url} storageReady={storageReady} maxEdge={1600} />
        <label className="field">
          <span className="field-label">Photo grid style</span>
          <select name="grid_layout" defaultValue={s.grid_layout === "masonry" ? "masonry" : "square"}>
            <option value="square">Uniform squares</option>
            <option value="masonry">Original proportions (staggered)</option>
          </select>
        </label>
        <label className="field">
          <span className="field-label">Instagram link</span>
          <input name="instagram_url" type="url" defaultValue={s.instagram_url} placeholder="https://www.instagram.com/yourname/" />
          <span className="hint">Leave empty to hide the icon.</span>
        </label>
        <fieldset className="stack">
          <legend>Shown on the Contact page (all optional)</legend>
          <label className="field">
            <span className="field-label">Public email</span>
            <input name="contact_email" type="email" defaultValue={s.contact_email} />
          </label>
          <label className="field">
            <span className="field-label">Phone</span>
            <input name="contact_phone" defaultValue={s.contact_phone} />
          </label>
          <label className="field">
            <span className="field-label">Location</span>
            <input name="contact_location" defaultValue={s.contact_location} />
          </label>
        </fieldset>
        <label className="field">
          <span className="field-label">Footer text</span>
          <input name="footer_text" defaultValue={s.footer_text} placeholder="© 2026 Kolby Schnelli" />
        </label>
        <div className="row"><button className="btn">Save settings</button></div>
      </form>
    </>
  );
}
