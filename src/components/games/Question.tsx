"use client";

import { useEffect, useRef, useState } from "react";
import { gamesApi, isTemporary, type GameQuestion, type GameTheme } from "@/lib/services/games";
import s from "./games.module.css";
import { useEvery } from "./useEvery";

const THEME: Record<GameTheme, string> = {
  cream: "bg-cream text-ink",
  yellow: "bg-yellow text-ink",
  rose: "bg-rose text-cream",
  pink: "bg-pink text-ink",
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pendingKey = (event: string) => `tx_game_pending_${event}`;

/** One question, filling the phone screen. Calls `onNext` after the player has read the feedback. */
export default function Question({ event, q, pictures, onNext, onEnded }: {
  event: string; q: GameQuestion; pictures: Record<string, string>; onNext: () => Promise<void>; onEnded: () => void;
}) {
  const limit = (q.limit_ms ?? 45_000) / 1000;
  const [left, setLeft] = useState(q.remaining_ms === null ? null : Math.ceil(q.remaining_ms / 1000));
  const [picked, setPicked] = useState<number | null>(null);
  const [state, setState] = useState<"asking" | "saving" | "late" | "done">("asking");
  const [feedback, setFeedback] = useState("");
  const [timedOut, setTimedOut] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const sent = useRef(false);

  const send = async (option: number | null) => {
    if (sent.current) return;
    sent.current = true;
    setPicked(option);
    setTimedOut(option === null);
    setState("saving");
    // Kept on the phone until the server has it, so a refresh without signal does not lose the answer.
    try { localStorage.setItem(pendingKey(event), JSON.stringify({ id: q.id, option })); } catch {}
    for (let tries = 0; ; tries++) {
      try {
        const r = await gamesApi.answer(event, q.id, option);
        try { localStorage.removeItem(pendingKey(event)); } catch {}
        if (r.next_picture && pictures[r.next_picture]) new Image().src = pictures[r.next_picture];
        setFeedback(r.feedback);
        setState("done");
        return;
      } catch (e) {
        if (!isTemporary(e)) return onEnded();
        setState("late");
        await wait(Math.min(1000 * (tries + 1), 4000));
      }
    }
  };
  const sendRef = useRef(send);
  sendRef.current = send;

  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
    try {
      const saved = JSON.parse(localStorage.getItem(pendingKey(event)) ?? "null");
      if (saved?.id === q.id) void sendRef.current(saved.option);
    } catch {}
  }, [event, q.id]);

  useEffect(() => {
    if (q.remaining_ms === null || state !== "asking") return;
    const end = performance.now() + q.remaining_ms;
    const tick = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) void sendRef.current(null);
    }, 250);
    return () => clearInterval(tick);
  }, [q.remaining_ms, state]);

  useEffect(() => {
    if (state === "done") next.current?.focus();
  }, [state]);

  // The host can close the quiz, or move the room on, while someone is still choosing.
  useEvery(async () => {
    const { status, player } = await gamesApi.me(event);
    if (sent.current) return;
    if (!player || (status !== "live" && q.number !== null)) return onEnded();
    if (player.question !== undefined && player.question !== q.id) {
      sent.current = true;
      await onNext();
    }
  }, 2500, state === "asking");

  // After the feedback, the next question comes by itself. The button is there for people who read faster.
  const go = useRef(onNext);
  go.current = onNext;
  const moving = useRef(false);
  const advance = () => {
    if (moving.current) return;
    moving.current = true;
    setLeaving(true);
    void go.current().finally(() => {
      moving.current = false;
      setLeaving(false);
    });
  };
  const advanceRef = useRef(advance);
  advanceRef.current = advance;
  useEffect(() => {
    if (state !== "done") return;
    let seconds = 0;
    // Only time spent looking counts, so the next clock never starts in someone's pocket.
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && ++seconds >= 8) advanceRef.current();
    }, 1000);
    return () => clearInterval(t);
  }, [state]);

  const lastScored = q.number === q.total;
  return (
    <main className={`flex min-h-dvh flex-col ${THEME[q.theme]}`}>
      <div className="h-1.5 w-full bg-line" aria-hidden="true">
        {left !== null && <div className={`h-full w-full bg-ink ${s.timer}`} style={{ transform: `scaleX(${left / limit})` }} />}
      </div>
      <div key={q.id} className={`mx-auto flex w-full max-w-[520px] flex-1 flex-col ${s.slide}`}>
        <div className="flex h-[21vh] min-h-[120px] max-h-[220px] items-center justify-center border-b border-ink bg-cream sm:border-x">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pictures[q.picture]} alt="" className="h-full w-full object-contain p-3" />
        </div>
        <div className="flex flex-1 flex-col px-5 pb-6 pt-4">
          <p className="flex justify-between gap-4 text-[13px] font-semibold">
            <span>{q.number ? `${q.number} of ${q.total}` : "Not scored"} · {q.chapter}</span>
            {left !== null && state === "asking" && <span className="tabular-nums">{left}s</span>}
          </p>
          {q.scene && <p className="mt-3 text-[16px] leading-[1.5]">{q.scene}</p>}
          <h1 ref={title} tabIndex={-1} className="mt-2 text-[25px] leading-[1.15] tracking-[-0.03em] outline-none">{q.question}</h1>
          <div className="mt-5 grid gap-2.5">
            {q.options.map((text, i) => (
              <button
                key={i}
                type="button"
                disabled={state !== "asking"}
                aria-pressed={picked === i}
                onClick={() => void send(i)}
                className={`min-h-[56px] rounded-md border border-ink px-4 py-3 text-left text-[15px] font-medium leading-[1.35] text-ink ${
                  picked === i ? `bg-yellow shadow-[5px_5px_0_var(--ink)] ${s.pop}` : `bg-cream ${state !== "asking" ? "opacity-60" : ""}`
                } ${q.theme === "yellow" && picked === i ? "!bg-pink" : ""}`}
              >
                {text}
              </button>
            ))}
          </div>
          <div className="mt-5" role="status">
            {state === "saving" && <p className="text-[15px]">Saving your answer</p>}
            {state === "late" && <p className="text-[15px] font-medium">Saving your answer. Your connection is slow, so keep this page open.</p>}
            {state === "done" && (
              <p className="border-t border-current pt-4 text-[17px] font-medium leading-[1.45]">
                {timedOut && "Time moved on, and that's fine. "}{feedback}
              </p>
            )}
          </div>
          {state === "done" && (
            <button ref={next} type="button" disabled={leaving} onClick={advance} className={`btn mt-5 w-full ${q.theme === "rose" ? "!border-cream !bg-cream !text-ink" : ""}`}>
              {leaving ? "One moment" : q.number === null ? "See my result" : lastScored ? "One last thing" : "Next"}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
