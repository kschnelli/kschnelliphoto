"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export interface PreviewGallery {
  id: number;
  slug: string;
  title: string;
  is_home: boolean;
}

const PREVIEW_PAGES = ["/admin/photos", "/admin/pages", "/admin/settings"];

export default function PreviewShell({
  sidebar,
  galleries,
  children,
}: {
  sidebar: React.ReactNode;
  galleries: PreviewGallery[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const eligible = PREVIEW_PAGES.some((p) => pathname.startsWith(p));

  // Open by default on wide screens; remember the choice.
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem("admin-preview");
    setOpen(saved === null ? window.innerWidth >= 1280 : saved === "1");
  }, []);
  const toggle = () => {
    setOpen((o) => {
      localStorage.setItem("admin-preview", o ? "0" : "1");
      return !o;
    });
  };

  const options = useMemo(
    () => [
      { path: "/", label: "Home" },
      { path: "/about", label: "About" },
      { path: "/contact", label: "Contact" },
      ...galleries.filter((g) => !g.is_home).map((g) => ({ path: `/gallery/${g.slug}`, label: g.title })),
    ],
    [galleries],
  );

  // Which page of the site corresponds to what is being edited.
  const suggested = useMemo(() => {
    if (pathname.startsWith("/admin/pages")) return "/about";
    if (pathname.startsWith("/admin/photos")) {
      const g = galleries.find((x) => String(x.id) === search.get("g"));
      return g && !g.is_home ? `/gallery/${g.slug}` : "/";
    }
    return "/";
  }, [pathname, search, galleries]);

  const [path, setPath] = useState(suggested);
  useEffect(() => setPath(suggested), [suggested]);

  const [mobile, setMobile] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const reload = useCallback(() => {
    try {
      frame.current?.contentWindow?.location.reload();
    } catch {
      if (frame.current) frame.current.src = frame.current.src;
    }
  }, []);

  // Refresh after saves: client-side saves fire an event; form saves redirect with ?saved=1.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const scheduleReload = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(reload, 500);
  }, [reload]);
  useEffect(() => {
    window.addEventListener("admin:saved", scheduleReload);
    return () => window.removeEventListener("admin:saved", scheduleReload);
  }, [scheduleReload]);
  const saved = search.get("saved");
  useEffect(() => {
    if (saved) scheduleReload();
  }, [saved, search, scheduleReload]);

  const show = eligible && open;

  return (
    <div className={`shell${show ? " with-preview" : ""}`}>
      {sidebar}
      <div className="content">
        {eligible && (
          <div className="preview-toggle">
            <button type="button" className="btn-small ghost" onClick={toggle}>
              {open ? "Hide live preview" : "◧ Show live preview"}
            </button>
          </div>
        )}
        {children}
      </div>
      {show && (
        <aside className="preview-pane" aria-label="Live preview of your site">
          <div className="preview-head">
            <select value={path} onChange={(e) => setPath(e.target.value)} aria-label="Page to preview">
              {options.map((o) => (
                <option key={o.path} value={o.path}>{o.label}</option>
              ))}
            </select>
            <div className="seg" role="group" aria-label="Preview size">
              <button type="button" className={!mobile ? "on" : ""} onClick={() => setMobile(false)}>Desktop</button>
              <button type="button" className={mobile ? "on" : ""} onClick={() => setMobile(true)}>Phone</button>
            </div>
            <button type="button" className="icon-btn" onClick={reload} title="Refresh preview">↻</button>
            <a className="icon-btn" href={path} target="_blank" rel="noreferrer" title="Open in new tab">↗</a>
          </div>
          <div className={`preview-frame${mobile ? " mobile" : ""}`}>
            <iframe ref={frame} src={path} title="Site preview" />
          </div>
        </aside>
      )}
    </div>
  );
}
