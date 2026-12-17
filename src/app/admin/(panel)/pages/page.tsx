import { getSettings } from "@/lib/content";
import ImageField from "@/components/admin/ImageField";
import Flash from "../Flash";
import { saveSettings } from "../../actions";

export const dynamic = "force-dynamic";

export default async function PagesAdmin({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const s = await getSettings();
  const storageReady = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  return (
    <>
      <h1>About &amp; Contact pages</h1>
      <Flash saved={sp.saved} error={sp.error} />

      <form action={saveSettings} className="stack card">
        <h2>About page</h2>
        <input type="hidden" name="_group" value="about" />
        <input type="hidden" name="_back" value="/admin/pages" />
        <label className="field">
          <span className="field-label">Heading</span>
          <input name="about_title" defaultValue={s.about_title} maxLength={200} />
        </label>
        <label className="field">
          <span className="field-label">Bio</span>
          <textarea name="about_body" defaultValue={s.about_body} rows={16} />
          <span className="hint">Leave a blank line between paragraphs. Start a line with <code>## </code> to make a sub-heading.</span>
        </label>
        <ImageField label="Portrait photo" name="about_image_url" widthName="about_image_width" heightName="about_image_height"
          initialUrl={s.about_image_url} initialWidth={s.about_image_width} initialHeight={s.about_image_height} storageReady={storageReady} />
        <label className="field">
          <span className="field-label">Publications heading</span>
          <input name="publications_title" defaultValue={s.publications_title} maxLength={200} />
        </label>
        <ImageField label="Publications logos image" name="publications_image_url" widthName="publications_image_width" heightName="publications_image_height"
          initialUrl={s.publications_image_url} initialWidth={s.publications_image_width} initialHeight={s.publications_image_height} storageReady={storageReady} maxEdge={2400} />
        <div className="row"><button className="btn">Save About page</button></div>
      </form>

      <form action={saveSettings} className="stack card">
        <h2>Contact page</h2>
        <input type="hidden" name="_group" value="contact" />
        <input type="hidden" name="_back" value="/admin/pages" />
        <label className="field">
          <span className="field-label">Heading</span>
          <input name="contact_title" defaultValue={s.contact_title} maxLength={200} />
        </label>
        <label className="field">
          <span className="field-label">Introduction</span>
          <textarea name="contact_intro" defaultValue={s.contact_intro} rows={3} />
        </label>
        <label className="field">
          <span className="field-label">Message shown after someone sends the form</span>
          <textarea name="contact_success" defaultValue={s.contact_success} rows={2} />
        </label>
        <p className="hint">Your public email, phone and location are in <a href="/admin/settings">Site settings</a>.</p>
        <div className="row"><button className="btn">Save Contact page</button></div>
      </form>
    </>
  );
}
