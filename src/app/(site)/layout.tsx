import type { Metadata } from "next";
import SiteHeader, { type NavItem } from "@/components/SiteHeader";
import { getNavGalleries, getSettings } from "@/lib/content";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: s.site_title, template: `%s — ${s.site_title}` },
    description: s.seo_description,
    openGraph: {
      siteName: s.site_title,
      title: s.site_title,
      description: s.seo_description,
      type: "website",
      images: s.og_image_url ? [{ url: s.og_image_url }] : undefined,
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, galleries] = await Promise.all([getSettings(), getNavGalleries()]);
  const items: NavItem[] = [
    ...galleries.map((g) => ({ href: `/gallery/${g.slug}`, label: g.title })),
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ];
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <SiteHeader title={settings.site_title} items={items} instagram={settings.instagram_url} />
      <main id="main" className="site-main">{children}</main>
      {settings.footer_text && <footer className="site-footer">{settings.footer_text}</footer>}
    </>
  );
}
