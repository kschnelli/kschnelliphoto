"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/photos", label: "Photos & galleries" },
  { href: "/admin/pages", label: "About & Contact pages" },
  { href: "/admin/settings", label: "Site settings" },
  { href: "/admin/messages", label: "Messages" },
];

export default function AdminNav({ unread }: { unread: number }) {
  const pathname = usePathname();
  return (
    <nav>
      {ITEMS.map((i) => {
        const active = i.exact ? pathname === i.href : pathname.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} className={active ? "active" : ""}>
            {i.label}
            {i.href === "/admin/messages" && unread > 0 && <span className="pill">{unread}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
