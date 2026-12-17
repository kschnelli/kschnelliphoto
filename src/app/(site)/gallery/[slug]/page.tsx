import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PhotoGrid from "@/components/PhotoGrid";
import { getGalleries, getGalleryBySlug, getPhotos, getSettings } from "@/lib/content";

export async function generateStaticParams() {
  const galleries = await getGalleries();
  return galleries.map((g) => ({ slug: g.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const g = await getGalleryBySlug(slug);
  return g ? { title: g.title, description: g.description || undefined } : {};
}

export default async function GalleryPage({ params }: Props) {
  const { slug } = await params;
  const [settings, gallery] = await Promise.all([getSettings(), getGalleryBySlug(slug)]);
  if (!gallery) notFound();
  const photos = await getPhotos(gallery.id);
  return (
    <>
      <h1 className="page-title">{gallery.title}</h1>
      {gallery.description && <p className="gallery-intro">{gallery.description}</p>}
      <PhotoGrid
        photos={photos}
        layout={settings.grid_layout === "masonry" ? "masonry" : "square"}
        fallbackAlt={`${gallery.title} — photograph by ${settings.site_title}`}
      />
    </>
  );
}
