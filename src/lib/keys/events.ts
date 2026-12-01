export const eventsKeys = {
  events: (when: string) => ["events", when] as const,
  event: (id: string) => ["events", "detail", id] as const,
};
