import type { Metadata } from "next";
import Image from "next/image";
import { getSettings } from "@/lib/content";
import { parseBlocks } from "@/lib/richtext";

export const metadata: Metadata = { title: "About" };

export default async function AboutPage() {
  const s = await getSettings();
  const blocks = parseBlocks(s.about_body);
  return (
    <>
      <div className="about">
        {s.about_image_url && (
          <div className="about-photo">
            <Image
              src={s.about_image_url}
              alt={s.about_title}
              width={Number(s.about_image_width) || 1200}
              height={Number(s.about_image_height) || 1400}
              sizes="(max-width: 800px) 100vw, 40vw"
              priority
            />
          </div>
        )}
        <div className="about-text">
          <h1>{s.about_title}</h1>
          {blocks.map((b, i) =>
            b.type === "h" ? <h2 key={i}>{b.text}</h2> : <p key={i}>{b.text}</p>,
          )}
        </div>
      </div>
      {s.publications_image_url && (
        <section className="publications">
          {s.publications_title && <h2>{s.publications_title}</h2>}
          <Image
            src={s.publications_image_url}
            alt={s.publications_title || "Publications"}
            width={Number(s.publications_image_width) || 1600}
            height={Number(s.publications_image_height) || 190}
            sizes="(max-width: 900px) 100vw, 900px"
          />
        </section>
      )}
    </>
  );
}
