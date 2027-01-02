/** The winners' show: a pause, then third, second and first, each with its own wait, then everyone else. */
export type Beat = { show: "intro" | "wait" | "place" | "all"; place: number; ms: number };

export const beatsFor = (winners: number): Beat[] => [
  { show: "intro", place: winners, ms: 3000 },
  ...Array.from({ length: winners }, (_, i) => winners - 1 - i).flatMap((place): Beat[] => [
    { show: "wait", place, ms: place === 0 ? 4200 : 2600 },
    { show: "place", place, ms: place === 0 ? 5500 : 3000 },
  ]),
  { show: "all", place: 0, ms: 0 },
];

/** How long until first place is on the big screen. Phones wait this long, so nobody's pocket spoils it. */
export const untilFirst = (winners: number) => beatsFor(winners).slice(0, -2).reduce((t, b) => t + b.ms, 0);
