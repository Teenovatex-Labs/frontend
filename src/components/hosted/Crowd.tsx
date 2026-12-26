import type { PublicEvent } from "@/lib/services";

const TINT = ["bg-pink", "bg-yellow", "bg-line", "bg-pink/50", "bg-yellow/60"];

// Who is coming: initials of the guests who agreed to be shown, then a count of everyone.
export default function Crowd({ event: e, compact = false }: { event: PublicEvent; compact?: boolean }) {
  const total = e.is_over ? e.attended || e.going : e.going;
  if (!total) return null;
  const names = e.faces.slice(0, 2);
  const others = total - names.length;
  const verb = e.is_over ? "came" : "going";
  return (
    <div className="flex items-center gap-3 text-sm">
      {e.faces.length > 0 && (
        <span className="flex -space-x-2" aria-hidden="true">
          {e.faces.map((n, i) => <span key={i} className={`grid h-8 w-8 place-items-center rounded-full border border-ink text-[11px] font-semibold ${TINT[i % TINT.length]}`}>{n.split(" ").map((w) => w[0]).join("")}</span>)}
        </span>
      )}
      <span>{compact || names.length === 0 ? `${total} ${verb}` : `${names.join(", ")}${others > 0 ? ` and ${others} ${others === 1 ? "other" : "others"}` : ""} ${verb}`}</span>
    </div>
  );
}
