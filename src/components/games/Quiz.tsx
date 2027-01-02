"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { GameEvent } from "@/content/games";
import { gamesApi, isTemporary, type GameMe, type GameQuestion } from "@/lib/services/games";
import Question from "./Question";
import Result from "./Result";
import { useEvery } from "./useEvery";

export default function Quiz({ game, pictures }: { game: GameEvent; pictures: Record<string, string> }) {
  const event = game.slug;
  const [me, setMe] = useState<GameMe | null>(null);
  const [q, setQ] = useState<GameQuestion | null>(null);
  const [lost, setLost] = useState(false);
  const loading = useRef(false);
  // True when this page was open before the reveal, so its winners wait for the big screen.
  const early = useRef(false);
  if (me && me.status !== "revealed") early.current = true;

  const refresh = useCallback(async () => {
    try {
      setMe(await gamesApi.me(event));
      setLost(false);
    } catch (e) {
      setLost(true);
      throw e;
    }
  }, [event]);

  const over = me?.status === "ended" || me?.status === "revealed";
  const canPlay = !!me?.player && !me.player.done && (me.player.finished || me.status === "live");
  const showResult = !!me?.player && !q && (me.player.done || (over && !me.player.finished));
  // Checks in every three seconds until there is a question or a result on screen.
  useEvery(refresh, 3000, !q && !showResult);

  const load = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    try {
      for (let tries = 0; ; tries++) {
        try {
          const r = await gamesApi.next(event);
          setLost(false);
          if ("done" in r) {
            setQ(null);
            await refresh();
          } else setQ(r);
          return;
        } catch (e) {
          if (!isTemporary(e)) {
            setQ(null);
            await refresh().catch(() => {});
            return;
          }
          setLost(true);
          await new Promise((r) => setTimeout(r, Math.min(1000 * (tries + 1), 4000)));
        }
      }
    } finally {
      loading.current = false;
    }
  }, [event, refresh]);

  useEffect(() => {
    if (canPlay && !q) void load();
    // `me` is new after every check-in, so a failed load is tried again.
  }, [me, canPlay, q, load]);

  // The first picture is ready before the host presses Start.
  useEffect(() => {
    if (me?.player && !canPlay) new Image().src = Object.values(pictures)[0];
  }, [me?.player, canPlay, pictures]);

  const afterEnd = () => { setQ(null); void refresh().catch(() => {}); };
  if (q) return <Question key={q.id} event={event} q={q} pictures={pictures} onNext={load} onEnded={afterEnd} />;
  if (showResult) return <Result event={event} talk={game.talk} early={early.current} onGone={() => void refresh().catch(() => {})} />;

  return (
    <main className="flex min-h-dvh flex-col bg-cream px-5 py-6 text-ink">
      <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/logo-long5.svg" alt="TeenovateX" className="h-7 w-auto self-start" />
        {!me ? (
          <p role="status" className="mt-24">{lost ? "We can't reach the quiz. Trying again." : "Opening the quiz"}</p>
        ) : me.player ? (
          <div className="mt-20" role="status">
            {canPlay ? <p>{lost ? "Your connection is slow. Trying again." : "Getting your question"}</p> : (
              <>
                <h1 className="break-words text-[44px]">You&rsquo;re in, <em className="font-serif font-medium text-rose">{me.player.nickname}.</em></h1>
                <p className="mt-5 text-[17px] leading-[1.55]">Keep this page open. The first question will appear when the host starts.</p>
                <p className="mt-8 border-t border-ink pt-5 text-[16px] leading-[1.55]">Ten questions, 36 seconds each. The best answer earns the most, and answering sooner earns a little more. If two people tie, the one who finished first wins.</p>
              </>
            )}
          </div>
        ) : over ? (
          <div className="mt-20">
            <h1 className="text-[40px]">This quiz has <em className="font-serif font-medium text-rose">finished.</em></h1>
            <p className="mt-5 text-[17px]">Thank you for being here. See you at the next one.</p>
          </div>
        ) : (
          <Welcome game={game} open={me.status !== "closed"} onJoined={refresh} />
        )}
      </div>
    </main>
  );
}

function Welcome({ game, open, onJoined }: { game: GameEvent; open: boolean; onJoined: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Tells the big screen that someone is typing. Only a random id is sent, never the name.
  const phone = useRef("");
  const told = useRef(0);
  const change = (value: string) => {
    setName(value);
    if (!value || Date.now() - told.current < 2500) return;
    told.current = Date.now();
    phone.current ||= Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => b.toString(16).padStart(2, "0")).join("");
    void gamesApi.typing(game.slug, phone.current).catch(() => {});
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await gamesApi.join(game.slug, name);
      await onJoined();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };
  return (
    <div className="flex flex-1 flex-col pt-12">
      <p className="text-[15px] font-semibold">{game.talk}</p>
      <h1 className="mt-3 text-[46px]">{game.welcome[0]} <em className="font-serif font-medium text-rose">{game.welcome[1]}</em></h1>
      {open ? (
        <form onSubmit={submit} className="mt-10" noValidate>
          <label htmlFor="nickname" className="block text-[15px] font-semibold">Your nickname</label>
          <input
            id="nickname" value={name} onChange={(e) => change(e.target.value)} maxLength={16} autoComplete="off" autoCapitalize="words" spellCheck={false}
            aria-invalid={!!error} aria-describedby="nickname-help"
            className="mt-2 h-14 w-full border-b-2 border-ink bg-transparent text-[22px] font-medium outline-none focus:border-rose"
          />
          <p id="nickname-help" role={error ? "alert" : undefined} className={`mt-2 text-[14px] ${error ? "font-semibold text-rose" : "text-muted"}`}>
            {error || "2 to 16 characters. It may show on the big screen, so don't use your full name."}
          </p>
          <button type="submit" className="btn mt-6 w-full" disabled={busy || name.trim().length < 2}>{busy ? "Joining" : "Join the quiz"}</button>
        </form>
      ) : (
        <p role="status" className="mt-8 text-[17px] leading-[1.55]">The quiz is not open yet. Keep this page open and it will let you in.</p>
      )}
    </div>
  );
}
