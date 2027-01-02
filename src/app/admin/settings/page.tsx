"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { timeAgo } from "@/lib/labs";
import { settingProblem, settingsAdminApi, type SettingItem, type SettingKey, type SettingValues } from "@/lib/services/settings-admin";
import { settingsAdminKeys } from "@/lib/keys/settings-admin";
import FormField from "@/components/FormField";
import TextAreaField from "@/components/ui/TextAreaField";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";

// Admin > Settings: the workspace-wide values from the settings API (backend docs/api/settings-admin.md).
// Each setting saves on its own (the API changes one at a time, and each change is audited). Admins only:
// the menu entry needs settings.manage, and SurfaceGate shows the no-access screen to anyone else.

const SAFEGUARDING_DOCS = "https://github.com/Teenovatex-Labs/backend/blob/main/docs/SAFEGUARDING.md";
const SAFEGUARDING_ROLES_DOCS = "https://github.com/Teenovatex-Labs/backend/blob/main/docs/SAFEGUARDING-ROLES.md";

const SECTIONS = [
  { id: "general", label: "General" },
  { id: "announcements", label: "Announcements" },
  { id: "members", label: "Members" },
  { id: "partners", label: "Partners" },
  { id: "safety", label: "Safety" },
] as const;

export default function SettingsPage() {
  const settings = useQuery({ queryKey: settingsAdminKeys.settings, queryFn: settingsAdminApi.list });
  const byKey = Object.fromEntries((settings.data?.items ?? []).map((s) => [s.key, s])) as Partial<{ [K in SettingKey]: SettingItem<K> }>;

  return (
    <div className="space-y-8 md:space-y-10">
      <div>
        <p className="eyebrow text-console-600">Team workspace / Settings</p>
        <h1 className="mt-3 text-[36px] tracking-[-0.055em] md:text-[52px]">Settings<span className="text-console-lime-deep">.</span></h1>
        <p className="mt-3 max-w-[620px] text-sm text-console-650">Workspace-wide defaults for announcements, members and partners. Each setting saves on its own.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[170px_minmax(0,1fr)_260px] lg:gap-8">
        <nav aria-label="Settings sections" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:sticky lg:top-24 lg:mx-0 lg:block lg:space-y-0.5 lg:self-start lg:overflow-visible lg:px-0">
          <p className="hidden px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.17em] text-console-500 lg:block">On this page</p>
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="shrink-0 whitespace-nowrap rounded-[9px] border border-console-150 bg-white px-3 py-2 text-[13px] font-medium text-console-700 transition-colors hover:bg-console-100 lg:block lg:border-transparent lg:bg-transparent">
              {s.label}
            </a>
          ))}
        </nav>

        <div className="min-w-0 space-y-6">
          {settings.isPending ? (
            <>
              <Skeleton className="h-56 w-full" />
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-40 w-full" />
            </>
          ) : settings.isError ? (
            <EmptyState title="That didn't load." animated={false}>Try again in a moment. If it keeps happening, tell the team.</EmptyState>
          ) : (
            <>
              <Section id="general" title="General" description="What everyone sees across the site.">
                {byKey.maintenance_banner && (
                  <SettingRow item={byKey.maintenance_banner} label="Maintenance banner" field="Banner text" help="A short notice shown across the site, for example before planned downtime. Leave it empty for no banner." kind="text" />
                )}
              </Section>

              <Section id="announcements" title="Announcements" description="Defaults for new announcements.">
                {byKey.announcement_default_expiry_days && (
                  <SettingRow item={byKey.announcement_default_expiry_days} label="Default length" field="Days" help="How long a new announcement stays up unless you pick another end date." kind="days" min={1} max={365} />
                )}
              </Section>

              <Section id="members" title="Members" description="Onboarding and inactivity.">
                {byKey.whatsapp_invite_url && (
                  <SettingRow item={byKey.whatsapp_invite_url} label="WhatsApp community invite" field="Invite link" help="The invite link new members get during onboarding. Leave it empty if there's no group to join." kind="url" placeholder="https://chat.whatsapp.com/…" />
                )}
                {byKey.inactive_review_days && (
                  <SettingRow item={byKey.inactive_review_days} label="Inactivity review window" field="Days" help="How long a member under inactivity review has to respond before a decision." kind="days" min={1} max={365} />
                )}
              </Section>

              <Section id="partners" title="Partners" description="What partner organisations can see.">
                {byKey.partner_min_cohort_size && (
                  <SettingRow item={byKey.partner_min_cohort_size} label="Minimum group size" field="Members" help="Partners only see counts for groups of at least this many members, so nobody can be singled out. It can't go below 10." kind="count" min={10} max={1000} />
                )}
              </Section>
            </>
          )}

          <Section id="safety" title="Safety" description="How members are protected. These are fixed on the server and can't be changed here." badge="Read-only">
            <div className="grid gap-4 md:grid-cols-2">
              <SafetyCard title="Age gate">
                Members must be <strong className="font-semibold text-ink">13 or older</strong> to join. Applicants under 16 need a parent or guardian to confirm by email before their account is activated.
              </SafetyCard>
              <SafetyCard title="Content filter">
                Everything members publish (posts, comments, labs, messages, challenge entries and profiles) is checked first. It blocks personal details like phone numbers and addresses, requests to move the chat to another app, and harsh language. New accounts can post links after 3 days. If someone writes something that suggests self-harm, they&rsquo;re shown support and a moderator is alerted.
              </SafetyCard>
            </div>
            <p className="text-xs text-console-650">
              Read the policies:{" "}
              <a href={SAFEGUARDING_DOCS} target="_blank" rel="noreferrer" className="font-semibold text-console-750 underline underline-offset-4 hover:text-rose">Safeguarding</a>
              {" · "}
              <a href={SAFEGUARDING_ROLES_DOCS} target="_blank" rel="noreferrer" className="font-semibold text-console-750 underline underline-offset-4 hover:text-rose">Tutors and partners</a>
            </p>
          </Section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[14px] border border-console-150 bg-white p-5">
            <p className="text-xs font-semibold text-console-650">Who can change these</p>
            <p className="mt-2 text-sm">Admins only. Moderators don&rsquo;t see this page.</p>
            <p className="mt-4 text-xs font-semibold text-console-650">When changes apply</p>
            <p className="mt-2 text-sm">Within about 30 seconds of saving.</p>
          </div>
          <div className="rounded-[14px] border border-console-lime-muted bg-console-lime-soft p-5">
            <p className="text-xs font-semibold text-console-700">Every change is recorded</p>
            <p className="mt-2 text-sm">The audit log keeps who changed what, with the old and new value.</p>
            <Link href="/admin/audit" className="mt-3 inline-block text-xs font-semibold text-console-750 underline underline-offset-4 hover:text-rose">Open the audit log ↗</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Section({ id, title, description, badge, children }: { id: string; title: string; description: string; badge?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28 rounded-[14px] border border-console-150 bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id={`${id}-title`} className="text-[20px] tracking-[-0.03em]">{title}</h2>
        {badge && <span className="rounded-[5px] bg-console-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-console-650">{badge}</span>}
      </div>
      <p className="mt-1 text-sm text-console-650">{description}</p>
      <div className="mt-5 space-y-6 divide-console-150">{children}</div>
    </section>
  );
}

function SafetyCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-[11px] border border-console-150 bg-console-50 p-4">
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1.5 text-sm leading-6 text-console-650">{children}</p>
    </div>
  );
}

type RowProps<K extends SettingKey> = {
  item: SettingItem<K>;
  /** The setting's name, shown as the row title. */
  label: string;
  /** The field's own short label ("Days", "Invite link"). */
  field: string;
  help: string;
  kind: "days" | "count" | "text" | "url";
  min?: number;
  max?: number;
  placeholder?: string;
};

/** One setting with its own Save button and a "last changed" line. */
function SettingRow<K extends SettingKey>({ item, label, field, help, kind, min, max, placeholder }: RowProps<K>) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const saved = String(item.value);
  const [draft, setDraft] = useState(saved);
  const [error, setError] = useState<string | undefined>();
  useEffect(() => setDraft(saved), [saved]);

  const numeric = kind === "days" || kind === "count";
  const parsed = (numeric ? Number(draft) : draft) as SettingValues[K];
  const dirty = draft !== saved;

  const save = useMutation({
    mutationFn: () => settingsAdminApi.update(item.key, parsed),
    onSuccess: (next) => {
      qc.setQueryData<{ items: SettingItem[] }>(settingsAdminKeys.settings, (old) => old && { items: old.items.map((s) => (s.key === next.key ? next : s)) });
      setError(undefined);
      toast.success(`${label} saved.`);
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : "That didn't save. Try again."),
  });

  const submit = () => {
    if (numeric && draft.trim() === "") return setError("Enter a number.");
    const problem = settingProblem(item.key, parsed);
    if (problem) return setError(problem);
    save.mutate();
  };

  const id = `setting-${item.key}`;
  const meta = item.updated_at
    ? `Last changed ${timeAgo(item.updated_at)}${item.updated_by && item.updated_by === user?.id ? " by you" : ""}`
    : "Using the default";

  return (
    <form
      noValidate
      onSubmit={(e) => { e.preventDefault(); submit(); }}
      className="border-t border-console-150 pt-5 first:border-t-0 first:pt-0"
    >
      <div>
        <h3 className="text-sm font-semibold tracking-normal">{label}</h3>
        <p id={`${id}-help`} className="mt-1 text-sm leading-6 text-console-650">{help}</p>
      </div>
      <div className={`mt-3 min-w-0 ${numeric ? "max-w-[220px]" : ""}`}>
        {kind === "text" ? (
          <TextAreaField id={id} name={item.key} label={field} aria-describedby={`${id}-help`} rows={3} maxLength={500} value={draft} error={error} placeholder="No banner" onChange={(e) => { setDraft(e.target.value); setError(undefined); }} />
        ) : (
          <FormField
            id={id}
            name={item.key}
            label={field}
            aria-describedby={`${id}-help`}
            type={numeric ? "number" : "url"}
            inputMode={numeric ? "numeric" : "url"}
            min={min}
            max={max}
            step={numeric ? 1 : undefined}
            placeholder={placeholder}
            value={draft}
            error={error}
            onChange={(e) => { setDraft(e.target.value); setError(undefined); }}
          />
        )}
      </div>
      {/* The field's error bubble floats below it; leave room so it never covers the buttons. */}
      <div className={`flex flex-wrap items-center justify-between gap-3 ${error ? "mt-[72px] sm:mt-14" : "mt-3"}`}>
          <p className="text-xs text-console-600">{dirty ? "Not saved yet" : meta}</p>
          <div className="flex gap-2">
            {dirty && <Button variant="secondary" size="sm" onClick={() => { setDraft(saved); setError(undefined); }}>Undo</Button>}
            <Button type="submit" variant="secondary" size="sm" disabled={!dirty} loading={save.isPending} loadingLabel="Saving…">Save</Button>
          </div>
      </div>
    </form>
  );
}
