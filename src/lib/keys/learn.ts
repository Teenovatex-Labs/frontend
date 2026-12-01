export const learnKeys = {
  tracks: ["learn", "tracks"] as const,
  track: (slug: string) => ["learn", "track", slug] as const,
  lesson: (track: string, lesson: string) => ["learn", "lesson", track, lesson] as const,
};
