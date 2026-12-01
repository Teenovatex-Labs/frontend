export const communityKeys = {
  spaces: ["community", "spaces"] as const,
  feed: (slug: string) => ["community", "feed", slug] as const,
  post: (id: string) => ["community", "post", id] as const,
};
