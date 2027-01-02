import type { Metadata } from "next";
import Link from "next/link";
import { GAMES } from "@/content/games";

export const metadata: Metadata = { title: "Games | TeenovateX Labs", description: "Live quizzes from TeenovateX Labs events." };

export default function GamesPage() {
  return (
    <main className="min-h-dvh bg-cream px-5 py-6 text-ink">
      <div className="mx-auto max-w-[860px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link href="/"><img src="/assets/logo-long5.svg" alt="TeenovateX home" className="h-7 w-auto" /></Link>
        <h1 className="mt-16 text-[52px] sm:text-[76px]">Pick your <em className="font-serif font-medium text-rose">event.</em></h1>
        <ul className="mt-12 grid gap-8">
          {GAMES.map((g) => (
            <li key={g.slug}>
              <Link href={`/games/${g.slug}`} className="block border border-ink bg-yellow p-6 shadow-[5px_5px_0_var(--ink)] sm:p-10">
                <span className="text-[15px]">{g.when}</span>
                <span className="mt-10 block text-[56px] font-semibold leading-none tracking-[-0.05em] sm:text-[96px]">{g.name}</span>
                <span className="mt-4 block text-[18px]">{g.talk}</span>
                <span className="mt-8 inline-block font-semibold underline underline-offset-4">Play</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
