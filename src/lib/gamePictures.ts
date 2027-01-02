import { existsSync } from "fs";
import { join } from "path";
import type { GameEvent } from "@/content/games";

/** Runs at build time: the event's own picture where the file exists, its doodle otherwise. */
export const gamePictures = (game: GameEvent): Record<string, string> =>
  Object.fromEntries(
    Object.entries(game.pictures).map(([name, doodle]) => {
      const own = `/games/${game.slug}/${name}.webp`;
      return [name, existsSync(join(process.cwd(), "public", own)) ? own : `/games/doodles/${doodle}.webp`];
    })
  );
