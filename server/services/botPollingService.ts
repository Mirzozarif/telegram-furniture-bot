import axios from "axios";
import { invokeLLM } from "../_core/llm";
import { notifyOwner } from "../_core/notification";
import {
  getOrCreateLead,
  updateLead,
  addConversationMessage,
  getBotConfig,
  createNotification,
} from "../db";

const TELEGRAM_API_URL = "https://api.telegram.org/bot";
const POLLING_TIMEOUT = 30;
let lastUpdateId = 0;
let isPolling = false;

interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    date: number;
    chat: {
      id: number;
      type: string;
      username?: string;
      first_name?: string;
      last_name?: string;
    };
    text?: string;
    photo?: Array<{ file_id: string }>;
  };
}

interface TelegramSendMessageParams {
  chat_id: number;
  text: string;
  parse_mode?: string;
  reply_markup?: any;
}

/**
 * Calculate lead qualification score based on message content
 */
function calculateQualificationScore(message: string): number {
  let score = 0;

  const budgetKeywords = ["budget", "price", "cost", "afford", "range", "$", "сум", "тенге"];
  if (budgetKeywords.some((kw) => message.toLowerCase().includes(kw))) {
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
  if (styleKeywords.some((kw) => message.toLowerCase().includes(kw))) {
    score += 25;
  }

  if (message.includes("@") || message.match(/\d{3,}/)) {
    score += 15;
  }

  const purchaseKeywords = ["interested", "want", "need", "looking", "buy", "order", "commission"];
  if (purchaseKeywords.some((kw) => message.toLowerCase().includes(kw))) {
    score += 20;
  }

  return Math.min(score, 100);
}

/**
 * Extract style preference from message
 */
function extractStyle(message: string): string | null {
  const styleKeywords: { [key: string]: string } = {
    modern: "Modern",
    classic: "Classic",
    neoclassical: "Neoclassical",
    minimalist: "Minimalist",
    rustic: "Rustic",
    contemporary: "Contemporary",
    traditional: "Traditional",
    luxury: "Luxury",
  };

  for (const [keyword, style] of Object.entries(styleKeywords)) {
    if (message.toLowerCase().includes(keyword)) {
      return style;
    }
  }
  return null;
}

/**
 * Extract budget from message
 */
function extractBudget(message: string): { min?: number; max?: number; currency?: string } | null {
  const budgetMatch = message.match(/(\d+)\s*(?:to|-)\s*(\d+)|budget[:\s]+(\d+)/i);
  if (budgetMatch) {
    return {
      min: parseInt(budgetMatch[1] || budgetMatch[3]),
      max: parseInt(budgetMatch[2] || budgetMatch[3]),
      currency: message.includes("$") ? "USD" : message.includes("сум") ? "UZS" : "USD",
    };
  }
  return null;
}

/**
 * Generate AI response using LLM
 */
async function generateBotResponse(userMessage: string, leadContext: any): Promise<string> {
  try {
    const systemPrompt = await getBotConfig("system_prompt");
    const serviceDescription = await getBotConfig("service_description");

    const prompt = systemPrompt
      ? systemPrompt
      : `You are a professional furniture sales assistant for a bedroom furniture specialist in Tajikistan. 
Your role is to:
1. Greet clients warmly
2. Ask about their bedroom style preferences (modern, classic, neoclassical, minimalist, etc.)
3. Understand their budget range
4. Provide recommendations for custom bedroom sets
5. Collect contact information for follow-up

Keep responses concise, professional, and friendly. Respond in the same language as the client.`;

    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: prompt,
        },
        {
          role: "user",
          content: userMessage,
        },
      ],
    });

    const content = response.choices?.[0]?.message?.content;
    return typeof content === "string" ? content : "Thank you for your interest. How can I help you with your bedroom furniture needs?";
  } catch (error) {
    console.error("[Bot] Error generating response:", error);
    return "Thank you for your message. I'll connect you with our team shortly.";
  }
}

/**
 * Send message via Telegram API
 */
async function sendTelegramMessage(chatId: number, text: string): Promise<boolean> {
  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      console.error("[Bot] TELEGRAM_BOT_TOKEN not set");
      return false;
    }

    const params: TelegramSendMessageParams = {
      chat_id: chatId,
      text,
      parse_mode: "HTML",
    };

    await axios.post(`${TELEGRAM_API_URL}${botToken}/sendMessage`, params);
    return true;
  } catch (error) {
    console.error("[Bot] Error sending message:", error);
    return false;
  }
}

