// Shared helpers for the API wrappers in this folder. Not re-exported from the services barrel.

export const qs = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") q.set(k, String(v));
  const out = q.toString();
  return out ? `?${out}` : "";
};

export const authed = { auth: true, activity: false } as const;

export const json = (data: unknown) => JSON.stringify(data);

export const write = (activity: string | false = false) => ({ auth: true, activity }) as const;
