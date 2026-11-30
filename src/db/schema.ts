import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  plan: text("plan", { enum: ["free", "paid"] }).notNull().default("free"),
  maxClientPages: integer("max_client_pages").notNull().default(1),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const trelloConnections = sqliteTable("trello_connections", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  encryptedAccessToken: text("encrypted_access_token").notNull(),
  encryptedTokenSecret: text("encrypted_token_secret").notNull(),
  trelloMemberId: text("trello_member_id"),
  trelloUsername: text("trello_username"),
  selectedBoardId: text("selected_board_id"),
  selectedBoardName: text("selected_board_name"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const trelloOAuthPending = sqliteTable("trello_oauth_pending", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  requestToken: text("request_token").notNull(),
  requestTokenSecret: text("request_token_secret").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const clientPages = sqliteTable("client_pages", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  publicToken: text("public_token").notNull().unique(),
  projectName: text("project_name").notNull(),
  boardId: text("board_id").notNull(),
  boardName: text("board_name"),
  ownerNote: text("owner_note").notNull().default(""),
  hiddenListIdsJson: text("hidden_list_ids_json").notNull().default("[]"),
  stageLabelsJson: text("stage_labels_json").notNull().default("{}"),
  cachedStageLabel: text("cached_stage_label"),
  cachedLastActivityAt: integer("cached_last_activity_at", { mode: "timestamp" }),
  lastSyncedAt: integer("last_synced_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type User = typeof users.$inferSelect;
export type TrelloConnection = typeof trelloConnections.$inferSelect;
export type ClientPage = typeof clientPages.$inferSelect;