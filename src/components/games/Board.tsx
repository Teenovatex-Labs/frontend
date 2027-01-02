"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import type { GameEvent } from "@/content/games";
import { gamesApi, type GameBoard, type GameLeader } from "@/lib/services/games";
import Face from "./Face";
import Podium from "./Podium";
import s from "./games.module.css";
import { useEvery } from "./useEvery";

const PLACES = ["First", "Second", "Third"];

const people = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const Dots = () => <span className={s.dots} aria-hidden="true"><i /><i /><i /></span>;

/** What just happened, worked out by comparing this check-in with the last one. */
function useNews(b: GameBoard | null) {
  const last = useRef<GameBoard | null>(null);
  const [news, setNews] = useState<{ id: number; text: string }[]>([]);
  useEffect(() => {
    const was = last.current;
    last.current = b;
    if (!b || b.status !== "live") return setNews([]);
    if (was?.status !== "live") return;
    const before = new Map(was.leaders.map((l, i) => [l.key, { ...l, place: i }]));
    const found: string[] = [];
    b.leaders.forEach((l, i) => {
      const old = before.get(l.key);
      if (i === 0 && was.leaders.length > 0 && was.leaders[0].key !== l.key) found.push(`${l.nickname} takes the lead`);
      else if (old && old.place > i && i < 3) found.push(`${l.nickname} moves up to ${PLACES[i].toLowerCase()}`);
      else if (!old && was.leaders.length >= 8) found.push(`${l.nickname} climbs into the top eight`);
      if (l.finished && old && !old.finished) found.push(`${l.nickname} has finished`);
    });
    const known = new Set(was.newest.map((p) => p.key));
    const late = b.joined > was.joined ? b.newest.filter((p) => !known.has(p.key)).slice(0, 2) : [];
    found.push(...late.map((p) => `${p.nickname} joined`));
    if (found.length) setNews((n) => [...found.slice(0, 3).map((text, i) => ({ id: Date.now() + i, text })), ...n].slice(0, 4));
  }, [b]);
  return news;
}

