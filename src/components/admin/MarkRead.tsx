"use client";

import { useEffect } from "react";
import { markMessageRead } from "@/app/admin/actions";

/** Marks the message as read once it has actually been opened. */
export default function MarkRead({ id }: { id: number }) {
  useEffect(() => {
    void markMessageRead(id);
  }, [id]);
  return null;
}
