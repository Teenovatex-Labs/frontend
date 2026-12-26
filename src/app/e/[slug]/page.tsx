import type { Metadata } from "next";
import type { PublicEvent } from "@/lib/services";
import EventView from "@/components/hosted/EventView";

type Props = { params: Promise<{ slug: string }> };
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

// Read on the server too, so a link shared on WhatsApp or Instagram previews with the event's own title and picture.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const res = await fetch(`${API_URL}/hosted-events/${encodeURIComponent(slug)}`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return { title: "Event | TeenovateX Labs" };
    const e = (await res.json()) as PublicEvent;
    const images = e.cover_url?.startsWith("http") ? [e.cover_url] : undefined;
    const description = e.description.slice(0, 180) || "An event from TeenovateX Labs.";
    return { title: `${e.title} | TeenovateX Labs`, description, openGraph: { title: e.title, description, images }, twitter: { card: "summary_large_image", title: e.title, description, images } };
  } catch {
    return { title: "Event | TeenovateX Labs" };
  }
}

export default async function EventPage({ params }: Props) {
  return <EventView slug={(await params).slug} />;
}
