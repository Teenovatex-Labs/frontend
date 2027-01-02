"use client";

import { useState, type FormEvent } from "react";
import type { GameEvent } from "@/content/games";
import { gamesApi, type GameHost, type GameHostAction, type GameStatus } from "@/lib/services/games";
import { useEvery } from "./useEvery";

const NOW: Record<GameStatus, string> = {
  closed: "Nobody can join yet. Press Open to let people in.",
  open: "People can join. Press Start when the room is ready.",
  live: "The quiz is running. Show winners closes it and starts the show.",
  ended: "The quiz has closed. Press Show winners when you are ready.",
  revealed: "The winners are on the big screen.",
};
const STEPS: { action: "open" | "start" | "close" | "reveal"; label: string; from: GameStatus[]; ask?: string }[] = [
  { action: "open", label: "Open", from: ["closed"] },
  { action: "start", label: "Start", from: ["open"] },
  { action: "close", label: "Close", from: ["live"], ask: "Close the quiz now? Anyone still answering will stop here." },
  { action: "reveal", label: "Show winners", from: ["live", "ended"], ask: "Show the winners on the big screen now? This also closes the quiz." },
];

export default function Host({ game }: { game: GameEvent }) {
  const event = game.slug;
  const [h, setH] = useState<GameHost | null>(null);
  const [locked, setLocked] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEvery(async () => {
    try {
      setH(await gamesApi.host(event));
      setLocked(false);
    } catch (e) {
      if ((e as { status?: number }).status === 401) setLocked(true);
      else setError((e as Error).message);
    }
  }, 3000, !locked && !busy, true);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  const act = (a: GameHostAction, ask?: string) => {
    if (ask && !window.confirm(ask)) return;
    void run(async () => setH(await gamesApi.hostAct(event, a)));
  };
  const login = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await gamesApi.hostLogin(event, pin);
      setH(await gamesApi.host(event));
      setLocked(false);
      setPin("");
    });
  };

  const problem = error && <p role="alert" className="mt-4 font-semibold text-rose">{error}</p>;
  if (locked) {
    return (
      <main className="min-h-dvh bg-cream px-5 py-16 text-ink">
        <form onSubmit={login} className="mx-auto max-w-[360px]">
          <h1 className="text-[38px]">Host the <em className="font-serif font-medium text-rose">quiz</em></h1>
          <label htmlFor="pin" className="mt-8 block font-semibold">Host PIN</label>
          <input id="pin" type="password" inputMode="numeric" autoComplete="off" value={pin} onChange={(e) => setPin(e.target.value)} className="mt-2 h-14 w-full border-b-2 border-ink bg-transparent text-[24px] tracking-[0.2em] outline-none focus:border-rose" />
          {problem}
          <button className="btn mt-6 w-full" disabled={busy || !pin}>Continue</button>
        </form>
      </main>
    );
  }
  if (!h) return <main className="min-h-dvh bg-cream px-5 py-16">{problem || <p role="status">Opening the host page</p>}</main>;

  return (
    <main className="min-h-dvh bg-cream px-5 py-10 text-ink">
      <div className="mx-auto max-w-[720px]">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-[34px]">{game.talk}</h1>
          <a href={`/games/${event}/board`} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">Open the big screen</a>
        </div>
        <p className="mt-4 text-[17px]" role="status">{NOW[h.status]}</p>
        <p className="mt-6 flex gap-10 border-y border-ink py-4 text-[20px]">
          <span><strong className="tabular-nums">{h.joined}</strong> joined</span>
          <span><strong className="tabular-nums">{h.finished}</strong> finished</span>
        </p>
        {/* Only what can be pressed right now, with the usual next step first and darkest. */}
        <div className="mt-6 grid gap-3">
          {h.question && (
            <button type="button" disabled={busy} className="btn min-h-[64px] w-full !text-[17px]" onClick={() => act({ action: "next", to: h.question!.number + 1 })}>
              {h.question.number === h.question.total ? "End the questions" : `Next question (${h.question.number + 1})`}
            </button>
          )}
          <div className="grid auto-cols-fr grid-flow-col gap-3">
            {STEPS.filter((x) => x.from.includes(h.status)).map((x) => {
              const main = h.status !== "live" || (x.action === "reveal" && !h.question);
              return <button key={x.action} type="button" disabled={busy} onClick={() => act({ action: x.action }, x.ask)} className={`${main ? "btn" : "btn-secondary"} min-h-[56px] !px-3`}>{x.label}</button>;
            })}
          </div>
        </div>
        {h.status === "ended" && <button type="button" disabled={busy} onClick={() => act({ action: "start" }, "Let people carry on answering?")} className="mt-4 font-semibold underline underline-offset-4">Closed too early? Start again</button>}
        {h.status === "revealed" && (
          <button type="button" disabled={busy} className="btn mt-4 w-full" onClick={() => {
            if (!window.confirm("Start a new game? This deletes the scores and prize codes from the last one.")) return;
            void run(async () => {
              await gamesApi.hostAct(event, { action: "clear", confirm: "CLEAR" });
              setH(await gamesApi.hostAct(event, { action: "open" }));
            });
          }}>Play again</button>
        )}
        {problem}

        {h.question && (
          <section className="mt-10 border-y border-ink py-5" aria-label="The current question">
            <p className="flex justify-between gap-4 text-[14px] font-semibold"><span>Most people are on question {h.question.number} of {h.question.total}</span><span className="shrink-0">{h.question.answered} answered</span></p>
            <p className="mt-3 text-[16px]">{h.question.scene}</p>
            <h2 className="mt-1 text-[24px] leading-[1.15]">{h.question.text}</h2>
            <ul className="mt-4">
              {h.question.options.map((o) => (
                <li key={o.text} className="flex justify-between gap-4 border-t border-line py-2.5 text-[15px]"><span>{o.text}</span><strong className="shrink-0 tabular-nums">{o.count}</strong></li>
              ))}
            </ul>
            <p className="mt-2 text-[14px] text-muted">Next question moves everyone who is behind up to the next one. Anyone who has not answered gets 0 for it.</p>
          </section>
        )}

        {h.winners && h.winners.length > 0 && (
          <section className="mt-10">
            <h2 className="text-[26px]">Winners</h2>
            <ol className="mt-3">
              {h.winners.map((w, i) => (
                <li key={i} className="flex items-baseline justify-between gap-4 border-b border-line py-3 text-[17px]">
                  <span className="min-w-0 break-words">{i + 1}. <strong>{w.nickname}</strong>, {w.score}</span>
                  <span className="shrink-0">{w.claim_code ? <>Code <strong className="tabular-nums">{w.claim_code}</strong></> : "Code comes with Show winners"}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="mt-10">
          <h2 className="text-[26px]">Players</h2>
          {h.players.length === 0 && <p className="mt-3">Nobody has joined yet.</p>}
          <ul className="mt-3">
            {h.players.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line py-2">
                <span className="min-w-0 break-words"><strong className={p.hidden ? "line-through" : ""}>{p.nickname}</strong> <span className="text-[14px] text-muted">{p.finished ? "finished" : `${p.answered} of 10`}</span></span>
                <span className="flex gap-5 text-[15px] font-medium">
                  <button type="button" disabled={busy} className="min-h-[44px] underline underline-offset-4" onClick={() => act({ action: "hide", player: p.id, hidden: !p.hidden })} aria-label={`${p.hidden ? "Show" : "Hide"} the nickname ${p.nickname}`}>{p.hidden ? "Show name" : "Hide name"}</button>
                  <button type="button" disabled={busy} className="min-h-[44px] underline underline-offset-4" onClick={() => act({ action: "reset", player: p.id }, `Reset ${p.nickname}? Their answers are deleted and they can join again.`)} aria-label={`Reset ${p.nickname}`}>Reset</button>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14 border-t border-ink pt-5">
          <button type="button" disabled={busy} className="min-h-[44px] font-semibold text-rose underline underline-offset-4" onClick={() => act({ action: "clear", confirm: "CLEAR" }, `Delete all ${h.joined} players and their answers? This cannot be undone.`)}>Clear all test data</button>
          <p className="text-[14px] text-muted">Removes every player and closes the quiz. Use it after testing, before the real round.</p>
        </section>
      </div>
    </main>
  );
}
