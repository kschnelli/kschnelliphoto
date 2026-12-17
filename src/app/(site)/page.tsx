import PhotoGrid from "@/components/PhotoGrid";
import { getHomeGallery, getPhotos, getSettings } from "@/lib/content";

export default async function HomePage() {
  const [settings, gallery] = await Promise.all([getSettings(), getHomeGallery()]);
  const photos = gallery ? await getPhotos(gallery.id) : [];
  return (
    <PhotoGrid
      photos={photos}
      layout={settings.grid_layout === "masonry" ? "masonry" : "square"}
      fallbackAlt={`Photograph by ${settings.site_title}`}
    />
  );
}
