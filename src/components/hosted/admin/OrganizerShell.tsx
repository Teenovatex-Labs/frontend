"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";

export default function OrganizerShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-cream">
      <header className="mx-auto flex max-w-[1100px] items-center justify-between gap-4 px-5 py-5 md:px-10">
        <span className="font-semibold tracking-tight">TeenovateX <span className="font-serif font-normal italic text-rose">Events</span></span>
        <span className="flex gap-4 text-sm"><span className="text-muted">@{user?.username}</span><button onClick={() => void logout()} className="underline underline-offset-4 hover:text-rose">Sign out</button></span>
      </header>
      <main className="mx-auto max-w-[1100px] px-5 pb-16 pt-6 md:px-10">{children}</main>
    </div>
  );
}
