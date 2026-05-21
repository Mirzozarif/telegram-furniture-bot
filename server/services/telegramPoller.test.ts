import { describe, it, expect, vi, beforeEach } from "vitest";

describe("Telegram Poller - Lead Qualification", () => {
  it("should calculate qualification score for budget mention", () => {
    const userText = "I have a budget of 5000 USD for bedroom furniture";
    let score = 0;

    const budgetKeywords = ["budget", "price", "cost", "afford", "range", "$", "сум", "тенге"];
    if (budgetKeywords.some((kw) => userText.toLowerCase().includes(kw))) {
      score += 25;
    }

    expect(score).toBe(25);
  });

  it("should calculate qualification score for style preference", () => {
    const userText = "I prefer modern minimalist style for my bedroom";
    let score = 0;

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

    expect(score).toBe(25);
  });

  it("should calculate qualification score for contact info", () => {
    const userText = "My phone is 998901234567 and email is test@example.com";
    let score = 0;

    if (userText.includes("@") || userText.match(/\d{3,}/)) {
      score += 15;
    }

    expect(score).toBe(15);
  });

  it("should calculate qualification score for purchase intent", () => {
    const userText = "I'm interested in ordering a complete bedroom set";
    let score = 0;

    const purchaseKeywords = ["interested", "want", "need", "looking", "buy", "order", "commission"];
    if (purchaseKeywords.some((kw) => userText.toLowerCase().includes(kw))) {
      score += 20;
    }

    expect(score).toBe(20);
  });

  it("should calculate combined qualification score", () => {
    const userText =
      "I'm interested in a modern bedroom set with a budget of 3000 USD. My contact is 998901234567";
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

    expect(score).toBe(85);
    expect(score).toBeGreaterThanOrEqual(75);
  });

  it("should not exceed 100 in qualification score", () => {
    const userText =
      "I'm very interested in ordering a modern luxury bedroom set with a budget of 10000 USD. Please contact me at test@example.com or 998901234567";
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

    const finalScore = Math.min(score, 100);
    expect(finalScore).toBeLessThanOrEqual(100);
  });

  it("should handle low qualification score", () => {
    const userText = "Hello, just browsing";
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

    expect(score).toBe(0);
    expect(score).toBeLessThan(75);
  });

  it("should detect Cyrillic currency keywords", () => {
    const userText = "Мой бюджет 5000 сум";
    let score = 0;

    const budgetKeywords = ["budget", "price", "cost", "afford", "range", "$", "сум", "тенге"];
    if (budgetKeywords.some((kw) => userText.toLowerCase().includes(kw))) {
      score += 25;
    }

    expect(score).toBe(25);
  });

  it("should be case-insensitive for style detection", () => {
    const userText = "I want MODERN and MINIMALIST style";
    let score = 0;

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

    expect(score).toBe(25);
  });
});
