"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Dialog from "@/components/ui/Dialog";
import { brand } from "@/styles/tokens";

export type Adopted = { signature: string; initials: string };
export const initialsOf = (name: string) => name.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() ?? "").join("").slice(0, 4);

const INK = brand.ink;
/** Writes text in the brand's italic as a small transparent image. */
const write = (text: string) => {
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const font = `italic 500 64px ${getComputedStyle(document.documentElement).getPropertyValue("--font-playfair") || "Georgia"}, Georgia, serif`;
  g.font = font;
  c.width = Math.min(900, Math.ceil(g.measureText(text).width) + 40);
  c.height = 110;
  g.font = font;
  g.fillStyle = INK;
  g.textBaseline = "middle";
  g.fillText(text, 16, 55, c.width - 32);
  return c.toDataURL("image/png");
};

// Adopt a signature once; every signature and initials box is then filled with it.
export default function SignaturePad({ open, onClose, name, onAdopt }: { open: boolean; onClose: () => void; name: string; onAdopt: (a: Adopted) => void }) {
  const [mode, setMode] = useState<"type" | "draw">("type");
  const [text, setText] = useState(name);
  const [drawn, setDrawn] = useState(false);
  const pad = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => { if (open) { setText(name); setDrawn(false); } }, [open, name]);

  const point = (e: PointerEvent<HTMLCanvasElement>) => { const r = e.currentTarget.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 600, y: ((e.clientY - r.top) / r.height) * 200 }; };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!last.current) return;
    const p = point(e);
    const g = e.currentTarget.getContext("2d")!;
    g.strokeStyle = INK; g.lineWidth = 3.5; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(last.current.x, last.current.y); g.lineTo(p.x, p.y); g.stroke();
    last.current = p;
    setDrawn(true);
  };
  const clear = () => { pad.current?.getContext("2d")?.clearRect(0, 0, 600, 200); setDrawn(false); };
  const ready = mode === "type" ? text.trim().length > 1 : drawn;

  return (
    <Dialog open={open} onClose={onClose} title="Your signature">
      <div className="flex gap-5 text-sm font-medium" role="group" aria-label="How to sign">
        {(["type", "draw"] as const).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setDrawn(false); }} className={`border-b-2 pb-1 ${mode === m ? "border-ink" : "border-transparent text-muted"}`}>{m === "type" ? "Type it" : "Draw it"}</button>)}
      </div>
      {mode === "type" ? (
        <input aria-label="Type your full name" value={text} onChange={(e) => setText(e.target.value)} maxLength={60} className="mt-5 w-full border-b border-ink bg-transparent pb-2 pt-8 font-serif text-[34px] italic outline-none focus:border-rose" />
      ) : (
        <div className="relative mt-5 border-b border-ink">
          <canvas ref={pad} width={600} height={200} aria-label="Draw your signature here" className="block w-full touch-none" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = point(e); }} onPointerMove={move} onPointerUp={() => (last.current = null)} onPointerCancel={() => (last.current = null)} />
          {!drawn && <span className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted">Sign with your finger or mouse</span>}
          {drawn && <button type="button" onClick={clear} className="absolute right-0 top-0 text-sm underline underline-offset-4">Clear</button>}
        </div>
      )}
      <button type="button" className="btn mt-6 w-full disabled:opacity-60" disabled={!ready} onClick={() => onAdopt({ signature: mode === "type" ? write(text.trim()) : pad.current!.toDataURL("image/png"), initials: write(initialsOf(text.trim() || name)) })}>Use this signature</button>
    </Dialog>
  );
}