/** The projector: the whole room watches this, so each stage shows one clear thing. */
export default function Board({ game }: { game: GameEvent }) {
  const [b, setB] = useState<GameBoard | null>(null);
  const [lost, setLost] = useState(0);
  const [qr, setQr] = useState("");
  const news = useNews(b);

  useEvery(async () => {
    try {
      setB(await gamesApi.board(game.slug));
      setLost(0);
    } catch {
      setLost((n) => n + 1);
    }
  }, 1500, true, true);

  useEffect(() => {
    void import("qrcode").then((m) => m.toString(`${window.location.origin}/games/${game.slug}`, { type: "svg", margin: 2 })).then(setQr).catch(() => {});
  }, [game.slug]);

  const top = b?.status === "revealed" ? (b.top ?? []) : null;
  // Names seen while people played, so the finale can show everybody and not only the top ten.
  const seen = useRef<string[]>([]);
  if (b && (b.status === "open" || b.status === "live")) seen.current = (b.newest ?? []).map((p) => p.nickname);
  const placed = new Set([...(top ?? []), ...(b?.rest ?? [])].map((t) => t.nickname));
  const others = [
    ...(b?.rest ?? []).map((r, i) => ({ place: i + 4, nickname: r.nickname, score: r.score })),
    ...seen.current.filter((n) => !placed.has(n)).map((nickname) => ({ place: null, nickname, score: null })),
  ];

  const code = (width: string) => qr && <div className={`${width} border border-ink [&_svg]:block [&_svg]:h-auto [&_svg]:w-full`} role="img" aria-label="QR code that opens the quiz" dangerouslySetInnerHTML={{ __html: qr }} />;
  const url = `teenovatex.org/games/${game.slug}`;
  const live = b?.status === "live";

  return (
    <MotionConfig reducedMotion="user">
      <main className={`relative flex h-dvh min-h-[560px] flex-col overflow-hidden px-[4vw] py-[4vh] ${top ? "bg-rose text-cream" : `text-ink ${b?.status === "ended" ? "bg-yellow" : "bg-cream"}`}`}>
        <header className="flex items-center justify-between gap-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={top ? "/assets/logo-long4.svg" : b?.status === "ended" ? "/assets/logo-long6.svg" : "/assets/logo-long5.svg"} alt="TeenovateX" className="h-[5vh] w-auto" />
          <p className="text-[1.7vw] font-semibold" role="status">{lost > 3 ? "Reconnecting" : game.talk}</p>
        </header>

        {!b ? <p className="m-auto text-[2.4vw]">Opening the big screen</p>
          : top ? <Podium top={top} others={others} />
          : b.status === "ended" ? (
            <div className="my-auto">
              <h1 className="text-[9vw]">Time&rsquo;s up. <em className="font-serif font-medium text-rose">Who won?</em></h1>
              <p className="mt-[4vh] text-[2.6vw]">{people(b.finished, "person", "people")} finished. Eyes on this screen.</p>
            </div>
          ) : live ? (
            <div className="mt-[3vh] grid min-h-0 flex-1 grid-cols-[1fr_24vw] gap-[4vw]">
              <Leaders b={b} />
              <aside className="flex min-h-0 flex-col justify-between">
                <dl>
                  {[["playing", b.joined - b.finished], ["finished", b.finished]].map(([label, n]) => (
                    <div key={label} className="flex items-baseline gap-[1vw] border-b border-ink py-[1.2vh]">
                      <dd className="order-first text-[4.4vw] font-semibold leading-none tabular-nums tracking-[-0.04em]">{n}</dd><dt className="text-[1.6vw]">{label}</dt>
                    </div>
                  ))}
                </dl>
                <p className="min-h-[3vh] text-[1.6vw] font-medium">{(b.thinking ?? 0) > 0 && <>{people(b.thinking, "person", "people")} thinking <Dots /></>}</p>
                <ul className="min-h-0 flex-1 overflow-hidden py-[2vh] text-[1.5vw] leading-[1.35]" aria-live="polite">
                  <AnimatePresence initial={false}>
                    {news.map((n, i) => (
                      <motion.li key={n.id} layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: i ? 0.6 : 1, x: 0 }} exit={{ opacity: 0 }} className={`break-words py-[0.6vh] ${i ? "" : "font-semibold text-rose"}`}>{n.text}</motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="flex items-end gap-[1vw]">{code("w-[9vw] shrink-0")}<p className="text-[1.3vw] leading-[1.3]">Just arrived? Scan to join.</p></div>
              </aside>
            </div>
          ) : (
            <div className="mt-[3vh] grid min-h-0 flex-1 grid-cols-[1fr_27vw] gap-[4vw]">
              <div className="flex min-h-0 flex-col">
                <h1 className="text-[6vw]">{b.status === "closed" ? <>Get your <em className="font-serif font-medium text-rose">phone ready.</em></> : <>Scan. Pick a name. <em className="font-serif font-medium text-rose">You&rsquo;re in.</em></>}</h1>
                <ul className="mt-[4vh] flex min-h-0 flex-1 flex-wrap content-start gap-x-[2vw] gap-y-[1.6vh] overflow-hidden" aria-label="People who have joined">
                  {(b.newest ?? []).map((p) => (
                    <li key={p.key} className={`flex items-center gap-[0.7vw] text-[1.8vw] font-medium ${s.arrive}`}><Face name={p.nickname} size="3.4vw" />{p.nickname}</li>
                  ))}
                </ul>
                <p className="flex items-baseline gap-[1vw] border-t border-ink pt-[2vh]"><span className="text-[4.4vw] font-semibold leading-none tabular-nums tracking-[-0.04em]">{b.joined}</span><span className="text-[1.8vw]">{b.status === "open" && b.joined > 0 ? "joined. Starting soon." : "joined"}</span>{(b.typing ?? 0) > 0 && <span className="ml-auto text-[1.6vw] text-muted">{people(b.typing, "person", "people")} typing a name <Dots /></span>}</p>
              </div>
              <div className="my-auto">{code("w-full")}<p className="mt-[2vh] text-[1.75vw] font-semibold">{url}</p></div>
            </div>
          )}
      </main>
    </MotionConfig>
  );
}

function Leaders({ b }: { b: GameBoard }) {
  const leaders: GameLeader[] = b.leaders ?? [];
  const total = b.total || 10;
  return (
    <section className="flex min-h-0 flex-col" aria-label="Live leaderboard">
      <h1 className="text-[4vw]">Who is <em className="font-serif font-medium text-rose">ahead?</em></h1>
      {leaders.length === 0 && <p className="mt-[6vh] text-[2.2vw]">The first answers are coming <Dots /></p>}
      <ol className="mt-[2vh] min-h-0 flex-1">
        {leaders.map((l, i) => (
          <motion.li key={l.key} layout transition={{ type: "spring", stiffness: 260, damping: 30 }} className={`flex h-[9vh] items-center gap-[1.4vw] border-t border-ink px-[0.8vw] ${i === 0 ? "bg-yellow" : "bg-cream"}`}>
            <span className="w-[2.6vw] text-[2vw] font-semibold tabular-nums">{i + 1}</span>
            <Face name={l.nickname} size="min(3.6vw,7vh)" />
            <span className="min-w-0 flex-1 truncate text-[2.2vw] font-semibold">{l.nickname}{l.thinking && <span className="ml-[0.8vw] text-muted"><Dots /></span>}</span>
            <span className="w-[13vw] text-[1.3vw]">
              <span className="block">{l.finished ? "Finished" : `${l.answered} of ${total}`}</span>
              <span className="mt-[0.5vh] block h-[0.9vh] border border-ink bg-paper" aria-hidden="true"><span className="block h-full bg-rose transition-[width] duration-500" style={{ width: `${(l.answered / total) * 100}%` }} /></span>
            </span>
            <motion.span key={l.score} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="w-[7vw] text-right text-[2.6vw] font-semibold tabular-nums">{l.score}</motion.span>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
