"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { LineField } from "../Field";
import { text, useAct } from "./shared";

/** Sends one copy of the email being written, to yourself or to someone checking it for you. */
export default function TestSend({ ready, send }: { ready: boolean; send: (to?: string) => Promise<unknown> }) {
  const { user } = useAuth();
  const act = useAct();
  const [to, setTo] = useState(user?.email ?? "");
  const valid = /^\S+@\S+\.\S+$/.test(to.trim());
  return (
    <div className="flex flex-wrap items-end gap-x-5 gap-y-2 border-t border-line pt-6">
      <LineField label="Try it first: send a test to" type="email" value={to} onChange={(e) => setTo(e.target.value)} className="min-w-[220px] flex-1" />
      <button type="button" className={`${text} min-h-11`} disabled={!ready || !valid || act.isPending} onClick={() => act.mutate({ run: () => send(to.trim()), done: `Test sent to ${to.trim()}.` })}>Send test</button>
      {!ready && <p className="w-full text-xs text-muted">Write a subject and message first.</p>}
    </div>
  );
}
