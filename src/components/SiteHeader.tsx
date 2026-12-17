"use client";

import { useEffect, useRef, useState } from "react";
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
  galleries = [],
  instagram,
}: {
  title: string;
  items: NavItem[];
  galleries?: NavItem[];
  instagram: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const inGallery = galleries.some((g) => g.href === pathname);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="site-header">
      <Link href="/" className="site-title">
        {title}
      </Link>
      <nav className="site-nav" aria-label="Main">
        {galleries.length > 0 && (
          <div className="nav-menu" ref={menuRef}>
            <button
              type="button"
              className="nav-menu-btn"
              aria-expanded={open}
              aria-haspopup="true"
              aria-current={inGallery ? "page" : undefined}
              onClick={() => setOpen((o) => !o)}
            >
              Galleries <span aria-hidden="true">▾</span>
            </button>
            {open && (
              <div className="nav-menu-list">
                {galleries.map((g) => (
                  <Link key={g.href} href={g.href} aria-current={pathname === g.href ? "page" : undefined}>
                    {g.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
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
