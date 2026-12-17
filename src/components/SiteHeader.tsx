"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { InstagramIcon } from "./Icons";

export interface NavItem {
  href: string;
  label: string;
}

export default function SiteHeader({
  title,
  items,
  instagram,
}: {
  title: string;
  items: NavItem[];
  instagram: string;
}) {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <Link href="/" className="site-title">
        {title}
      </Link>
      <nav className="site-nav" aria-label="Main">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={pathname === item.href ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      {instagram && (
        <div className="site-social">
          <a href={instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
            <InstagramIcon />
          </a>
        </div>
      )}
    </header>
  );
}
