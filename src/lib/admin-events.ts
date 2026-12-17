"use client";

/** Tells the live-preview pane that something was saved so it can refresh. */
export function notifySaved() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("admin:saved"));
}
