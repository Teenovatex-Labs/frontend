"use client";

import { useEffect, useState } from "react";
import type { GameEvent } from "@/content/games";
import { gamesApi, type GameBoard } from "@/lib/services/games";
import s from "./games.module.css";
import { useEvery } from "./useEvery";

const PLACES = ["First", "Second", "Third"];

/** The projector screen: how to join, the counts, then third, second and first. */
export default function Board({ game }: { game: GameEvent }) {
  const [b, setB] = useState<GameBoard | null>(null);
  const [qr, setQr] = useState("");
  const [shown, setShown] = useState(0);
  useEvery(async () => setB(await gamesApi.board(game.slug)), 3000, true, true);

  useEffect(() => {
    void import("qrcode").then((m) => m.toString(`${window.location.origin}/games/${game.slug}`, { type: "svg", margin: 0 })).then(setQr).catch(() => {});
  }, [game.slug]);

  const top = b?.status === "revealed" ? (b.top ?? []) : null;
  const winners = top?.length ?? 0;
  useEffect(() => {
    if (!winners) return setShown(0);
    const timers = Array.from({ length: winners }, (_, i) => setTimeout(() => setShown(i + 1), 800 + i * 3500));
    return () => timers.forEach(clearTimeout);
  }, [winners]);

  const joining = b?.status === "closed" || b?.status === "open" || b?.status === "live";
  return (
    <main className={`flex min-h-dvh flex-col justify-between gap-8 px-[5vw] py-[5vh] text-ink ${top ? "bg-yellow" : "bg-cream"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={top ? "/assets/logo-long6.svg" : "/assets/logo-long5.svg"} alt="TeenovateX" className="h-[5vh] min-h-8 w-auto self-start" />
      {top ? (
        <ol className="flex flex-1 flex-col justify-center" aria-live="polite">
          {top.length === 0 && <li className="text-[4vw]">No answers yet.</li>}
          {top.map((t, i) => (
            // First place is at the top of the list and the last to appear.
            <li key={i} className={`flex min-h-[21vh] items-center justify-between gap-8 ${i ? "border-t border-ink" : ""}`}>
              <span className="w-[14vw] shrink-0 text-[2.2vw]">{PLACES[i]}</span>
              {shown >= winners - i && (
                <>
                  <span className={`min-w-0 flex-1 break-words font-semibold leading-none tracking-[-0.04em] ${i === 0 ? "font-serif text-[8vw] font-medium italic text-rose" : "text-[5.4vw]"} ${s.slide}`}>{t.nickname}</span>
                  <span className="text-[3.4vw] font-semibold tabular-nums">{t.score}</span>
                </>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <div className="grid flex-1 items-center gap-10 md:grid-cols-[1.5fr_1fr]">
          <div>
            <h1 className="text-[clamp(44px,7.4vw,150px)]">{game.headline[0]} <em className="font-serif font-medium text-rose">{game.headline[1]}</em></h1>
            {joining && <p className="mt-[4vh] text-[clamp(20px,2.6vw,52px)] font-semibold">teenovatex.org/games/{game.slug}</p>}
            {b?.status === "ended" && <p className="mt-[4vh] text-[clamp(20px,2.6vw,52px)]">The quiz has closed. Winners next.</p>}
          </div>
          {joining && qr && <div className="mx-auto w-full max-w-[26vw] min-w-[200px] [&_svg]:h-auto [&_svg]:w-full" role="img" aria-label="QR code that opens the quiz" dangerouslySetInnerHTML={{ __html: qr }} />}
        </div>
      )}
      {!top && (
        <p className="flex flex-wrap gap-x-[5vw] border-t border-ink pt-[3vh] text-[clamp(20px,2.6vw,52px)]" aria-live="polite">
          <span><strong className="tabular-nums">{b?.joined ?? 0}</strong> joined</span>
          <span><strong className="tabular-nums">{b?.finished ?? 0}</strong> finished</span>
        </p>
      )}
    </main>
  );
}
