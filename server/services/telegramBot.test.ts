import { describe, it, expect, beforeAll } from "vitest";

describe("Telegram Bot Token Validation", () => {
  let botToken: string;

  beforeAll(() => {
    botToken = process.env.TELEGRAM_BOT_TOKEN || "";
  });

  it("should have a valid bot token format", () => {
    expect(botToken).toBeTruthy();
    expect(botToken).toMatch(/^\d+:[\w-]+$/);
  });

  it("should have bot token with colon separator", () => {
    const parts = botToken.split(":");
    expect(parts).toHaveLength(2);
    expect(parts[0]).toMatch(/^\d+$/);
    expect(parts[1]).toBeTruthy();
  });

  it("should have Telegram API ID", () => {
    const apiId = process.env.TELEGRAM_API_ID;
    expect(apiId).toBeTruthy();
    expect(apiId).toMatch(/^\d+$/);
  });

  it("should have Telegram API Hash", () => {
    const apiHash = process.env.TELEGRAM_API_HASH;
    expect(apiHash).toBeTruthy();
    expect(apiHash).toMatch(/^[a-f0-9]{32}$/);
  });

  it("should validate bot token structure matches Telegram format", () => {
    const [botId, botSecret] = botToken.split(":");
    expect(parseInt(botId)).toBeGreaterThan(0);
    expect(botSecret.length).toBeGreaterThan(20);
  });
});
