/** Матрица доступа админ-ресурсов. */
export const ADMIN_ACCESS: Record<string, string[]> = {
  teams: ["admin", "moderator"],
  standings: ["admin"],
  events: ["admin"],
  scripts: ["admin", "moderator"],
  reports: ["admin", "moderator"],
  users: ["admin"],
  news: ["admin"],
};
