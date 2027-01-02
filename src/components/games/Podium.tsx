"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { GameTop } from "@/lib/services/games";
import Face from "./Face";
import s from "./games.module.css";
import { beatsFor } from "./reveal";

const BLOCKS = [
  { label: "1st", height: "36vh", color: "bg-yellow", order: "order-2", face: "9vw" },
  { label: "2nd", height: "26vh", color: "bg-pink", order: "order-1", face: "7vw" },
  { label: "3rd", height: "18vh", color: "bg-cream", order: "order-3", face: "6vw" },
];
const CALL = ["And the winner is", "In second place", "In third place"];
const CONFETTI = ["bg-yellow", "bg-pink", "bg-cream", "bg-mint"];

const Crown = () => (
  <svg viewBox="0 0 60 40" className="mx-auto -mb-[0.6vw] w-[5vw]" aria-hidden="true">
    <path d="M4 36 L2 10 L18 22 L30 3 L42 22 L58 10 L56 36 Z" className="fill-yellow stroke-ink" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

/** The winners' show on the big screen. `others` is everyone below third place. */
export default function Podium({ top, others }: { top: GameTop[]; others: { place: number | null; nickname: string; score: number | null }[] }) {
  // Fixed when the show begins, so a late change cannot restart it.
  const [beats] = useState(() => beatsFor(top.length));
  const [at, setAt] = useState(0);
  useEffect(() => {
    const { ms } = beats[at];
    if (!ms) return;
    const t = setTimeout(() => setAt((n) => n + 1), ms);
    return () => clearTimeout(t);
  }, [at, beats]);

  const beat = beats[at];
  const up = (place: number) => beat.show === "all" || (beat.show === "place" ? place >= beat.place : beat.show === "wait" && place > beat.place);
  const party = beat.show === "all" || (beat.show === "place" && beat.place === 0);
  const ended = beat.show === "all" && others.length > 0;
  if (!top.length) return <p className="m-auto text-[4vw]">No answers yet.</p>;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {party && Array.from({ length: 60 }, (_, i) => (
        <span key={i} className={`${s.confetti} ${CONFETTI[i % CONFETTI.length]}`} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 15) * 0.22}s` }} aria-hidden="true" />
      ))}
      <AnimatePresence mode="wait">
        {beat.show === "intro" ? (
          <motion.h1 key="intro" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.2 }} className="m-auto text-center text-[9vw]">
            And now, <em className="font-serif font-medium text-yellow">the winners</em>
          </motion.h1>
        ) : (
          <motion.div key="podium" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex min-h-0 flex-1 flex-col">
            <div className="flex h-[15vh] items-center justify-center text-center" role="status">
              <AnimatePresence mode="wait">
                <motion.h1 key={at} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.25 }} className="max-w-full truncate px-[1vw] pb-[0.1em] text-[5vw]">
                  {beat.show === "wait" ? <>{top.length > 1 || beat.place ? CALL[beat.place] : "The winner is"} <span className={s.dots} aria-hidden="true"><i /><i /><i /></span></>
                    : beat.show === "place" ? <em className="font-serif font-medium text-yellow">{top[beat.place].nickname}!</em>
                    : <>Well played, <em className="font-serif font-medium text-yellow">everyone.</em></>}
                </motion.h1>
              </AnimatePresence>
            </div>
            <motion.ol layout className="flex min-h-0 flex-1 items-end justify-center gap-[1.4vw]">
              {BLOCKS.slice(0, top.length).map((b, place) => (
                <li key={b.label} className={`flex w-[22vw] flex-col items-center ${b.order}`}>
                  {up(place) ? (
                    <motion.div initial={{ y: "-60vh", rotate: -14 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 130, damping: 12, delay: 0.25 }} className="mb-[1.2vh] flex w-full flex-col items-center text-center">
                      {place === 0 && <Crown />}
                      <Face name={top[place].nickname} size={`min(${b.face},${ended ? 11 : 15}vh)`} />
                      <span className="mt-[0.8vh] w-full truncate text-[2.1vw] font-semibold">{top[place].nickname}</span>
                    </motion.div>
                  ) : beat.show === "wait" && beat.place === place ? (
                    <motion.span animate={{ rotate: [-7, 7, -7], scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 0.45 }} className="mb-[1.6vh] flex h-[9vh] w-[9vh] items-center justify-center rounded-full border border-cream text-[5vh] font-semibold">?</motion.span>
                  ) : null}
                  <motion.div initial={false} animate={{ height: up(place) ? `calc(${b.height} * ${ended ? 0.52 : 1})` : "4vh" }} transition={{ type: "spring", stiffness: 120, damping: 16 }} className={`flex w-full items-center justify-center gap-[1.2vw] overflow-hidden border border-ink text-ink ${b.color}`}>
                    {up(place) && <><span className="text-[3.6vw] font-semibold leading-none tracking-[-0.05em]">{b.label}</span><span className="text-[1.9vw] font-medium tabular-nums">{top[place].score}</span></>}
                  </motion.div>
                </li>
              ))}
            </motion.ol>
            {ended && (
              <motion.ul initial={{ height: 0 }} animate={{ height: "30vh" }} transition={{ duration: 0.6 }} className="flex flex-wrap content-start justify-center gap-x-[2vw] gap-y-[1.4vh] overflow-hidden border-t border-cream pt-[2.4vh]" aria-label="Everyone else who played">
                {others.map((o, i) => (
                  <motion.li key={`${o.place ?? "x"}${o.nickname}`} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 + Math.min(i, 30) * 0.09 }} className="flex items-center gap-[0.6vw] text-[1.6vw] font-medium">
                    <Face name={o.nickname} size="2.9vw" />
                    <span>{o.place && <span className="mr-[0.4vw] tabular-nums opacity-80">{o.place}</span>}{o.nickname}{o.score !== null && <span className="ml-[0.6vw] font-semibold tabular-nums text-yellow">{o.score}</span>}</span>
                  </motion.li>
                ))}
              </motion.ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
