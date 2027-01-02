import { ApiError, apiUrl } from "@/lib/api";

// Live quizzes. Players have no account: the API knows a device by an httpOnly cookie, so every call sends cookies.

export type GameStatus = "closed" | "open" | "live" | "ended" | "revealed";
export type GameTheme = "cream" | "yellow" | "rose" | "pink";
export interface GameMe { status: GameStatus; player: { nickname: string; finished: boolean; done: boolean; question?: string | null } | null }
export interface GameQuestion {
  id: string; number: number | null; total: number; chapter: string; theme: GameTheme; picture: string;
  scene: string; question: string; options: string[]; remaining_ms: number | null; limit_ms?: number | null;
}
export interface GameTop { nickname: string; score: number }
export interface GameResult {
  nickname: string; score: number; strength: { name: string; line: string }; note: string | null; promise: string | null;
  board: { top: GameTop[]; place: number | null; of: number; claim_code: string | null } | null;
}
export interface GameLeader extends GameTop { key: string; answered: number; finished: boolean; thinking: boolean }
export interface GameBoard {
  status: GameStatus; joined: number; finished: number; total: number;
  /** Phones choosing a nickname, and players looking at a question, right now. */
  typing: number; thinking: number; answers: number;
  newest: { key: string; nickname: string }[];
  leaders: GameLeader[]; top: GameTop[] | null; rest: GameTop[];
}
export interface GameHost {
  status: GameStatus; joined: number; finished: number;
  /** The question most of the room is on, with how many chose each answer. */
  question?: { number: number; total: number; scene: string; text: string; answered: number; options: { text: string; count: number }[] } | null;
  winners: (GameTop & { claim_code: string | null })[] | null;
  players: { id: string; nickname: string; hidden: boolean; finished: boolean; answered: number }[];
}
export type GameHostAction =
  | { action: "open" | "start" | "close" | "reveal" }
  | { action: "next"; to: number }
  | { action: "hide"; player: string; hidden: boolean }
  | { action: "reset"; player: string }
  | { action: "clear"; confirm: "CLEAR" };

async function call<T>(event: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(apiUrl(`/games/${event}/${path}`), {
      method: body === undefined ? "GET" : "POST",
      credentials: "include",
      signal: AbortSignal.timeout(12_000),
      ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError("We can't reach the quiz. Check your connection.", "OFFLINE", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(data?.error ?? "Something went wrong. Try again.", data?.code ?? "UNKNOWN", res.ok ? 502 : res.status);
  return data as T;
}

/** Worth trying again: no connection, a busy server, or too many requests. */
export const isTemporary = (e: unknown) => e instanceof ApiError && (e.status === 0 || e.status === 429 || e.status >= 500);

export const gamesApi = {
  me: (event: string) => call<GameMe>(event, "me"),
  join: (event: string, nickname: string) => call<{ nickname: string }>(event, "join", { nickname }),
  typing: (event: string, id: string) => call<{ ok: true }>(event, "typing", { id }),
  next: (event: string) => call<GameQuestion | { done: true }>(event, "next", {}),
  answer: (event: string, question: string, option: number | null) =>
    call<{ feedback: string; next_picture: string | null }>(event, "answer", { question, option }),
  result: (event: string) => call<GameResult>(event, "result"),
  board: (event: string) => call<GameBoard>(event, "board"),
  hostLogin: (event: string, pin: string) => call<{ ok: true }>(event, "host/login", { pin }),
  host: (event: string) => call<GameHost>(event, "host"),
  hostAct: (event: string, action: GameHostAction) => call<GameHost>(event, "host", action),
};
