// Events happen in one place, so their times are always shown in the event's own time zone.
const part = (iso: string, timeZone: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...o, timeZone }).format(new Date(iso));

export const dayNumber = (iso: string, tz: string) => part(iso, tz, { day: "numeric" });
export const monthName = (iso: string, tz: string, month: "long" | "short" = "long") => part(iso, tz, { month });
export const weekday = (iso: string, tz: string) => part(iso, tz, { weekday: "long" });
export const clock = (iso: string, tz: string) => part(iso, tz, { hour: "numeric", minute: "2-digit", hour12: true });
export const stamp = (iso: string, tz: string) => part(iso, tz, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
export const span = (e: { starts_at: string; ends_at: string | null; timezone: string }) => {
  if (!e.ends_at) return clock(e.starts_at, e.timezone);
  const sameDay = part(e.starts_at, e.timezone, { dateStyle: "short" }) === part(e.ends_at, e.timezone, { dateStyle: "short" });
  return `${clock(e.starts_at, e.timezone)} to ${sameDay ? clock(e.ends_at, e.timezone) : stamp(e.ends_at, e.timezone)}`;
};

/** What a datetime-local input shows for this instant, in the event's time zone. */
export const toLocalInput = (iso: string, timeZone: string) => new Intl.DateTimeFormat("sv-SE", { timeZone, dateStyle: "short", timeStyle: "short" }).format(new Date(iso)).replace(" ", "T");

/** The reverse: reads "2027-01-28T10:00" as a time in the event's zone. */
export const fromLocalInput = (value: string, timeZone: string) => {
  const guess = new Date(`${value}:00Z`).getTime();
  const seen = new Date(`${toLocalInput(new Date(guess).toISOString(), timeZone)}:00Z`).getTime();
  return new Date(guess - (seen - guess)).toISOString();
};

/** Google Calendar link, which needs no file download on a phone. */
export const calendarUrl = (e: { title: string; starts_at: string; ends_at: string | null; location: string | null }) => {
  const f = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const start = new Date(e.starts_at);
  const end = e.ends_at ? new Date(e.ends_at) : new Date(start.getTime() + 3 * 3_600_000);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${f(start)}/${f(end)}`, ...(e.location && { location: e.location }) })}`;
};
