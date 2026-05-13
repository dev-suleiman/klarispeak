import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { auth } from "@/lib/auth";

/**
 * Default: Gemini 2.0 Flash — generous free tier on Google AI Studio.
 * Override with GEMINI_MODEL (e.g. gemini-1.5-flash) if your key/region requires it.
 */
const DEFAULT_GEMINI_MODEL = "gemini-2.0-flash";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not set. Add a Google AI Studio key to enable Surprise me." },
      { status: 503 },
    );
  }

  const modelId = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelId });

    const prompt = `You help people rehearse spoken pieces out loud (presentations, stories, arguments, toasts, interviews).

Generate exactly ONE short topic title for their next solo practice (max 110 characters).

Rules:
- Output ONLY the topic text. No quotes. No bullets. No preamble or postscript.
- Rotate domains: often use education, healthcare, community, family life, arts & culture, sports, local government, nonprofits, faith groups, science for lay audiences, or personal reflection — not mostly startups or fundraising.
- One clear angle they can speak to for 2–4 minutes.
- Plain, concrete language. No buzzword soup.`;

    const result = await model.generateContent(prompt);
    const raw = result.response.text().trim();
    const oneLine = raw.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? raw;
    const stripped = oneLine.replace(/^["'`]+|["'`]+$/g, "").trim();
    const topic = stripped.slice(0, 120);

    if (topic.length < 6) {
      return NextResponse.json(
        { error: "Model returned an unusable topic. Try again." },
        { status: 502 },
      );
    }

    return NextResponse.json({ topic });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gemini request failed";
    console.error("suggest-topic:", message);
    return NextResponse.json(
      { error: message.includes("404") ? `Model "${modelId}" not found. Set GEMINI_MODEL to a model your key supports (e.g. gemini-1.5-flash).` : message },
      { status: 502 },
    );
  }
}
