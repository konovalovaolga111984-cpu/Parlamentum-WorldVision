import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

/** Пользователи платформы. Роли: viewer | captain | editor | performer | moderator | admin */
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash"),
    nickname: text("nickname").notNull(),
    role: text("role").notNull().default("viewer"),
    provider: text("provider").notNull().default("email"),
    countryCode: text("country_code"),
    bio: text("bio"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const teams = pgTable(
  "teams",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    nameKey: text("name_key").notNull(),
    countryCode: text("country_code").notNull(),
    continent: text("continent").notNull(),
    captainId: integer("captain_id"),
    captainEmail: text("captain_email").notNull(),
    discord: text("discord"),
    description: text("description"),
    performance: text("performance"),
    status: text("status").notNull().default("pending"), // pending | active | blocked
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("teams_name_key_idx").on(t.nameKey)],
);

export const teamMembers = pgTable(
  "team_members",
  {
    id: serial("id").primaryKey(),
    teamId: integer("team_id").notNull(),
    userId: integer("user_id"),
    nickname: text("nickname").notNull(),
    email: text("email"),
    role: text("role").notNull(), // captain | editor | performer
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("team_members_team_idx").on(t.teamId), index("team_members_user_idx").on(t.userId)],
);

export const invites = pgTable(
  "invites",
  {
    id: serial("id").primaryKey(),
    token: text("token").notNull(),
    teamId: integer("team_id").notNull(),
    memberId: integer("member_id"),
    role: text("role").notNull(),
    email: text("email"),
    createdBy: integer("created_by"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    usedAt: timestamp("used_at"),
  },
  (t) => [uniqueIndex("invites_token_idx").on(t.token)],
);

export const seasons = pgTable("seasons", {
  id: serial("id").primaryKey(),
  number: integer("number").notNull(),
  name: text("name").notNull(),
  status: text("status").notNull().default("archive"), // current | archive
  startsAt: timestamp("starts_at").notNull(),
  endsAt: timestamp("ends_at"),
  winnerTeamId: integer("winner_team_id"),
  stats: jsonb("stats").$type<{ teams: number; countries: number; viewers: number }>().notNull(),
  highlights: jsonb("highlights").$type<{ title: string; text: string; image: string }[]>().notNull(),
});

export const standings = pgTable(
  "standings",
  {
    id: serial("id").primaryKey(),
    seasonId: integer("season_id").notNull(),
    teamId: integer("team_id").notNull(),
    points: integer("points").notNull().default(0),
    wins: integer("wins").notNull().default(0),
    participations: integer("participations").notNull().default(0),
    trend: integer("trend").notNull().default(0),
    level: integer("level").notNull().default(1),
    history: jsonb("history").$type<number[]>().notNull().default([]),
  },
  (t) => [uniqueIndex("standings_season_team_idx").on(t.seasonId, t.teamId)],
);

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  seasonId: integer("season_id"),
  type: text("type").notNull(), // registration | semifinal | grand_final | awards | afterparty
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  startsAt: timestamp("starts_at").notNull(),
  endsAt: timestamp("ends_at"),
  streamUrl: text("stream_url"),
  chatUrl: text("chat_url"),
  teamIds: jsonb("team_ids").$type<number[]>().notNull().default([]),
  votingOpen: boolean("voting_open").notNull().default(false),
  votingEndsAt: timestamp("voting_ends_at"),
});

export const eventReminders = pgTable(
  "event_reminders",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    eventId: integer("event_id").notNull(),
    hours: jsonb("hours").$type<number[]>().notNull().default([48, 24, 1]),
    sent: jsonb("sent").$type<number[]>().notNull().default([]),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("event_reminders_idx").on(t.userId, t.eventId)],
);

export const votes = pgTable(
  "votes",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    eventId: integer("event_id").notNull(),
    teamId: integer("team_id").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("votes_user_event_idx").on(t.userId, t.eventId)],
);

export const news = pgTable("news", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  image: text("image"),
  tag: text("tag").notNull().default("news"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const scriptFolders = pgTable(
  "script_folders",
  {
    id: serial("id").primaryKey(),
    teamId: integer("team_id").notNull(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("script_folders_team_idx").on(t.teamId)],
);

export const scripts = pgTable(
  "scripts",
  {
    id: serial("id").primaryKey(),
    teamId: integer("team_id").notNull(),
    folderId: integer("folder_id"),
    title: text("title").notNull(),
    content: text("content").notNull().default(""),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    authorId: integer("author_id"),
    authorName: text("author_name").notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("scripts_team_idx").on(t.teamId)],
);

export const scriptRevisions = pgTable(
  "script_revisions",
  {
    id: serial("id").primaryKey(),
    scriptId: integer("script_id").notNull(),
    userId: integer("user_id"),
    userName: text("user_name").notNull(),
    summary: text("summary").notNull(),
    content: text("content").notNull(),
    version: integer("version").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("script_revisions_script_idx").on(t.scriptId)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    link: text("link"),
    read: boolean("read").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId)],
);

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").notNull().default("open"), // open | resolved
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const passwordResets = pgTable(
  "password_resets",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    token: text("token").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
  },
  (t) => [uniqueIndex("password_resets_token_idx").on(t.token)],
);

export const visits = pgTable(
  "visits",
  {
    id: serial("id").primaryKey(),
    path: text("path").notNull(),
    country: text("country"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("visits_created_idx").on(t.createdAt)],
);
