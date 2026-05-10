import { Router, type Request, type Response } from "express";
const router = Router();

// POST /api/chat — AI chatbot using Claude
router.post("/", async (req: Request, res: Response) => {
  const { message, history = [] } = req.body ?? {};
  if (!message) { res.status(400).json({ error: "message required" }); return; }

  // System prompt for ZestRush chatbot
  const systemPrompt = `You are ZestRush Support Bot, a friendly and helpful food delivery assistant for ZestRush — Pakistan's fastest food delivery service. You help customers with:
- Order tracking and status
- Menu recommendations
- Delivery times (usually 25-30 minutes)
- Payment methods (JazzCash, EasyPaisa, cards, cash)
- Restaurant partnerships
- Complaints and refunds

Keep replies concise (2-3 sentences max). Use a warm, professional tone. Mention Pakistani food items when relevant. If asked about specific order status, ask for their order ID.`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY || "",
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 200,
        system: systemPrompt,
        messages: [
          ...(Array.isArray(history) ? history.slice(-6) : []),
          { role: "user", content: String(message) },
        ],
      }),
    });
    const data = await response.json() as { content?: Array<{text: string}> };
    const reply = data.content?.[0]?.text || "Thanks for reaching out! How can I help you today?";
    res.json({ reply });
  } catch (e) {
    res.json({ reply: "I'm sorry, I'm having trouble connecting. Please try again or call us at +92 42 3578 0000." });
  }
});

export default router;
