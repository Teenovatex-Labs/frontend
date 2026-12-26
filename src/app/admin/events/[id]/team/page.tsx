"use client";

import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { hostedAdminApi, type TeamMember } from "@/lib/services";
import { keys } from "@/lib/labs";
import Skeleton from "@/components/ui/Skeleton";
import { Check, LineField, LineSelect } from "@/components/hosted/Field";
import { Empty, text, useAct, useEvent } from "@/components/hosted/admin/shared";

const ROLES = [{ value: "cohost", label: "Event organizer" }, { value: "checkin", label: "Door only" }];

export default function TeamPage() {
  const { event: e } = useEvent();
  const act = useAct();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamMember["role"]>("cohost");
  const [listed, setListed] = useState(false);
  const q = useQuery({ queryKey: keys.hosted("manage", e.id, "team"), queryFn: () => hostedAdminApi.team(e.id) });
  const submit = (ev: FormEvent) => { ev.preventDefault(); act.mutate({ run: () => hostedAdminApi.addOrganizer(e.id, { email, role, listed }), done: "Added. We're emailing them a link." }, { onSuccess: () => { setEmail(""); setListed(false); } }); };
  return (
    <div className="grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.2fr]">
      <form onSubmit={submit} className="space-y-7">
        <LineField label="Their TeenovateX email" type="email" required value={email} onChange={(x) => setEmail(x.target.value)} />
        <LineSelect label="They can" value={role} onChange={(v) => setRole(v as TeamMember["role"])} options={ROLES} />
        <p className="text-sm text-muted">{role === "cohost" ? "Runs this event with you: guests, documents, emails and the door. They see this event only, and no other admin tools." : "Scans tickets and checks people in. They see names, never contact details."}</p>
        <Check checked={listed} onChange={setListed}>Name them as a host on the event page</Check>
        <button type="submit" className="btn disabled:opacity-60" disabled={act.isPending}>Add to team</button>
      </form>
      <div>{q.isPending ? <Skeleton className="h-24 w-full" /> : !q.data?.team.length ? <Empty>{q.isError ? "The team didn't load." : "Just the admins so far."}</Empty> : <ul className="border-t border-line">{q.data.team.map((t) => <li key={t.id} className="flex items-center justify-between gap-4 border-b border-line py-4"><span className="min-w-0"><span className="font-medium">{t.full_name}</span><span className="block truncate text-sm text-muted">{ROLES.find((r) => r.value === t.role)!.label}{t.listed ? ", shown as host" : ""} · {t.email}</span></span><button className={text} disabled={act.isPending} onClick={() => act.mutate({ run: () => hostedAdminApi.removeOrganizer(e.id, t.id), done: `${t.full_name} was removed.` })}>Remove</button></li>)}</ul>}</div>
    </div>
  );
}
