"use client";

import { useEffect, useRef, useState } from "react";
import { gamesApi, type GameResult } from "@/lib/services/games";
import { untilFirst } from "./reveal";
import { useEvery } from "./useEvery";

const PLACES = ["First", "Second", "Third"];

/** The score card to screenshot, then the winners once the host shows them. */
export default function Result({ event, talk, early, onGone }: { event: string; talk: string; early: boolean; onGone: () => void }) {
  const [r, setR] = useState<(GameResult & { suspense?: boolean }) | null>(null);
  const waiting = useRef(early);
  const holdUntil = useRef(0);
  useEvery(async () => {
    try {
      const fresh = await gamesApi.result(event);
      if (!fresh.board) waiting.current = true;
      // The big screen tells the room first. A phone opened afterwards shows the winners at once.
      if (fresh.board && waiting.current) {
        holdUntil.current ||= Date.now() + untilFirst(fresh.board.top.length) + 3000;
        if (Date.now() < holdUntil.current) return setR({ ...fresh, board: null, suspense: true });
      }
      setR(fresh);
    } catch (e) {
      // The host reset this player or cleared the quiz.
      if ((e as { code?: string }).code === "NO_PLAYER") onGone();
    }
  }, 2500);

  const ready = !!r;
  // Braces matter: newer browsers return a promise from scrollTo, and React would call it as a clean-up.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [ready]);

  if (!r) return <main className="flex min-h-dvh items-center justify-center bg-cream px-6"><p role="status">Adding up your score</p></main>;
  return (
    <main className="min-h-dvh bg-cream px-5 py-8 text-ink">
      <div className="mx-auto max-w-[460px]">
        {r.board?.claim_code && (
          <section className="mb-8 border border-ink bg-yellow p-5 shadow-[5px_5px_0_var(--ink)]">
            <h2 className="text-[26px]">You won, {r.nickname}.</h2>
            <p className="mt-2 text-[15px]">Show this code to collect your prize.</p>
            <p className="mt-2 text-[56px] font-semibold leading-none tabular-nums tracking-[0.08em]">{r.board.claim_code}</p>
          </section>
        )}
        <section className="border border-ink bg-paper p-6 shadow-[5px_5px_0_var(--ink)]" aria-label="Your result">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo-long5.svg" alt="TeenovateX" className="h-6 w-auto" />
          <p className="mt-6 text-[15px] font-medium">{r.nickname}</p>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="font-serif text-[84px] font-medium italic leading-none text-rose">{r.score}</span>
            <span className="text-[15px] text-muted">out of 1,000</span>
          </p>
          <h1 className="mt-6 text-[28px]">{r.strength.name}</h1>
          <p className="mt-2 text-[16px] leading-[1.5]">{r.strength.line}</p>
          {r.note && <p className="mt-3 text-[16px] leading-[1.5]">{r.note}</p>}
          {r.promise && (
            <p className="mt-6 border-t border-ink pt-4 text-[16px] leading-[1.5]">
              <span className="block text-[13px] text-muted">My promise before next Saturday</span>
              <span className="highlight font-semibold">{r.promise}</span>
            </p>
          )}
          <p className="mt-6 text-[13px] text-muted">{talk}</p>
        </section>
        <p className="mt-5 text-[14px] text-muted">Take a screenshot to keep it.</p>

        <section className="mt-10 border-t border-ink pt-6" aria-live="polite">
          {r.board ? (
            <>
              <h2 className="text-[26px]">Top <em className="font-serif font-medium text-rose">three</em></h2>
              <ol className="mt-4">
                {r.board.top.map((t, i) => (
                  <li key={i} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
                    <span className="min-w-0"><span className="block text-[13px] text-muted">{PLACES[i]}</span><span className="break-words text-[18px] font-semibold">{t.nickname}</span></span>
                    <span className="text-[18px] tabular-nums">{t.score}</span>
                  </li>
                ))}
              </ol>
              {r.board.place && <p className="mt-4 text-[16px]">You are number <strong>{r.board.place}</strong> of {r.board.of}.</p>}
            </>
          ) : (
            <p className={r.suspense ? "text-[26px] font-semibold leading-[1.15] tracking-[-0.03em]" : "text-[16px] leading-[1.5]"}>{r.suspense ? "Look up! The winners are on the big screen." : "The winners will show on the big screen, and here too. Keep this page open."}</p>
          )}
        </section>
      </div>
    </main>
  );
}
