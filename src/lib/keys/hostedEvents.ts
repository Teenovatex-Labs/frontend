export const hostedEventsKeys = {
  hosted: (...parts: string[]) => ["hosted-events", ...parts] as const,
};
