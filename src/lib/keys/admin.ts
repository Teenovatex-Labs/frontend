export const adminKeys = {
  admin: (part: string, ...rest: unknown[]) => ["admin", part, ...rest] as const,
};
