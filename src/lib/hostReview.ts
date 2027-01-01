export type GuestSlice = "all" | "members" | "review" | "arrived" | "expected";
type Guest = { status: string; is_teenovator?: boolean; checked_in_at?: string | null };
export function matchesGuest(g: Guest, slice: GuestSlice) {
  switch (slice) {
    case "members": return g.is_teenovator === true;
    case "review": return !g.is_teenovator && ["approved", "pending", "invited", "waitlisted"].includes(g.status);
    case "arrived": return g.status === "approved" && !!g.checked_in_at;
    case "expected": return g.status === "approved" && !g.checked_in_at;
    case "all": return true;
  }
}

export const criteria = ["Originality", "Execution", "Clarity"] as const;
export function score(values: number[]) {
  return values.length === criteria.length && values.every(v => Number.isInteger(v) && v >= 1 && v <= 5)
    ? values.reduce((a,b) => a+b,0) : null;
}

export function agenda(start: string, count: number, minutes: number, transition: number) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || ![count,minutes,transition].every(Number.isInteger)
      || count < 1 || count > 10000 || minutes < 1 || minutes > 120 || transition < 0 || transition > 60) return [];
  const [h,m] = start.split(":").map(Number);
  const fmt = (t: number) => [Math.floor(t/60)%24,t%60].map(v=>String(v).padStart(2,"0")).join(":")
    + (t >= 1440 ? " (+" + Math.floor(t/1440) + "d)" : "");
  return Array.from({length:count},(_,i)=>{
    const t = h*60 + m + i*(minutes+transition);
    return fmt(t) + "–" + fmt(t+minutes);
  });
}

type Entry = {title:string; description:string; proof:string; project_url:string; repo_url:string; demo_url:string; teammates:string};
export function entryChecks(entry: Entry, options: {require_repo?: boolean; require_demo?: boolean; max_team_size?:number}) {
  const problems: string[] = [];
  if(entry.title.trim().length < 3) problems.push("Give your project a title of at least 3 characters.");
  if(entry.description.trim().length < 20) problems.push("Describe your project in at least 20 characters.");
  if(entry.proof.trim().length < 5) problems.push("Include your proof or build notes.");
  for (const [label,value,required] of [["Project",entry.project_url,true],["Repository",entry.repo_url,options.require_repo],["Demo",entry.demo_url,options.require_demo]] as const) {
    if(!required && !value) continue;
    if(!value.trim().startsWith("https://") || !URL.canParse(value.trim()) || value.trim().length > 2000)
      problems.push(label+" needs a valid HTTPS link.");
  }
  const team = entry.teammates.toLowerCase().split(/[\s,;]+/).filter(Boolean);
  if(team.length >= (options.max_team_size ?? 1)) problems.push("Check the team size, including yourself.");
  if(new Set(team).size !== team.length) problems.push("Remove duplicate teammates.");
  if(team.some(email=>!/^\S+@[^@\s]+\.\S+$/.test(email))) problems.push("Check your teammates’ email addresses.");
  return problems;
}

export function guestStats(guests: (Guest & {created_at?:string; feedback_rating?:number|null})[], zone:string) {
  const days = new Map<string,number>();
  const fmt = new Intl.DateTimeFormat("sv-SE",{timeZone:zone});
  let approved=0, arrived=0, ratings=0, sum=0;
  for (const g of guests) {
    if(g.status==="approved") approved++;
    if(matchesGuest(g,"arrived")) arrived++;
    if(g.feedback_rating!=null) {ratings++;sum+=g.feedback_rating;}
    if(g.created_at && Number.isFinite(Date.parse(g.created_at))) {
      const day = fmt.format(new Date(g.created_at));
      days.set(day,(days.get(day)??0)+1);
    }
  }
  return {days:[...days].sort(([a],[b])=>a.localeCompare(b)), approved, arrived, ratings,
    average:ratings ? (sum/ratings).toFixed(1):"—", attendance:approved ? Math.round(100*arrived/approved)+"%":"—"};
}

export function membershipSummary(guests: Guest[]) {
  const review = guests.filter(g => matchesGuest(g, "review"));
  return ["approved", "pending", "invited", "waitlisted"].map(status => ({
    status, count: review.filter(g => g.status === status).length
  })).filter(row => row.count);
}

export function rehearsal(f: { audience:string; kind:string; hide_location:boolean; submission_deadline:string; starts:string; launch_locked:boolean; submission_mode:string }, at:string) {
  const approved = f.kind !== "challenge" ? "Ticket available"
    : !f.submission_deadline ? "Missing deadline"
    : at >= f.submission_deadline ? "Entries closed"
    : f.launch_locked && at < f.starts ? "Waiting for launch"
    : (f.launch_locked ? "Unlock prompt → " : "") + (f.submission_mode === "external" ? "External form" : "Ticket submission");
  return [
    ["Approved member", approved],
    ["Pending or waitlisted", f.hide_location ? "No ticket or private location" : "No ticket yet"],
    ["Approved with unsigned forms", approved + " · Check required forms at the door"],
    ["Nonmember applying", f.audience === "teenovators" ? "Membership required" : "Passes membership check"]
  ];
}

export function draftFields(f: Entry) {
  return {title:f.title, description:f.description, project_url:f.project_url, repo_url:f.repo_url, demo_url:f.demo_url};
}
export type Snapshot = {at:number; fields:ReturnType<typeof draftFields>};
export function readHistory(raw:string|null): Snapshot[] {
  try {
    const items = JSON.parse(raw || "[]");
    if (!Array.isArray(items)) return [];
    return items.slice(0,3).filter(item => Number.isFinite(item?.at) && item.fields &&
      Object.values(draftFields(item.fields)).every(v => typeof v === "string"))
      .map(item => ({at:item.at, fields:draftFields(item.fields)}));
  } catch { return []; }
}

export function reminder(slug:string, milestone:"launch"|"deadline", iso:string) {
  const stamp = (d:Date) => d.toISOString().replace(/[-:]|\.\d{3}/g,"");
  const time = stamp(new Date(iso));
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//TeenovateX//Challenges//EN","BEGIN:VEVENT",
    "UID:"+encodeURIComponent(slug)+"-"+milestone+"@events.teenovatex.org",
    "DTSTAMP:"+stamp(new Date()),"DTSTART:"+time,
    "SUMMARY:Challenge "+milestone+" - "+slug.replace(/[^a-zA-Z0-9_-]/g," ").slice(0,42),
    "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Challenge "+milestone+" in one hour","TRIGGER:-PT1H",
    "END:VALARM","END:VEVENT","END:VCALENDAR",""].join("\r\n");
}
