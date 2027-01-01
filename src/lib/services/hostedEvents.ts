import { apiUrl, fetchFile, request } from "@/lib/api";
import { authed, json, write } from "./_util";

export type GuestStatus = "invited" | "pending" | "approved" | "waitlisted" | "declined" | "cancelled";
export type SignatureStatus = "sent" | "viewed" | "signed" | "declined" | "voided";
export type EventQuestion = { id: string; label: string; type: "text" | "long" | "select" | "multi" | "checkbox" | "phone" | "link"; hint?: string; required: boolean; options?: string[] };

export type PublicEvent = {
  slug: string; title: string; description: string; starts_at: string; ends_at: string | null; timezone: string;
  location: string | null; location_hidden: boolean; cover_url: string | null; status: "published" | "cancelled";
  audience: "global" | "teenovators"; going: number | null; attended: number | null; faces: string[]; spots_left: number | null; is_over: boolean; registration_open: boolean; approval_required: boolean; waitlist_all: boolean; waitlist_enabled: boolean;
  kind: "event" | "challenge"; challenge_brief?: string | null; challenge_images?: string[]; challenge_rules?: string | null; judging_criteria?: string | null; prizes?: string | null; submission_guide?: string | null; submission_deadline?: string | null; submission_mode?: "internal" | "external"; submission_link?: string | null; launch_locked?: boolean; require_repo?: boolean; require_demo?: boolean; allow_resubmission?: boolean; max_team_size?: number;
  questions?: EventQuestion[]; hosts?: { name: string; avatar_url: string | null }[];
};
export type RegisterInput = { full_name: string; email: string; is_minor: boolean; guardian_name?: string; guardian_email?: string; answers: Record<string, string>; show_name?: boolean; website?: string };
export type Ticket = {
  event: PublicEvent;
  questions: EventQuestion[];
  guest: { full_name: string; status: GuestStatus; code: string | null; checked_in_at: string | null; feedback_rating: number | null };
  documents: { title: string; required: boolean; status: SignatureStatus; by_guardian: boolean; signer_name: string; sign_token: string | null }[];
  challenge: { launch_code: string | null; launched_at: string | null; launch_prompt: string | null; submission: ChallengeSubmission | null } | null;
};
export type ChallengeSubmission = { id: string; title: string; description: string; project_url: string; repo_url: string | null; demo_url: string | null; proof: string; teammates: string[]; created_at: string; updated_at: string };
export type ChallengeSubmissionInput = Pick<ChallengeSubmission, "title" | "description" | "project_url" | "proof" | "teammates"> & { launch_code?: string; repo_url?: string; demo_url?: string };

export type FieldType = "signature" | "initials" | "name" | "date" | "text" | "checkbox";
export type DocField = { id: string; type: FieldType; page: number; x: number; y: number; w: number; h: number; label?: string; required: boolean };
export type Signing = {
  title: string; page_count: number; fields: DocField[]; signer_name: string; guest_name: string; for_self: boolean;
  status: SignatureStatus; signed_at: string | null; signed_name: string | null; today: string;
  event: { title: string; starts_at: string; timezone: string };
};
export type SignInput = { name: string; consent: true; signature: string; initials?: string; values: Record<string, string> };

export const hostedFileUrl = (path: string) => apiUrl(`/hosted-events/${path}`);

