export const messagesKeys = {
  inboxChats: ["messages", "list"] as const,
  thread: (id: string) => ["messages", "thread", id] as const,
  unreadChats: ["messages", "unread"] as const,
};
