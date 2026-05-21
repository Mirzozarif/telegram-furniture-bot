import axios from "axios";
import { getDb } from "../db";
import { invokeLLM } from "../_core/llm";
import { notifyOwner } from "../_core/notification";
import { leads, conversations, botConfig } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

const TELEGRAM_API_URL = "https://api.telegram.org";
const POLLING_TIMEOUT = 30;
let isPolling = false;
let updateOffset = 0;

interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    from: {
      id: number;
      is_bot: boolean;
      first_name: string;
      last_name?: string;
      username?: string;
    };
    chat: {
      id: number;
      type: string;
    };
    text?: string;
    date: number;
  };
}

interface TelegramMessage {
  ok: boolean;
  result: TelegramUpdate[];
}

export async function startTelegramPoller(botToken: string) {
  if (isPolling) {
    console.log("[Telegram Poller] Already polling, skipping start");
    return;
  }

  isPolling = true;
  console.log("[Telegram Poller] Starting polling service");

  while (isPolling) {
    try {
      const updates = await getUpdates(botToken, updateOffset);

      for (const update of updates) {
        if (update.message && update.message.text) {
          await handleMessage(botToken, update.message);
          updateOffset = update.update_id + 1;
        }
      }

      await new Promise((resolve) => setTimeout(resolve, 100));
    } catch (error) {
      console.error("[Telegram Poller] Error:", error);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
}

export function stopTelegramPoller() {
  isPolling = false;
  console.log("[Telegram Poller] Stopping polling service");
}

async function getUpdates(botToken: string, offset: number): Promise<TelegramUpdate[]> {
  try {
    const response = await axios.get<TelegramMessage>(`${TELEGRAM_API_URL}/bot${botToken}/getUpdates`, {
      params: {
        offset,
        timeout: POLLING_TIMEOUT,
        allowed_updates: ["message"],
      },
      timeout: (POLLING_TIMEOUT + 5) * 1000,
    });

    if (response.data.ok) {
      return response.data.result;
    }
    return [];
  } catch (error) {
    console.error("[Telegram Poller] Failed to get updates:", error);
    return [];
  }
}

async function handleMessage(botToken: string, message: TelegramUpdate["message"]) {
  if (!message) return;

  const db = await getDb();
  if (!db) {
    console.warn("[Telegram Handler] Database not available");
    return;
  }

  const userId = message.from.id;
  const chatId = message.chat.id;
  const userText = message.text || "";

  try {
    let leadResult = await db.select().from(leads).where(eq(leads.telegramUserId, userId)).limit(1);
    let lead = leadResult.length > 0 ? leadResult[0] : null;

    if (!lead) {
      await db.insert(leads).values({
        telegramUserId: userId,
        telegramUsername: message.from.username || null,
        firstName: message.from.first_name,
        lastName: message.from.last_name || null,
        status: "new",
        qualificationScore: 0,
      });

      leadResult = await db.select().from(leads).where(eq(leads.telegramUserId, userId)).limit(1);
      lead = leadResult.length > 0 ? leadResult[0] : null;
    }

    if (!lead) throw new Error("Failed to create or retrieve lead");

    await db.insert(conversations).values({
      leadId: lead.id,
      senderType: "client",
      message: userText,
      messageType: "text",
    });

    const botResponse = await generateBotResponse(userText, lead);

    await db.insert(conversations).values({
      leadId: lead.id,
      senderType: "bot",
      message: botResponse,
      messageType: "text",
    });

    await sendMessage(botToken, chatId, botResponse);

    const qualificationScore = await calculateQualificationScore(lead, userText);
    await db
      .update(leads)
      .set({ qualificationScore })
      .where(eq(leads.id, lead.id));

    if (qualificationScore >= 75) {
      await notifyOwner({
        title: "🔥 Highly Qualified Lead!",
        content: `${lead.firstName} ${lead.lastName || ""} has a qualification score of ${qualificationScore}/100. Budget and style preferences captured.`,
      });
    }
  } catch (error) {
    console.error("[Telegram Handler] Error handling message:", error);
    await sendMessage(botToken, chatId, "Sorry, I encountered an error. Please try again.");
  }
}

async function generateBotResponse(userText: string, lead: any): Promise<string> {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const configResult = await db.select().from(botConfig).where(eq(botConfig.configKey, "system_prompt")).limit(1);
    const configRow = configResult.length > 0 ? configResult[0] : null;

    const systemPrompt =
      configRow?.configValue ||
      `You are a friendly furniture sales assistant specializing in bedroom furniture for newlyweds. 
Help customers understand their style preferences and budget. Be warm, professional, and concise.`;

    const response = await invokeLLM({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userText },
      ],
    });

    const content = response.choices[0]?.message.content;
    if (typeof content === "string") {
      return content;
    }
    return "Thank you for your interest! How can I help you today?";
  } catch (error) {
    console.error("[Bot Response Generator] Error:", error);
    return "Thank you for your message! Please tell me more about your bedroom style preferences.";
  }
}

async function calculateQualificationScore(lead: any, userText: string): Promise<number> {
  let score = 0;

  const budgetKeywords = ["budget", "price", "cost", "afford", "range", "$", "сум", "тенге"];
  if (budgetKeywords.some((kw) => userText.toLowerCase().includes(kw))) {
    score += 25;
  }

  const styleKeywords = [
    "modern",
    "classic",
    "neoclassical",
    "minimalist",
    "rustic",
    "contemporary",
    "traditional",
    "luxury",
  ];
  if (styleKeywords.some((kw) => userText.toLowerCase().includes(kw))) {
    score += 25;
  }

  if (userText.includes("@") || userText.match(/\d{3,}/)) {
    score += 15;
  }

  const purchaseKeywords = ["interested", "want", "need", "looking", "buy", "order", "commission"];
  if (purchaseKeywords.some((kw) => userText.toLowerCase().includes(kw))) {
    score += 20;
  }

  return Math.min(score, 100);
}

async function sendMessage(botToken: string, chatId: number, text: string): Promise<void> {
  try {
    await axios.post(`${TELEGRAM_API_URL}/bot${botToken}/sendMessage`, {
      chat_id: chatId,
      text,
      parse_mode: "HTML",
    });
  } catch (error) {
    console.error("[Telegram Sender] Failed to send message:", error);
    throw error;
  }
}
