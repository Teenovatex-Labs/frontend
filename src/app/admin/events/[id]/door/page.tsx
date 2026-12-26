"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { hostedAdminApi, type CheckInResult } from "@/lib/services";
import { keys } from "@/lib/labs";
import { clock } from "@/lib/eventTime";
import Dialog from "@/components/ui/Dialog";
import GuestForm from "@/components/hosted/admin/GuestForm";
import { Empty, text, useAct, useEvent } from "@/components/hosted/admin/shared";

type Outcome = CheckInResult | { result: "error"; message: string };

// The day-of screen, made for a phone held in one hand: camera on top, the answer in large type, names below.
export default function DoorPage() {
  const { event: e, access } = useEvent();
  const qc = useQueryClient();
  const act = useAct();
  const [camera, setCamera] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [find, setFind] = useState("");
  const [walkIn, setWalkIn] = useState(false);
  const busy = useRef(false);
  const q = useQuery({ queryKey: keys.hosted("manage", e.id, "guests"), queryFn: () => hostedAdminApi.guests(e.id), refetchInterval: 15_000 });

  const check = useCallback(async (who: { code?: string; guest_id?: string; override?: boolean }) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const r = await hostedAdminApi.checkIn(e.id, who);
      setOutcome(r);
      navigator.vibrate?.(r.result === "in" ? 80 : [60, 60, 60]);
      void qc.invalidateQueries({ queryKey: ["hosted-events", "manage", e.id] });
    } catch (err) {
      setOutcome({ result: "error", message: err instanceof ApiError ? err.message : "No connection. Try again." });
      navigator.vibrate?.([60, 60, 60]);
    } finally {
      busy.current = false;
    }
  }, [e.id, qc]);
  const onCode = useCallback((code: string) => void check({ code }), [check]);

  const going = (q.data?.guests ?? []).filter((g) => g.status === "approved");
  const term = find.trim().toLowerCase();
  const rows = going.filter((g) => g.full_name.toLowerCase().includes(term)).sort((a, b) => Number(!!a.checked_in_at) - Number(!!b.checked_in_at) || a.full_name.localeCompare(b.full_name));

  return (
    <div className="grid grid-cols-1 gap-10 md:grid-cols-[360px_1fr]">
      <div>
        {camera ? <Scanner onCode={onCode} onStop={() => setCamera(false)} /> : <button className="btn w-full" onClick={() => { setOutcome(null); setCamera(true); }}>Scan tickets</button>}
        <div aria-live="assertive">{outcome && <Answer o={outcome} tz={e.timezone} onOverride={(id) => void check({ guest_id: id, override: true })} />}</div>
      </div>
      <div>
        <div className="flex items-end gap-5">
          <input type="search" aria-label="Find a guest by name" placeholder="Or find a name" value={find} onChange={(x) => setFind(x.target.value)} className="min-w-0 flex-1 border-b border-ink bg-transparent py-2 text-lg outline-none placeholder:text-muted focus:border-rose" />
          {access !== "checkin" && <button className={text} onClick={() => setWalkIn(true)}>Add walk-in</button>}
        </div>
        {q.isError ? <Empty>The list didn&rsquo;t load.</Empty> : q.data && !rows.length ? <Empty>{term ? "Nobody by that name." : "Nobody is confirmed yet."}</Empty> : (
          <ul>{rows.map((g) => (
            <li key={g.id} className="flex min-h-14 items-center justify-between gap-4 border-b border-line py-2">
              <span className={g.checked_in_at ? "text-muted" : "font-medium"}>{g.full_name}{!g.ready && !g.checked_in_at && <span className="block text-sm font-normal text-rose">Form not signed</span>}</span>
              {g.checked_in_at ? <span className="shrink-0 text-sm text-muted">{clock(g.checked_in_at, e.timezone)} <button className={`${text} ml-3`} onClick={() => act.mutate({ run: () => hostedAdminApi.undoCheckIn(e.id, g.id), done: "Undone." })}>Undo</button></span> : <button className={`${text} shrink-0 py-2 font-semibold`} onClick={() => void check({ guest_id: g.id })}>Check in</button>}
            </li>
          ))}</ul>
        )}
      </div>
      <Dialog open={walkIn} onClose={() => setWalkIn(false)} title="Add a walk-in"><GuestForm walkIn onDone={() => setWalkIn(false)} /></Dialog>
    </div>
  );
}

function Answer({ o, tz, onOverride }: { o: Outcome; tz: string; onOverride: (id: string) => void }) {
  if (o.result === "error") return <div className="mt-4 bg-rose p-5 text-cream"><p className="text-xl font-semibold leading-tight">{o.message}</p></div>;
  const g = o.guest;
  if (o.result === "unsigned") return <div className="mt-4 border-2 border-rose p-5"><p className="text-2xl font-semibold leading-tight">{g.full_name}</p><p className="mt-2 text-rose">Not signed: {g.unsigned.join(", ")}</p>{o.can_override ? <button className="btn btn-sm mt-4" onClick={() => onOverride(g.id)}>Let them in anyway</button> : <p className="mt-2 text-sm text-muted">Ask an organizer.</p>}</div>;
  return <div className={`mt-4 p-5 ${o.result === "in" ? "bg-yellow" : "bg-line"}`}><p className="text-[30px] font-semibold leading-tight tracking-[-0.03em]">{g.full_name}</p><p className="mt-1 font-serif text-xl italic">{o.result === "in" ? "Welcome in." : `Already in, since ${clock(g.checked_in_at!, tz)}.`}</p></div>;
}

function Scanner({ onCode, onStop }: { onCode: (code: string) => void; onStop: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer = 0;
    let live = true;
    let last = { code: "", at: 0 };
    (async () => {
      try {
        const [{ default: jsQR }, s] = await Promise.all([import("jsqr"), navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } } })]);
        if (!live) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        const v = video.current!;
        v.srcObject = s;
        await v.play();
        const canvas = document.createElement("canvas");
        const g = canvas.getContext("2d", { willReadFrequently: true })!;
        const look = () => {
          if (!live) return;
          if (v.videoWidth) {
            const scale = Math.min(1, 640 / v.videoWidth);
            canvas.width = v.videoWidth * scale; canvas.height = v.videoHeight * scale;
            g.drawImage(v, 0, 0, canvas.width, canvas.height);
            const hit = jsQR(g.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, { inversionAttempts: "dontInvert" });
            // The same ticket stays in view for a while; only read it again after a pause.
            if (hit?.data && (hit.data !== last.code || Date.now() - last.at > 4000)) { last = { code: hit.data, at: Date.now() }; onCode(hit.data.slice(0, 300)); }
          }
          timer = window.setTimeout(look, 160);
        };
        look();
      } catch (err) {
        if (live) setProblem(err instanceof DOMException && err.name === "NotAllowedError" ? "The camera is blocked. Allow it in your browser's settings, or find people by name." : "No camera found. Find people by name instead.");
      }
    })();
    return () => { live = false; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, [onCode]);
  return (
    <div>
      {problem ? <p role="alert" className="border border-rose p-5 text-sm text-rose">{problem}</p> : <video ref={video} muted playsInline aria-label="Ticket scanner" className="aspect-square w-full bg-ink object-cover" />}
      <button className={`${text} mt-3`} onClick={onStop}>Stop scanning</button>
    </div>
  );
}
