"use client";

import Link from "next/link";
import { useEventBase } from "@/lib/eventSite";

/** The way on from a finished step (registered, signed, event over) to everything else coming up. */
export default function MoreEvents({ className = "" }: { className?: string }) {
  const base = useEventBase();
  return <Link href={base || "/"} className={`btn-secondary ${className}`}>See other TeenovateX events <span aria-hidden="true">→</span></Link>;
}
