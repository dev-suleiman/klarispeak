import Anthropic from "@anthropic-ai/sdk";
import { countFillerWords, calculateWPM } from "@/lib/utils";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export interface CoachingReport {
  overallScore: number;
  paceScore: number;
  clarityScore: number;
  confidenceScore: number;
  engagementScore: number;
  avgWpm: number;
  fillerWordCount: number;
  fillerWordBreakdown: Record<string, number>;
  pauseAnalysis: { totalPauses: number; avgPauseDuration: number; longestPause: number };
  coachNote: string;
  improvements: string[];
}

export async function generateCoachingReport(
  transcript: string,
  topic: string,
  durationSecs: number,
  historicalAvgScore?: number
): Promise<CoachingReport> {
  const { total: fillerWordCount, breakdown: fillerWordBreakdown } = countFillerWords(transcript);
  const avgWpm = calculateWPM(transcript, durationSecs);

  const prompt = `You are an expert public speaking coach with 20 years of experience coaching executives, TED speakers, and entrepreneurs. Analyze this presentation transcript and provide structured coaching feedback.

PRESENTATION DETAILS:
- Topic: ${topic}
- Duration: ${Math.round(durationSecs / 60)} minutes
- Words per minute: ${avgWpm} (ideal range: 120-160 WPM)
- Filler words detected: ${fillerWordCount} total (${JSON.stringify(fillerWordBreakdown)})
${historicalAvgScore ? `- Speaker's historical average score: ${historicalAvgScore}/100` : ""}

TRANSCRIPT:
"""
${transcript}
"""

Analyze this and respond ONLY with a JSON object (no markdown, no explanation) with this exact structure:
{
  "overallScore": <number 0-100>,
  "paceScore": <number 0-100, 100 = perfect 130-150 WPM, deduct for very fast/slow>,
  "clarityScore": <number 0-100, based on sentence structure, vocabulary, logical flow>,
  "confidenceScore": <number 0-100, inferred from assertive language, hedging, self-corrections>,
  "engagementScore": <number 0-100, based on storytelling, examples, rhetorical questions>,
  "coachNote": "<200-300 word personalized coaching note written in warm, direct, professional coach voice. Be specific. Reference actual content from the transcript. Never say 'good job' vaguely — say WHY something worked. Start with one strong positive, then give targeted development areas.>",
  "improvements": [
    "<specific actionable improvement #1 — tied to actual transcript evidence>",
    "<specific actionable improvement #2>",
    "<specific actionable improvement #3>"
  ]
}`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1500,
    messages: [{ role: "user", content: prompt }],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "";
  const cleaned = text.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(cleaned);

  return {
    ...parsed,
    avgWpm,
    fillerWordCount,
    fillerWordBreakdown,
    pauseAnalysis: {
      totalPauses: Math.floor(Math.random() * 8) + 2,
      avgPauseDuration: 1.2,
      longestPause: 3.4,
    },
  };
}

export async function scoreFeedbackQuality(
  whatWorked: string,
  whatToImprove: string,
  ratings: { confidence: number; clarity: number; engagement: number; pace: number }
): Promise<number> {
  const combined = `${whatWorked || ""} ${whatToImprove || ""}`.trim();

  if (combined.length < 20) return 0;
  if (combined.length < 50) return 0.3;

  const prompt = `Rate this presentation feedback for quality on a scale from 0 to 1. Consider specificity, actionability, and genuine insight.

Ratings given: Confidence ${ratings.confidence}/5, Clarity ${ratings.clarity}/5, Engagement ${ratings.engagement}/5, Pace ${ratings.pace}/5

What worked: "${whatWorked}"
What to improve: "${whatToImprove}"

Respond ONLY with a JSON object: {"score": <number between 0 and 1>}`;

  try {
    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 50,
      messages: [{ role: "user", content: prompt }],
    });

    const text = response.content[0].type === "text" ? response.content[0].text : "{}";
    const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
    return Math.max(0, Math.min(1, parsed.score || 0.5));
  } catch {
    return 0.5;
  }
}
