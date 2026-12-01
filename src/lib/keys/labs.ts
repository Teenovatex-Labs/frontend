export const labsKeys = {
  labs: ["labs"] as const,
  labList: (filters: object) => ["labs", "list", filters] as const,
  lab: (idOrSlug: string) => ["labs", "detail", idOrSlug] as const,
  myLabs: ["labs", "mine"] as const,
  categories: ["labs", "categories"] as const,
  updates: (id: string) => ["labs", "updates", id] as const,
  board: (id: string) => ["labs", "board", id] as const,
  milestones: (id: string) => ["labs", "milestones", id] as const,
  team: (id: string) => ["labs", "team", id] as const,
  myTasks: ["labs", "my-tasks"] as const,
};
