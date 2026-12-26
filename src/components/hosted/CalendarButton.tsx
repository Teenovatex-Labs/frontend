import { hostedFileUrl } from "@/lib/services";
import { calendarUrl } from "@/lib/eventTime";

type Dated = { title: string; starts_at: string; ends_at: string | null; location: string | null };

/** `file` is the API path of the event's calendar file: a ticket's own (with the address) or the public one. */
export default function CalendarButton({ event, file, className = "" }: { event: Dated; file: string; className?: string }) {
  const row = "block px-5 py-3.5 text-sm font-medium hover:bg-yellow focus-visible:bg-yellow";
  return (
    <details className={`group relative inline-block ${className}`}>
      <summary className="btn-secondary btn-sm cursor-pointer list-none [&::-webkit-details-marker]:hidden">Add to calendar <span aria-hidden="true" className="transition-transform group-open:rotate-180">↓</span></summary>
      <div className="absolute left-0 top-full z-30 mt-2 w-60 divide-y divide-line border border-ink bg-white">
        <a className={row} href={calendarUrl(event)} target="_blank" rel="noopener noreferrer">Google Calendar</a>
        <a className={row} href={hostedFileUrl(file)}>Apple Calendar</a>
        <a className={row} href={hostedFileUrl(file)}>Outlook</a>
      </div>
    </details>
  );
}
