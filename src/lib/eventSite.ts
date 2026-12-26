import { useSyncExternalStore } from "react";

const never = () => () => {};
/** The event site lives at the root of events.*, and under /e everywhere else (localhost, previews). */
const onEventHost = () => window.location.hostname.startsWith("events.");
export const useEventBase = () => useSyncExternalStore(never, () => (onEventHost() ? "" : "/e"), () => "/e");

/** The public address of the event site, for links the admin copies. */
export const eventSiteOrigin = () => {
  const { hostname, port, origin } = window.location;
  if (hostname.endsWith("teenovatex.org")) return "https://events.teenovatex.org";
  return hostname === "localhost" ? `http://events.localhost:${port}` : `${origin}/e`;
};