// The public site. Nobody signs in: a ticket or signing link is its own key.
export const eventSiteApi = {
  list: () => request<{ upcoming: PublicEvent[]; past: PublicEvent[] }>("/hosted-events"),
  get: (slug: string) => request<PublicEvent>(`/hosted-events/${encodeURIComponent(slug)}`),
  register: (slug: string, data: RegisterInput) => request<{ status: GuestStatus }>(`/hosted-events/${encodeURIComponent(slug)}/register`, { method: "POST", body: json(data) }, { activity: false }),
  ticket: (token: string) => request<Ticket>(`/hosted-events/ticket/${token}`),
  startChallenge: (token: string) => request<{ launch_code: string; launched_at: string }>(`/hosted-events/ticket/${token}/start`, { method: "POST" }, { activity: false }),
  submitChallenge: (token: string, data: ChallengeSubmissionInput) => request<{ submission: ChallengeSubmission }>(`/hosted-events/ticket/${token}/submission`, { method: "PUT", body: json(data) }, { activity: false }),
  reply: (token: string, going: boolean, answers: Record<string, string> = {}) => request<{ status: GuestStatus }>(`/hosted-events/ticket/${token}/reply`, { method: "POST", body: json({ going, answers }) }, { activity: false }),
  feedback: (token: string, data: { rating: number; text?: string }) => request<unknown>(`/hosted-events/ticket/${token}/feedback`, { method: "POST", body: json(data) }, { activity: false }),
  signing: (token: string) => request<Signing>(`/hosted-events/sign/${token}`),
  signingFile: (token: string) => fetchFile(`/hosted-events/sign/${token}/file`),
  sign: (token: string, data: SignInput) => request<unknown>(`/hosted-events/sign/${token}`, { method: "POST", body: json(data) }, { activity: false }),
  stopEmails: (token: string) => request<unknown>(`/hosted-events/stop/${token}`, { method: "POST" }, { activity: false }),
  declineSigning: (token: string, reason?: string) => request<unknown>(`/hosted-events/sign/${token}/decline`, { method: "POST", body: json({ reason }) }, { activity: false }),
};

export type HostedEvent = {
  id: string; slug: string; title: string; description: string; starts_at: string; ends_at: string | null; timezone: string; location: string | null;
  hide_location: boolean; cover_url: string | null; capacity: number | null; audience: "global" | "teenovators"; status: "draft" | "published" | "cancelled"; listed: boolean; registration_open: boolean;
  kind: "event" | "challenge"; challenge_brief: string | null; challenge_images: string[]; challenge_rules: string | null; judging_criteria: string | null; prizes: string | null; submission_guide: string | null; submission_link: string | null; submission_mode: "internal" | "external"; submission_deadline: string | null; launch_prompt: string | null; launch_locked: boolean; require_repo: boolean; require_demo: boolean; allow_resubmission: boolean; max_team_size: number;
  approval_required: boolean; waitlist_all: boolean; waitlist_enabled: boolean; questions: EventQuestion[]; auto_reminders: boolean; sign_reminder_days: number; feedback_email: boolean; show_guests: boolean; is_over: boolean;
};
export type HostedEventRow = Pick<HostedEvent, "id" | "slug" | "title" | "kind" | "starts_at" | "ends_at" | "submission_deadline" | "timezone" | "status" | "capacity" | "is_over"> & { going: number };
export type ManagedSubmission = ChallengeSubmission & { event_id: string; guest: { full_name: string; email: string; status: GuestStatus; launched_at: string | null }; is_teenovator: boolean; team_members: { email: string; is_teenovator: boolean }[] };
export type EventAccess = "staff" | "cohost" | "checkin";
export type HostedEventDetail = {
  event: HostedEvent; access: EventAccess; required_documents: number;
  counts: Record<GuestStatus | "checked_in" | "unsigned", number>;
  feedback: { average: number | null; count: number };
};
/** Contact details and answers are missing for people who only have door access. */
export type HostedGuest = {
  id: string; full_name: string; status: GuestStatus; is_minor: boolean; checked_in_at: string | null; ready: boolean; unsigned: string[];
  is_teenovator?: boolean; email?: string; guardian_name?: string | null; guardian_email?: string | null; answers?: Record<string, string>; code?: string; created_at?: string;
  feedback_rating?: number | null; feedback_text?: string | null; documents?: { signature_id: string; title: string; status: SignatureStatus }[];
};
export type CheckInResult = { result: "in" | "already" | "unsigned"; can_override?: boolean; guest: HostedGuest };
export type EventDoc = { id: string; title: string; signer: "guest" | "guardian_if_minor"; required: boolean; fields: DocField[]; page_count: number; sent_at: string | null };
export type EventDocSignature = {
  id: string; signer_name: string; signer_email: string; status: SignatureStatus; sent_at: string; viewed_at: string | null; signed_at: string | null; signed_name: string | null;
  decline_reason: string | null; reminded_at: string | null; guest: { id: string; full_name: string; status: GuestStatus };
};
export type Audience = "past" | "checked_in" | "all" | "approved" | "pending" | "waitlisted" | "unsigned" | "guardians" | "organizers";
export type Campaign = { id: string; audience: Audience; subject: string; body: string; next_send_at: string; repeat_days: number | null; repeat_until: string | null; runs: number; status: "scheduled" | "done" | "cancelled"; sent: number; failed: number; total: number };
export type CampaignInput = { audience: Audience; subject: string; body: string; send_at?: string; repeat_days?: number; repeat_until?: string; test?: boolean; test_to?: string };
export type EventPerson = Person & { first_seen: string; last_seen: string; events: number; visits: number; opted_out: boolean };
export type TeamMember = { id: string; full_name: string; username: string; email: string; avatar_url: string | null; role: "cohost" | "checkin"; listed: boolean };

