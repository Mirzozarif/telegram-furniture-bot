import axios from "axios";
import { getMonitoredChannels, addTrend, addTrendImage, createNotification } from "../db";
import { notifyOwner } from "../_core/notification";

const TELEGRAM_API_URL = "https://api.telegram.org/bot";
let isMonitoring = false;
let lastCheckTimestamps: { [channelId: number]: number } = {};

interface TrendPost {
  postId: string;
  title?: string;
  description?: string;
  imageUrls: string[];
  designStyle?: string;
  sourceUrl: string;
  detectedAt: Date;
}

/**
 * Detect design style from post caption/description
 */
function detectDesignStyle(text: string): string | undefined {
  const stylePatterns: { [key: string]: string } = {
    modern: "Modern",
    contemporary: "Contemporary",
    minimalist: "Minimalist",
    classic: "Classic",
    neoclassical: "Neoclassical",
    traditional: "Traditional",
    rustic: "Rustic",
    luxury: "Luxury",
    scandinavian: "Scandinavian",
    industrial: "Industrial",
    bohemian: "Bohemian",
    art_deco: "Art Deco",
  };

  const lowerText = text.toLowerCase();
  for (const [pattern, style] of Object.entries(stylePatterns)) {
    if (lowerText.includes(pattern)) {
      return style;
    }
  }
  return undefined;
}

/**
 * Extract images from post
 */
function extractImageUrls(post: any): string[] {
  const urls: string[] = [];

  if (post.photo && Array.isArray(post.photo)) {
    post.photo.forEach((photo: any) => {
      if (photo.file_id) {
        urls.push(`https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${photo.file_id}`);
      }
    });
  }

  if (post.document?.mime_type?.startsWith("image/")) {
    urls.push(`https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${post.document.file_id}`);
  }

  return urls;
}

/**
 * Check channel for new posts
 */
async function checkChannelForTrends(channel: any): Promise<TrendPost[]> {
  try {
    const trends: TrendPost[] = [];
    const lastCheck = lastCheckTimestamps[channel.id] || Math.floor(Date.now() / 1000) - 86400; // Last 24 hours

    // Note: This is a simplified implementation
    // In production, you would need to use Telegram Client API (not Bot API)
    // to access channel messages. Bot API has limited access to channels.

    // For now, we'll return empty array and document the limitation
    console.log(`[Trends] Checking channel ${channel.channelUsername} (last check: ${new Date(lastCheck * 1000).toISOString()})`);

    lastCheckTimestamps[channel.id] = Math.floor(Date.now() / 1000);
    return trends;
  } catch (error) {
    console.error(`[Trends] Error checking channel ${channel.channelUsername}:`, error);
    return [];
  }
}

/**
 * Save trend to database
 */
async function saveTrend(channel: any, post: TrendPost): Promise<void> {
  try {
    const trendResult = await addTrend(
      channel.id,
      post.title,
      post.description,
      post.designStyle,
      post.sourceUrl,
      parseInt(post.postId)
    );

    // Get the trend ID from result (Drizzle returns different structure)
    const trendId = (trendResult as any)?.insertId || 0;

    // Save images
    if (trendId > 0) {
      for (const imageUrl of post.imageUrls) {
        await addTrendImage(trendId, imageUrl);
      }

      // Create notification
      const notificationTitle = `🎨 New Trend: ${post.designStyle || "Design"} from ${channel.channelName}`;
      const notificationContent = `${post.title || "New furniture design"}\n\nStyle: ${post.designStyle || "Not specified"}\nSource: ${channel.channelUsername}`;

      await createNotification("new_trend", notificationTitle, notificationContent, undefined, trendId);

      // Notify owner
      await notifyOwner({
        title: notificationTitle,
        content: notificationContent,
      });

      console.log(`[Trends] Saved trend from ${channel.channelUsername}: ${post.title}`);
    } else {
      console.warn(`[Trends] Failed to get trend ID from database result`);
    }
  } catch (error) {
    console.error("[Trends] Error saving trend:", error);
  }
}

/**
 * Monitor all channels for new trends
 */
async function monitorChannels(): Promise<void> {
  if (isMonitoring) return;
  isMonitoring = true;

  try {
    const channels = await getMonitoredChannels(true);

    if (channels.length === 0) {
      console.log("[Trends] No monitored channels configured");
      isMonitoring = false;
      return;
    }

    console.log(`[Trends] Monitoring ${channels.length} channels...`);

    for (const channel of channels) {
      const trends = await checkChannelForTrends(channel);

      for (const trend of trends) {
        await saveTrend(channel, trend);
      }
    }

    console.log("[Trends] Channel monitoring complete");
  } catch (error) {
    console.error("[Trends] Error monitoring channels:", error);
  } finally {
    isMonitoring = false;
  }
}

/**
 * Start the trend monitoring service
 */
export async function startTrendMonitoring(): Promise<void> {
  console.log("[Trends] Starting trend monitoring service...");

  // Monitor immediately, then every 30 minutes
  await monitorChannels();

  const monitoringInterval = setInterval(async () => {
    await monitorChannels();
  }, 30 * 60 * 1000); // 30 minutes

  // Graceful shutdown
  process.on("SIGTERM", () => {
    console.log("[Trends] Received SIGTERM, stopping monitoring...");
    clearInterval(monitoringInterval);
    process.exit(0);
  });

  process.on("SIGINT", () => {
    console.log("[Trends] Received SIGINT, stopping monitoring...");
    clearInterval(monitoringInterval);
    process.exit(0);
  });
}

/**
 * Stop the trend monitoring service
 */
export function stopTrendMonitoring(): void {
  console.log("[Trends] Stopping trend monitoring service...");
  isMonitoring = false;
}

export { detectDesignStyle, extractImageUrls };
