CREATE TABLE "event_reminders" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"event_id" integer NOT NULL,
	"hours" jsonb DEFAULT '[48,24,1]'::jsonb NOT NULL,
	"sent" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "events" (
	"id" serial PRIMARY KEY NOT NULL,
	"season_id" integer,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"starts_at" timestamp NOT NULL,
	"ends_at" timestamp,
	"stream_url" text,
	"chat_url" text,
	"team_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"voting_open" boolean DEFAULT false NOT NULL,
	"voting_ends_at" timestamp
);

CREATE TABLE "invites" (
	"id" serial PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"team_id" integer NOT NULL,
	"member_id" integer,
	"role" text NOT NULL,
	"email" text,
	"created_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"used_at" timestamp
);

CREATE TABLE "news" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"image" text,
	"tag" text DEFAULT 'news' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"link" text,
	"read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "password_resets" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"used_at" timestamp
);

CREATE TABLE "reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"email" text NOT NULL,
	"subject" text NOT NULL,
	"message" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "script_folders" (
	"id" serial PRIMARY KEY NOT NULL,
	"team_id" integer NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "script_revisions" (
	"id" serial PRIMARY KEY NOT NULL,
	"script_id" integer NOT NULL,
	"user_id" integer,
	"user_name" text NOT NULL,
	"summary" text NOT NULL,
	"content" text NOT NULL,
	"version" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "scripts" (
	"id" serial PRIMARY KEY NOT NULL,
	"team_id" integer NOT NULL,
	"folder_id" integer,
	"title" text NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"author_id" integer,
	"author_name" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "seasons" (
	"id" serial PRIMARY KEY NOT NULL,
	"number" integer NOT NULL,
	"name" text NOT NULL,
	"status" text DEFAULT 'archive' NOT NULL,
	"starts_at" timestamp NOT NULL,
	"ends_at" timestamp,
	"winner_team_id" integer,
	"stats" jsonb NOT NULL,
	"highlights" jsonb NOT NULL
);

CREATE TABLE "standings" (
	"id" serial PRIMARY KEY NOT NULL,
	"season_id" integer NOT NULL,
	"team_id" integer NOT NULL,
	"points" integer DEFAULT 0 NOT NULL,
	"wins" integer DEFAULT 0 NOT NULL,
	"participations" integer DEFAULT 0 NOT NULL,
	"trend" integer DEFAULT 0 NOT NULL,
	"level" integer DEFAULT 1 NOT NULL,
	"history" jsonb DEFAULT '[]'::jsonb NOT NULL
);

CREATE TABLE "team_members" (
	"id" serial PRIMARY KEY NOT NULL,
	"team_id" integer NOT NULL,
	"user_id" integer,
	"nickname" text NOT NULL,
	"email" text,
	"role" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "teams" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"name_key" text NOT NULL,
	"country_code" text NOT NULL,
	"continent" text NOT NULL,
	"captain_id" integer,
	"captain_email" text NOT NULL,
	"discord" text,
	"description" text,
	"performance" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password_hash" text,
	"nickname" text NOT NULL,
	"role" text DEFAULT 'viewer' NOT NULL,
	"provider" text DEFAULT 'email' NOT NULL,
	"country_code" text,
	"bio" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "visits" (
	"id" serial PRIMARY KEY NOT NULL,
	"path" text NOT NULL,
	"country" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "votes" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"event_id" integer NOT NULL,
	"team_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX "event_reminders_idx" ON "event_reminders" USING btree ("user_id","event_id");
CREATE UNIQUE INDEX "invites_token_idx" ON "invites" USING btree ("token");
CREATE INDEX "notifications_user_idx" ON "notifications" USING btree ("user_id");
CREATE UNIQUE INDEX "password_resets_token_idx" ON "password_resets" USING btree ("token");
CREATE INDEX "script_folders_team_idx" ON "script_folders" USING btree ("team_id");
CREATE INDEX "script_revisions_script_idx" ON "script_revisions" USING btree ("script_id");
CREATE INDEX "scripts_team_idx" ON "scripts" USING btree ("team_id");
CREATE UNIQUE INDEX "standings_season_team_idx" ON "standings" USING btree ("season_id","team_id");
CREATE INDEX "team_members_team_idx" ON "team_members" USING btree ("team_id");
CREATE INDEX "team_members_user_idx" ON "team_members" USING btree ("user_id");
CREATE UNIQUE INDEX "teams_name_key_idx" ON "teams" USING btree ("name_key");
CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
CREATE INDEX "visits_created_idx" ON "visits" USING btree ("created_at");
CREATE UNIQUE INDEX "votes_user_event_idx" ON "votes" USING btree ("user_id","event_id");