const at = (id: string, rest = "") => `/hosted-events/manage/${id}${rest}`;
const send = <T = unknown>(path: string, method: string, data?: unknown) => request<T>(path, { method, ...(data !== undefined && { body: json(data) }) }, write());
const upload = <T>(path: string, name: string, file: File, activity: string) => { const form = new FormData(); form.append(name, file); return request<T>(path, { method: "POST", body: form }, write(activity)); };

export type Person = { full_name: string; email: string; is_minor: boolean; guardian_name?: string; guardian_email?: string };

// The control side, used by Admin > Events.
export const hostedAdminApi = {
  list: () => request<{ can_create: boolean; events: HostedEventRow[] }>("/hosted-events/manage", {}, authed),
  create: (data: { title: string; starts_at: string; location?: string; kind?: "event" | "challenge" }) => send<HostedEvent>("/hosted-events/manage", "POST", data),
  people: () => request<{ people: EventPerson[] }>("/hosted-events/manage/people", {}, authed),
  messagePeople: (data: { emails?: string[]; subject: string; body: string; test?: boolean; test_to?: string }) => send<{ sent: number; skipped: number; to?: string }>("/hosted-events/manage/people/message", "POST", data),
  forgetPerson: (email: string) => send(`/hosted-events/manage/people/${encodeURIComponent(email)}`, "DELETE"),
  get: (id: string) => request<HostedEventDetail>(at(id), {}, authed),
  update: (id: string, data: Partial<HostedEvent> & { notify?: boolean; confirm_live_conversion?: boolean }) => send<HostedEvent>(at(id), "PATCH", data),
  remove: (id: string) => send(at(id), "DELETE"),
  duplicate: (id: string) => send<HostedEvent>(at(id, "/duplicate"), "POST"),
  cover: (id: string, file: File) => upload<{ cover_url: string }>(at(id, "/cover"), "cover", file, "Uploading the cover"),
  challengeImage: (id: string, file: File) => upload<{ images: string[] }>(at(id, "/challenge-images"), "image", file, "Uploading a challenge picture"),
  removeChallengeImage: (id: string, index: number) => send<{ images: string[] }>(at(id, `/challenge-images/${index}`), "DELETE"),

  guests: (id: string) => request<{ guests: HostedGuest[] }>(at(id, "/guests"), {}, authed),
  submissions: (id: string) => request<{ submissions: ManagedSubmission[] }>(at(id, "/submissions"), {}, authed),
  addGuest: (id: string, data: Person & { status: "approved" | "invited" }) => send(at(id, "/guests"), "POST", data),
  setStatus: (id: string, ids: string[], status: "approved" | "declined" | "waitlisted" | "cancelled") => send<{ changed: number; promoted: number }>(at(id, "/guests"), "PATCH", { ids, status }),
  editGuest: (id: string, guestId: string, data: Person) => send(at(id, `/guests/${guestId}`), "PATCH", data),
  resendTicket: (id: string, guestId: string) => send(at(id, `/guests/${guestId}/resend`), "POST"),
  removeGuest: (id: string, guestId: string) => send(at(id, `/guests/${guestId}`), "DELETE"),
  checkIn: (id: string, data: { code?: string; guest_id?: string; override?: boolean }) => send<CheckInResult>(at(id, "/check-in"), "POST", data),
  undoCheckIn: (id: string, guestId: string) => send(at(id, `/check-in/${guestId}`), "DELETE"),

  team: (id: string) => request<{ team: TeamMember[] }>(at(id, "/team"), {}, authed),
  addOrganizer: (id: string, data: { email: string; role: TeamMember["role"]; listed: boolean }) => send(at(id, "/team"), "POST", data),
  removeOrganizer: (id: string, userId: string) => send(at(id, `/team/${userId}`), "DELETE"),

  emails: (id: string) => request<{ campaigns: Campaign[]; mail: { sent: number; waiting: number; failed: number } }>(at(id, "/emails"), {}, authed),
  audience: (id: string, audience: Audience) => request<{ count: number }>(at(id, `/emails/audience?audience=${audience}`), {}, authed),
  retryEmails: (id: string) => send<{ retried: number }>(at(id, "/emails/retry"), "POST"),
  sendEmail: (id: string, data: CampaignInput) => send<{ to?: string }>(at(id, "/emails"), "POST", data),
  cancelEmail: (id: string, campaignId: string) => send(at(id, `/emails/${campaignId}`), "DELETE"),

  documents: (id: string) => request<{ documents: (EventDoc & { total: number; signed: number })[] }>(at(id, "/documents"), {}, authed),
  addDocument: (id: string, file: File) => upload<EventDoc>(at(id, "/documents"), "file", file, "Uploading the document"),
  document: (id: string, docId: string) => request<EventDoc & { signatures: EventDocSignature[] }>(at(id, `/documents/${docId}`), {}, authed),
  documentFile: (id: string, docId: string) => fetchFile(at(id, `/documents/${docId}/file`), { auth: true }),
  updateDocument: (id: string, docId: string, data: Partial<Pick<EventDoc, "title" | "signer" | "required" | "fields">>) => send<EventDoc>(at(id, `/documents/${docId}`), "PATCH", data),
  sendDocument: (id: string, docId: string) => send<{ sent: number; missing: string[] }>(at(id, `/documents/${docId}/send`), "POST"),
  removeDocument: (id: string, docId: string) => send(at(id, `/documents/${docId}`), "DELETE"),
  signedFile: (id: string, signatureId: string) => fetchFile(at(id, `/signatures/${signatureId}/file`), { auth: true }),
  remind: (id: string, signatureId: string) => send(at(id, `/signatures/${signatureId}/remind`), "POST"),
  signLink: (id: string, signatureId: string) => send<{ token: string }>(at(id, `/signatures/${signatureId}/link`), "POST"),
  voidSignature: (id: string, signatureId: string) => send(at(id, `/signatures/${signatureId}/void`), "POST"),
};

export type SessionSlot = {id:string; title:string; starts_at:string; ends_at:string; capacity:number; kind:string};
export type Journal = {attempt:string; turning_point:string; fallback:string; help:string; reply:string; updated_at:string};
export type HostProgram = {
  slots:(SessionSlot & {bookings:{guest:{full_name:string}}[]})[];
  journals:(Journal & {guest_id:string;guest:{full_name:string};assigned:boolean})[];
  entries:{id:string;version:string;mine:"locked"|"recused"|null;ratings:number[][];recusals:number}[];
};
export type TicketProgram = {slots:(SessionSlot & {remaining:number; joined:boolean})[];journal:Journal|null};
export const programApi = {
  host:(id:string,data?:object)=>data?send<HostProgram>(at(id,"/program"),"POST",data):request<HostProgram>(at(id,"/program"),{},authed),
  ticket:(token:string,data?:object)=>request<TicketProgram>(`/hosted-events/ticket/${token}/program`,data?{method:"POST",body:json(data)}:{},{activity:false})
};
