import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, leads, conversations, botConfig, monitoredChannels, trends, trendImages, notifications } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ===== LEAD QUERIES =====

export async function getOrCreateLead(telegramUserId: number, userData: { telegramUsername?: string; firstName?: string; lastName?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await db.select().from(leads).where(eq(leads.telegramUserId, telegramUserId)).limit(1);
  
  if (existing.length > 0) {
    return existing[0];
  }

  const result = await db.insert(leads).values({
    telegramUserId,
    telegramUsername: userData.telegramUsername,
    firstName: userData.firstName,
    lastName: userData.lastName,
  });

  const newLead = await db.select().from(leads).where(eq(leads.telegramUserId, telegramUserId)).limit(1);
  return newLead[0];
}

export async function updateLead(telegramUserId: number, updates: Partial<typeof leads.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(leads).set({ ...updates, updatedAt: new Date() }).where(eq(leads.telegramUserId, telegramUserId));
}

export async function getLead(telegramUserId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(leads).where(eq(leads.telegramUserId, telegramUserId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllLeads(limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(leads).orderBy(desc(leads.createdAt)).limit(limit).offset(offset);
}

export async function getLeadsByStatus(status: 'new' | 'in_progress' | 'converted', limit = 50) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(leads).where(eq(leads.status, status)).orderBy(desc(leads.createdAt)).limit(limit);
}

// ===== CONVERSATION QUERIES =====

export async function addConversationMessage(leadId: number, senderType: 'client' | 'bot', message: string, messageType: 'text' | 'photo' | 'document' | 'other' = 'text', metadata?: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(conversations).values({
    leadId,
    senderType,
    message,
    messageType,
    metadata: metadata ? JSON.stringify(metadata) : null,
  });
}

export async function getConversationHistory(leadId: number, limit = 100) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(conversations).where(eq(conversations.leadId, leadId)).orderBy(desc(conversations.createdAt)).limit(limit);
}

// ===== BOT CONFIG QUERIES =====

export async function getBotConfig(key: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(botConfig).where(eq(botConfig.configKey, key)).limit(1);
  return result.length > 0 ? result[0].configValue : null;
}

export async function setBotConfig(key: string, value: string, description?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await db.select().from(botConfig).where(eq(botConfig.configKey, key)).limit(1);
  
  if (existing.length > 0) {
    await db.update(botConfig).set({ configValue: value, description }).where(eq(botConfig.configKey, key));
  } else {
    await db.insert(botConfig).values({ configKey: key, configValue: value, description });
  }
}

export async function getAllBotConfigs() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(botConfig);
}

// ===== MONITORED CHANNELS QUERIES =====

export async function getMonitoredChannels(activeOnly = true) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  if (activeOnly) {
    return await db.select().from(monitoredChannels).where(eq(monitoredChannels.isActive, true));
  }
  return await db.select().from(monitoredChannels);
}

export async function addMonitoredChannel(channelUsername: string, channelName: string, channelUrl?: string, country?: string, category?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(monitoredChannels).values({
    channelUsername,
    channelName,
    channelUrl,
    country,
    category,
  });
}

export async function deleteMonitoredChannel(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(monitoredChannels).where(eq(monitoredChannels.id, id));
}

export async function updateMonitoredChannel(id: number, updates: Partial<typeof monitoredChannels.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(monitoredChannels).set({ ...updates, updatedAt: new Date() }).where(eq(monitoredChannels.id, id));
}

// ===== TRENDS QUERIES =====

export async function addTrend(channelId: number, trendTitle?: string, trendDescription?: string, designStyle?: string, sourceUrl?: string, telegramPostId?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(trends).values({
    channelId,
    trendTitle,
    trendDescription,
    designStyle,
    sourceUrl,
    telegramPostId,
  });

  return result;
}

export async function getTrendImages(trendId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(trendImages).where(eq(trendImages.trendId, trendId));
}

export async function addTrendImage(trendId: number, imageUrl: string, imageKey?: string, imageCaption?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(trendImages).values({
    trendId,
    imageUrl,
    imageKey,
    imageCaption,
  });
}

export async function getRecentTrends(limit = 50) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(trends).orderBy(desc(trends.detectedAt)).limit(limit);
}

// ===== NOTIFICATIONS QUERIES =====

export async function createNotification(notificationType: 'new_lead' | 'new_trend' | 'lead_status_change' | 'system', title: string, content?: string, relatedLeadId?: number, relatedTrendId?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(notifications).values({
    notificationType,
    title,
    content,
    relatedLeadId,
    relatedTrendId,
  });
}

export async function getUnreadNotifications(limit = 50) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(notifications).where(eq(notifications.isRead, false)).orderBy(desc(notifications.createdAt)).limit(limit);
}

export async function markNotificationAsRead(notificationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, notificationId));
}

export async function getLeadById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateLeadById(id: number, updates: Partial<typeof leads.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(leads).set({ ...updates, updatedAt: new Date() }).where(eq(leads.id, id));
}