/**
 * Handle incoming message from client
 */
async function handleMessage(update: TelegramUpdate): Promise<void> {
  if (!update.message?.text) return;

  const { message } = update;
  const chatId = message.chat.id;
  const userId = chatId;
  const userText = message.text || "";

  try {
    // Get or create lead
    const lead = await getOrCreateLead(userId, {
      telegramUsername: message.chat.username,
      firstName: message.chat.first_name,
      lastName: message.chat.last_name,
    });

    if (!lead) {
      console.error("[Bot] Failed to create/get lead");
      return;
    }

    // Save user message
    if (userText) {
      await addConversationMessage(lead.id, "client", userText);
    }

    // Calculate qualification score
    const qualificationScore = userText ? calculateQualificationScore(userText) : 0;

    // Extract style and budget
    const style = userText ? extractStyle(userText) : null;
    const budget = userText ? extractBudget(userText) : null;

    // Update lead with extracted information
    const updates: any = {
      qualificationScore,
    };

    if (style) updates.bedroomStyle = style;
    if (budget?.min) updates.budgetMin = budget.min;
    if (budget?.max) updates.budgetMax = budget.max;
    if (budget?.currency) updates.budgetCurrency = budget.currency;

    await updateLead(userId, updates);

    // Generate and send bot response
    const botResponse = await generateBotResponse(userText, lead);
    await addConversationMessage(lead.id, "bot", botResponse);
    await sendTelegramMessage(chatId, botResponse);

    // Notify owner if lead is highly qualified
    if (qualificationScore >= 75) {
      const notificationTitle = `🔥 Hot Lead: ${lead.firstName} ${lead.lastName || ""}`;
      const notificationContent = `Score: ${qualificationScore}%\nStyle: ${style || "Not specified"}\nBudget: ${budget ? `${budget.min}-${budget.max} ${budget.currency}` : "Not specified"}\nMessage: ${userText}`;

      await createNotification("new_lead", notificationTitle, notificationContent, lead.id);
      await notifyOwner({
        title: notificationTitle,
        content: notificationContent,
      });
    }

    console.log(`[Bot] Processed message from user ${userId}, qualification score: ${qualificationScore}`);
  } catch (error) {
    console.error("[Bot] Error handling message:", error);
  }
}

/**
 * Poll Telegram API for new messages
 */
async function pollUpdates(): Promise<void> {
  if (isPolling) return;
  isPolling = true;

  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      console.error("[Bot] TELEGRAM_BOT_TOKEN not set");
      isPolling = false;
      return;
    }

    const response = await axios.get(`${TELEGRAM_API_URL}${botToken}/getUpdates`, {
      params: {
        offset: lastUpdateId + 1,
        timeout: POLLING_TIMEOUT,
        allowed_updates: ["message"],
      },
    });

    const updates: TelegramUpdate[] = response.data?.result || [];

    for (const update of updates) {
      await handleMessage(update);
      lastUpdateId = Math.max(lastUpdateId, update.update_id);
    }

    console.log(`[Bot] Polled ${updates.length} updates`);
  } catch (error) {
    console.error("[Bot] Error polling updates:", error);
  } finally {
    isPolling = false;
  }
}

/**
 * Start the bot polling service
 */
export async function startBotPolling(): Promise<void> {
  console.log("[Bot] Starting polling service...");

  // Poll immediately, then every 5 seconds
  await pollUpdates();

  const pollingInterval = setInterval(async () => {
    await pollUpdates();
  }, 5000);

  // Graceful shutdown
  process.on("SIGTERM", () => {
    console.log("[Bot] Received SIGTERM, stopping polling...");
    clearInterval(pollingInterval);
    process.exit(0);
  });

  process.on("SIGINT", () => {
    console.log("[Bot] Received SIGINT, stopping polling...");
    clearInterval(pollingInterval);
    process.exit(0);
  });
}

/**
 * Stop the bot polling service
 */
export function stopBotPolling(): void {
  console.log("[Bot] Stopping polling service...");
  isPolling = false;
}

export { calculateQualificationScore, extractStyle, extractBudget };
