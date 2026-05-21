import { invokeLLM } from "../_core/llm";
import { getOrCreateLead, updateLead, getLead, addConversationMessage, getBotConfig, createNotification } from "../db";

/**
 * Telegram Bot Service
 * Handles incoming messages, AI conversation, and lead qualification
 */

interface TelegramMessage {
  message_id: number;
  chat: {
    id: number;
    username?: string;
    first_name?: string;
    last_name?: string;
  };
  text?: string;
  date: number;
}

interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
}

const BEDROOM_STYLES = ["modern", "classic", "neoclassical", "minimalist", "rustic", "bohemian", "scandinavian", "industrial", "contemporary", "traditional"];

/**
 * Process incoming Telegram message and generate AI response
 */
export async function processIncomingMessage(update: TelegramUpdate): Promise<string | null> {
  if (!update.message || !update.message.text) {
    return null;
  }

  const msg = update.message;
  const chatId = msg.chat.id;
  const userId = msg.chat.id;
  const messageText = (msg.text || "").trim();

  try {
    // Get or create lead record
    const lead = await getOrCreateLead(userId, {
      telegramUsername: msg.chat.username,
      firstName: msg.chat.first_name,
      lastName: msg.chat.last_name,
    });

    // Save client message to conversation history
    await addConversationMessage(lead.id, "client", messageText);

    // Get conversation history for context
    const conversationHistory = await getConversationHistory(lead.id, 20);

    // Generate AI response
    const botResponse = await generateBotResponse(lead, messageText, conversationHistory);

    // Save bot response to conversation history
    await addConversationMessage(lead.id, "bot", botResponse);

    // Update lead with latest message time
    await updateLead(userId, {
      lastMessageAt: new Date(),
    });

    // Analyze message for lead qualification
    await analyzeAndQualifyLead(lead.id, messageText, conversationHistory);

    return botResponse;
  } catch (error) {
    console.error("[TelegramBot] Error processing message:", error);
    return "Sorry, I encountered an error processing your message. Please try again.";
  }
}

/**
 * Generate AI response using LLM
 */
async function generateBotResponse(lead: any, userMessage: string, conversationHistory: any[]): Promise<string> {
  // Get bot configuration
  const systemPrompt = await getBotConfig("system_prompt") || getDefaultSystemPrompt();
  const serviceDescription = await getBotConfig("service_description") || getDefaultServiceDescription();

  // Build conversation context
  const messages: any[] = [
    {
      role: "system",
      content: `${systemPrompt}\n\nService Description:\n${serviceDescription}\n\nCurrent Lead Info:\n- Style Preference: ${lead.bedrooomStyle || "Not specified"}\n- Budget: ${lead.budgetMin && lead.budgetMax ? `${lead.budgetMin}-${lead.budgetMax} ${lead.budgetCurrency}` : "Not specified"}\n- Qualification Score: ${lead.qualificationScore}/100`,
    },
  ];

  // Add recent conversation history (last 5 messages)
  const recentMessages = conversationHistory.slice(0, 10).reverse();
  for (const msg of recentMessages) {
    messages.push({
      role: msg.senderType === "bot" ? "assistant" : "user",
      content: msg.message,
    });
  }

  // Add current user message
  messages.push({
    role: "user",
    content: userMessage,
  });

  try {
    const response = await invokeLLM({
      messages,
    });

    const content = response.choices[0]?.message?.content;
    let textContent = "";
    if (typeof content === 'string') {
      textContent = content;
    } else if (Array.isArray(content)) {
      const firstItem = content[0];
      if (firstItem && 'text' in firstItem) {
        textContent = (firstItem as any).text || "";
      }
    }
    return textContent || "I'm here to help! Tell me more about your bedroom design preferences.";
  } catch (error) {
    console.error("[TelegramBot] LLM error:", error);
    return "I'm having trouble thinking right now. Could you please repeat that?";
  }
}

/**
 * Analyze message and update lead qualification
 */
async function analyzeAndQualifyLead(leadId: number, messageText: string, conversationHistory: any[]): Promise<void> {
  const lead = await getLead(0); // This will need adjustment - we need leadId not telegramUserId
  if (!lead) return;

  const lowerText = messageText.toLowerCase();
  let scoreIncrease = 0;
  let updates: any = {};

  // Check for bedroom style mentions
  for (const style of BEDROOM_STYLES) {
    if (lowerText.includes(style)) {
      updates.bedrooomStyle = style;
      scoreIncrease += 15;
      break;
    }
  }

  // Check for budget mentions (simple pattern matching)
  const budgetMatch = messageText.match(/(\d+)\s*(?:to|-|–)\s*(\d+)|budget.*?(\d+)/i);
  if (budgetMatch) {
    const min = parseInt(budgetMatch[1] || budgetMatch[3]);
    const max = parseInt(budgetMatch[2] || budgetMatch[3]);
    if (min && max) {
      updates.budgetMin = min;
      updates.budgetMax = max;
      scoreIncrease += 20;
    }
  }

  // Check for contact information
  if (messageText.match(/\+?\d{10,}/)) {
    scoreIncrease += 10;
  }

  // Check for engagement signals
  if (messageText.length > 50) {
    scoreIncrease += 5;
  }

  // Update qualification score
  if (scoreIncrease > 0) {
    const newScore = Math.min(100, (lead.qualificationScore || 0) + scoreIncrease);
    updates.qualificationScore = newScore;

    // If score crosses threshold, notify owner
    if ((lead.qualificationScore || 0) < 50 && newScore >= 50) {
      await createNotification(
        "new_lead",
        `Qualified Lead: ${lead.firstName || "Client"}`,
        `Lead has reached qualification score of ${newScore}. Style: ${updates.bedrooomStyle || "TBD"}, Budget: ${updates.budgetMin}-${updates.budgetMax || "TBD"}`
      );
    }
  }

  if (Object.keys(updates).length > 0) {
    await updateLead(lead.telegramUserId, updates);
  }
}

/**
 * Get conversation history helper
 */
async function getConversationHistory(leadId: number, limit: number): Promise<any[]> {
  const { getConversationHistory } = await import("../db");
  return await getConversationHistory(leadId, limit);
}

/**
 * Default system prompt for the bot
 */
function getDefaultSystemPrompt(): string {
  return `You are a professional and friendly furniture sales assistant specializing in bedroom furniture for newlyweds. Your role is to:

1. Greet clients warmly and understand their bedroom design preferences
2. Ask about their style preferences (modern, classic, minimalist, etc.)
3. Understand their budget range
4. Provide personalized recommendations based on their preferences
5. Collect their contact information for follow-up
6. Be professional, elegant, and helpful

Always maintain a warm, professional tone. Ask clarifying questions to better understand the client's needs. Be concise but thorough in your responses.`;
}

/**
 * Default service description
 */
function getDefaultServiceDescription(): string {
  return `We specialize in creating custom bedroom furniture sets for newlyweds. Our master craftsman uses CNC precision equipment to create unique, personalized designs. We offer:

- Complete bedroom sets tailored to your style
- Custom CNC-designed details and patterns
- Professional craftsmanship and quality materials
- Flexible budget options
- Consultation and design services

Our work combines traditional craftsmanship with modern technology to create truly unique pieces.`;
}

export { TelegramMessage, TelegramUpdate };
