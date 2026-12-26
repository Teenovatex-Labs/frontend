"use client";

import { useParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { eventSiteApi } from "@/lib/services";
import { Message } from "@/components/hosted/EventView";

// A button rather than doing it on load: email scanners open links, and they must not unsubscribe people.
export default function StopPage() {
  const { token } = useParams<{ token: string }>();
  const stop = useMutation({ mutationFn: () => eventSiteApi.stopEmails(token) });
  if (stop.isSuccess) return <Message title="Done.">We won&rsquo;t email you about future events. If you register for one, you&rsquo;ll still get your ticket.</Message>;
  return <Message title="Stop emails about future events?"><button className="btn disabled:opacity-60" disabled={stop.isPending} onClick={() => stop.mutate()}>Yes, stop them</button>{stop.isError && <p role="alert" className="mt-4 text-sm text-rose">That didn&rsquo;t work. Check that you opened the whole link.</p>}</Message>;
}
