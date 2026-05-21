import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, bigint, json, boolean, decimal } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Telegram Leads Table
export const leads = mysqlTable("leads", {
  id: int("id").autoincrement().primaryKey(),
  telegramUserId: bigint("telegramUserId", { mode: "number" }).notNull().unique(),
  telegramUsername: varchar("telegramUsername", { length: 255 }),
  firstName: varchar("firstName", { length: 255 }),
  lastName: varchar("lastName", { length: 255 }),
  phoneNumber: varchar("phoneNumber", { length: 20 }),
  bedrooomStyle: varchar("bedroomStyle", { length: 255 }), // modern, classic, neoclassical, etc.
  budgetMin: decimal("budgetMin", { precision: 12, scale: 2 }),
  budgetMax: decimal("budgetMax", { precision: 12, scale: 2 }),
  budgetCurrency: varchar("budgetCurrency", { length: 10 }).default("USD"),
  qualificationScore: int("qualificationScore").default(0), // 0-100
  status: mysqlEnum("status", ["new", "in_progress", "converted"]).default("new"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastMessageAt: timestamp("lastMessageAt"),
});

export type Lead = typeof leads.$inferSelect;
export type InsertLead = typeof leads.$inferInsert;

// Conversation Messages Table
export const conversations = mysqlTable("conversations", {
  id: int("id").autoincrement().primaryKey(),
  leadId: int("leadId").notNull(),
  telegramMessageId: bigint("telegramMessageId", { mode: "number" }),
  senderType: mysqlEnum("senderType", ["client", "bot"]).notNull(),
  message: text("message").notNull(),
  messageType: mysqlEnum("messageType", ["text", "photo", "document", "other"]).default("text"),
  metadata: json("metadata"), // Store additional message data
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Conversation = typeof conversations.$inferSelect;
export type InsertConversation = typeof conversations.$inferInsert;

// Bot Configuration Table
export const botConfig = mysqlTable("botConfig", {
  id: int("id").autoincrement().primaryKey(),
  configKey: varchar("configKey", { length: 255 }).notNull().unique(),
  configValue: text("configValue").notNull(),
  description: text("description"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BotConfig = typeof botConfig.$inferSelect;
export type InsertBotConfig = typeof botConfig.$inferInsert;

// Monitored Telegram Channels Table
export const monitoredChannels = mysqlTable("monitoredChannels", {
  id: int("id").autoincrement().primaryKey(),
  channelUsername: varchar("channelUsername", { length: 255 }).notNull().unique(),
  channelName: varchar("channelName", { length: 255 }).notNull(),
  channelUrl: varchar("channelUrl", { length: 500 }),
  country: varchar("country", { length: 100 }), // Uzbekistan, Kazakhstan, etc.
  category: varchar("category", { length: 100 }), // furniture, design, interior, etc.
  isActive: boolean("isActive").default(true),
  lastCheckedAt: timestamp("lastCheckedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type MonitoredChannel = typeof monitoredChannels.$inferSelect;
export type InsertMonitoredChannel = typeof monitoredChannels.$inferInsert;

// Furniture Trends Table
export const trends = mysqlTable("trends", {
  id: int("id").autoincrement().primaryKey(),
  channelId: int("channelId").notNull(),
  trendTitle: varchar("trendTitle", { length: 500 }),
  trendDescription: text("trendDescription"),
  designStyle: varchar("designStyle", { length: 255 }), // modern, classic, minimalist, etc.
  sourceUrl: varchar("sourceUrl", { length: 500 }),
  telegramPostId: bigint("telegramPostId", { mode: "number" }),
  detectedAt: timestamp("detectedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Trend = typeof trends.$inferSelect;
export type InsertTrend = typeof trends.$inferInsert;

// Trend Images Table
export const trendImages = mysqlTable("trendImages", {
  id: int("id").autoincrement().primaryKey(),
  trendId: int("trendId").notNull(),
  imageUrl: varchar("imageUrl", { length: 500 }).notNull(),
  imageKey: varchar("imageKey", { length: 500 }), // S3 key for storage
  imageCaption: text("imageCaption"),
  uploadedAt: timestamp("uploadedAt").defaultNow().notNull(),
});

export type TrendImage = typeof trendImages.$inferSelect;
export type InsertTrendImage = typeof trendImages.$inferInsert;

// Notifications Table
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  notificationType: mysqlEnum("notificationType", ["new_lead", "new_trend", "lead_status_change", "system"]).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content"),
  relatedLeadId: int("relatedLeadId"),
  relatedTrendId: int("relatedTrendId"),
  isRead: boolean("isRead").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;