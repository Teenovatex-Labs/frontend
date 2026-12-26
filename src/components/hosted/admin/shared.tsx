"use client";

import { createContext, useContext } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import type { HostedEventDetail } from "@/lib/services";
import { useToast } from "@/components/ui/Toast";

export const EventContext = createContext<HostedEventDetail | null>(null);
export const useEvent = () => useContext(EventContext)!;

/** Runs a change, says how it went, and reloads everything about this event. */
export function useAct() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ run }: { run: () => Promise<unknown>; done?: string | ((r: unknown) => string) }) => run(),
    onSuccess: (r, { done }) => { if (done) toast.success(typeof done === "function" ? done(r) : done); void qc.invalidateQueries({ queryKey: ["hosted-events"] }); },
    onError: (e) => { toast.error(e instanceof ApiError ? e.message : "That didn't work. Check your connection and try again."); },
  });
}

export const text = "text-sm underline underline-offset-4 hover:text-rose disabled:opacity-50";

/** A quiet row of filters: plain words, the chosen one underlined. */
export function Words<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { id: T; label: string }[] }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {options.map((o) => <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={`min-h-9 border-b-2 ${value === o.id ? "border-ink font-semibold" : "border-transparent text-muted hover:text-ink"}`}>{o.label}</button>)}
    </div>
  );
}

export const Empty = ({ children }: { children: React.ReactNode }) => <p className="border-t border-line py-10 font-serif text-[22px] italic text-muted">{children}</p>;
