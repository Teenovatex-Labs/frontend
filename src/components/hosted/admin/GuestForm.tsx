"use client";

import { useState, type FormEvent } from "react";
import { hostedAdminApi, type HostedGuest } from "@/lib/services";
import { Check, LineField } from "../Field";
import { useAct, useEvent } from "./shared";

export default function GuestForm({ guest, walkIn = false, onDone }: { guest?: HostedGuest; walkIn?: boolean; onDone: () => void }) {
  const { event: e } = useEvent();
  const act = useAct();
  const [f, setF] = useState({ full_name: guest?.full_name ?? "", email: guest?.email ?? "", guardian_name: guest?.guardian_name ?? "", guardian_email: guest?.guardian_email ?? "" });
  const [minor, setMinor] = useState(guest?.is_minor ?? true);
  const [invite, setInvite] = useState(false);
  const set = (k: keyof typeof f) => (ev: { target: { value: string } }) => setF((s) => ({ ...s, [k]: ev.target.value }));
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const person = { full_name: f.full_name, email: f.email, is_minor: minor, ...(minor && { guardian_name: f.guardian_name, guardian_email: f.guardian_email }) };
    act.mutate({ run: () => (guest ? hostedAdminApi.editGuest(e.id, guest.id, person) : hostedAdminApi.addGuest(e.id, { ...person, status: invite ? "invited" : "approved" })), done: guest ? "Saved." : invite ? "Invitation sent." : "Added. We're emailing the ticket." }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="space-y-6">
      <LineField label="Full name" required minLength={2} maxLength={100} value={f.full_name} onChange={set("full_name")} />
      <LineField label="Email" type="email" required value={f.email} onChange={set("email")} />
      <Check checked={minor} onChange={setMinor}>Under 18</Check>
      {minor && <><LineField label="Parent or guardian's name" required minLength={2} maxLength={100} value={f.guardian_name} onChange={set("guardian_name")} /><LineField label="Their email" type="email" required value={f.guardian_email} onChange={set("guardian_email")} hint={guest ? "If this changes, unsigned forms are sent to the new address and the old link stops working." : undefined} /></>}
      {!guest && !walkIn && <Check checked={invite} onChange={setInvite}>Ask them first<span className="block text-sm text-muted">They get an invitation to accept or turn down.</span></Check>}
      <button type="submit" className="btn disabled:opacity-60" disabled={act.isPending}>{act.isPending ? "Saving…" : guest ? "Save" : invite ? "Send invitation" : "Add guest"}</button>
    </form>
  );
}
