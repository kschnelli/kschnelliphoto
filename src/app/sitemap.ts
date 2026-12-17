import type { MetadataRoute } from "next";
import { getNavGalleries } from "@/lib/content";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000");
  const galleries = await getNavGalleries();
  return [
    { url: `${base}/` },
    { url: `${base}/about` },
    { url: `${base}/contact` },
    ...galleries.map((g) => ({ url: `${base}/gallery/${g.slug}` })),
  ];
}
