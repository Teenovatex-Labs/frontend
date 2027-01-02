/**
 * The live quizzes at /games. Questions, weights and feedback live in the backend (src/content/games), so
 * nothing in the browser gives an answer away. A new event needs its backend file and one entry here.
 */
export interface GameEvent {
  slug: string;
  name: string;
  talk: string;
  when: string;
  /** The welcome headline: plain words, then the accent. */
  welcome: [string, string];
  /** The talk title, split the same way, for the big screen. */
  headline: [string, string];
  /** Picture names the backend may send. Each uses public/games/<slug>/<name>.webp, or its doodle until that exists. */
  pictures: Record<string, string>;
}

export const GAMES: GameEvent[] = [
  {
    slug: "iwaya",
    name: "Iwaya",
    talk: "From Iwaya to Iwaju",
    when: "2 January 2027",
    welcome: ["You have heard our story. Now", "step into it."],
    headline: ["From Iwaya", "to Iwaju"],
    pictures: {
      board: "notes", code: "laptop", hand: "notes", door: "notes", calendar: "notes", signpost: "circuit",
      trophy: "robot", clock: "notes", people: "robot", app: "laptop", promise: "notes",
    },
  },
];

export const findGame = (slug: string) => GAMES.find((g) => g.slug === slug);
