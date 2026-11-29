export const peopleKeys = {
  person: (username: string) => ["people", username] as const,
};
