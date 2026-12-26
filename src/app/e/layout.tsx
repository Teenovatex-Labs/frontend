import type { Metadata } from "next";
import type { ReactNode } from "react";
import { siteUrl } from "@/lib/hosts";

export const metadata: Metadata = {
  title: "Events | TeenovateX Labs",
  description: "Lab nights, workshops and meetups from TeenovateX Labs.",
};

// The public event site (events.teenovatex.org). It stands on its own: no app menu, no sign-in.
export default function EventSiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="wrap flex items-center justify-between py-6">
        <img src="/assets/logo-long5.svg" alt="TeenovateX" className="h-8 w-auto" />
        <a href={siteUrl("/") || "/"} className="text-sm font-medium underline-offset-4 hover:underline">
          Main site <span aria-hidden="true">↗︎</span>
        </a>
      </header>
      {children}
    </div>
  );
}
