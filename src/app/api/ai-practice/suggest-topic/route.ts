import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { auth } from "@/lib/auth";
import { randomPracticeTopic } from "@/data/practice-topic-pool";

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

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  // No key: still return a usable topic so the client does not error or 503.
  if (!apiKey) {
    return NextResponse.json({
      topic: randomPracticeTopic(),
      source: "local_pool" as const,
    });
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
      return NextResponse.json({
        topic: randomPracticeTopic(),
        source: "local_pool" as const,
        note: "Model returned an unusable topic; using a built-in topic.",
      });
    }

    return NextResponse.json({ topic });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gemini request failed";
    console.error("suggest-topic:", message);
    return NextResponse.json({
      topic: randomPracticeTopic(),
      source: "local_pool" as const,
      note: message.includes("404")
        ? `Model "${modelId}" not found; set GEMINI_MODEL. Using a built-in topic.`
        : "Using a built-in topic after AI suggestion failed.",
    });
  }
}
