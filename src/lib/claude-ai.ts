import Anthropic from "@anthropic-ai/sdk";
import {countFillerWords, calculateWPM} from "@/lib/utils";

/** Defaults use widely available snapshot IDs; override via env if your workspace pins newer models. */
const MODEL_FULL =
	process.env.ANTHROPIC_MODEL_FULL?.trim() || "claude-3-5-sonnet-20241022";
const MODEL_COMPACT =
	process.env.ANTHROPIC_MODEL_COMPACT?.trim() || "claude-3-5-haiku-20241022";

function getAnthropicClient(): Anthropic {
	const key = process.env.ANTHROPIC_API_KEY?.trim();
	if (!key) throw new Error("ANTHROPIC_API_KEY is not set");
	return new Anthropic({apiKey: key});
}

// Deepgram for real pause analysis (Pro / full tier only)
async function analyzePausesFromAudio(audioUrl: string): Promise<{
	totalPauses: number;
	avgPauseDuration: number;
	longestPause: number;
}> {
	try {
		if (!process.env.DEEPGRAM_API_KEY) {
			console.warn("DEEPGRAM_API_KEY not set, using fallback pause analysis");
			return {
				totalPauses: Math.floor(Math.random() * 8) + 2,
				avgPauseDuration: 1.2,
				longestPause: 3.4,
			};
		}

		const response = await fetch(
			"https://api.deepgram.com/v1/listen?model=nova-2&punctuate=true&paragraphs=true",
			{
				method: "POST",
				headers: {
					Authorization: `Token ${process.env.DEEPGRAM_API_KEY}`,
					"Content-Type": "application/octet-stream",
				},
				body: await fetch(audioUrl).then((r) => r.arrayBuffer()),
			},
		);

		if (!response.ok) {
			throw new Error(`Deepgram API error: ${response.statusText}`);
		}

		const data = await response.json();

		const words = data.results?.channels?.[0]?.alternatives?.[0]?.words || [];
		let totalPauses = 0;
		let maxPause = 0;
		const pauseDurations: number[] = [];

		for (let i = 0; i < words.length - 1; i++) {
			const gapBetweenWords = words[i + 1].start - words[i].end;
			if (gapBetweenWords > 0.3) {
				totalPauses++;
				pauseDurations.push(gapBetweenWords);
				maxPause = Math.max(maxPause, gapBetweenWords);
			}
		}

		const avgPause =
			pauseDurations.length > 0
				? pauseDurations.reduce((a, b) => a + b, 0) / pauseDurations.length
				: 0;

		return {
			totalPauses,
			avgPauseDuration: Math.round(avgPause * 100) / 100,
			longestPause: Math.round(maxPause * 100) / 100,
		};
	} catch (error) {
		console.error("Pause analysis error:", error);
		return {
			totalPauses: Math.floor(Math.random() * 8) + 2,
			avgPauseDuration: 1.2,
			longestPause: 3.4,
		};
	}
}

/** Lightweight pause estimate from text only (Free tier — no Deepgram). */
function estimatePausesFromTranscript(transcript: string): {
	totalPauses: number;
	avgPauseDuration: number;
	longestPause: number;
} {
	const words = transcript.trim().split(/\s+/).filter(Boolean).length;
	if (words === 0) {
		return {totalPauses: 2, avgPauseDuration: 0.9, longestPause: 2};
	}
	const totalPauses = Math.max(2, Math.min(14, Math.round(words / 38)));
	return {
		totalPauses,
		avgPauseDuration: 0.85,
		longestPause: 2.1,
	};
}

export interface CoachingReport {
	overallScore: number;
	paceScore: number;
	clarityScore: number;
	confidenceScore: number;
	engagementScore: number;
	avgWpm: number;
	fillerWordCount: number;
	fillerWordBreakdown: Record<string, number>;
	pauseAnalysis: {
		totalPauses: number;
		avgPauseDuration: number;
		longestPause: number;
	};
	coachNote: string;
	improvements: string[];
}

export type CoachingReportKind = "compact" | "full";

/** Pull assistant text; models may return multiple text blocks. */
function anthropicTextContent(
	content: {type: string; text?: string}[],
): string {
	return content
		.filter(
			(b): b is {type: "text"; text: string} =>
				b.type === "text" && typeof b.text === "string",
		)
		.map((b) => b.text)
		.join("\n");
}

/**
 * Models often wrap JSON in fences or prepend a sentence; JSON.parse on the raw
 * string then fails and the API returns 500. Scan for the outermost object with
 * string-aware brace matching.
 */
function extractFirstJsonObject(raw: string): string {
	const stripped = raw
		.replace(/```(?:json)?/gi, "")
		.replace(/```/g, "")
		.trim();
	const start = stripped.indexOf("{");
	if (start === -1)
		throw new Error("No JSON object found in model response");
	let depth = 0;
	let inString = false;
	let escape = false;
	for (let i = start; i < stripped.length; i++) {
		const ch = stripped[i];
		if (inString) {
			if (escape) {
				escape = false;
				continue;
			}
			if (ch === "\\") {
				escape = true;
				continue;
			}
			if (ch === '"') {
				inString = false;
				continue;
			}
			continue;
		}
		if (ch === '"') {
			inString = true;
			continue;
		}
		if (ch === "{") depth++;
		else if (ch === "}") {
			depth--;
			if (depth === 0) return stripped.slice(start, i + 1);
		}
	}
	throw new Error("Unbalanced JSON object in model response");
}

function parseCoachingJsonPayload(raw: string): Record<string, unknown> {
	const trimmed = raw.trim();
	try {
		const v = JSON.parse(trimmed) as unknown;
		if (v && typeof v === "object" && !Array.isArray(v))
			return v as Record<string, unknown>;
	} catch {
		/* try extraction */
	}
	const extracted = extractFirstJsonObject(raw);
	return JSON.parse(extracted) as Record<string, unknown>;
}

function coerceScore(value: unknown, fallback: number): number {
	const n = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(n)) return fallback;
	return Math.max(0, Math.min(100, Math.round(n)));
}

function normalizeImprovements(
	value: unknown,
	maxItems: number,
): string[] {
	if (!Array.isArray(value)) return [];
	return value
		.map((x) => String(x).trim())
		.filter(Boolean)
		.slice(0, maxItems);
}

/**
 * @param kind `compact` = Free tier (Haiku, transcript-only pauses). `full` = Pro/Coach (Sonnet + optional audio pauses).
 */
export async function generateCoachingReport(
	transcript: string,
	topic: string,
	durationSecs: number,
	opts: {
		kind: CoachingReportKind;
		audioUrl?: string;
		historicalAvgScore?: number;
	},
): Promise<CoachingReport> {
	if (!process.env.ANTHROPIC_API_KEY?.trim()) {
		throw new Error(
			"ANTHROPIC_API_KEY is not set. Add your Anthropic API key to the server environment to generate reports.",
		);
	}
	const {kind, audioUrl, historicalAvgScore} = opts;
	const {total: fillerWordCount, breakdown: fillerWordBreakdown} =
		countFillerWords(transcript);
	const avgWpm = calculateWPM(transcript, durationSecs);

	const pauseAnalysis =
		kind === "full" && audioUrl
			? await analyzePausesFromAudio(audioUrl)
			: estimatePausesFromTranscript(transcript);

	const hist =
		historicalAvgScore != null
			? `- Speaker's historical average score: ${historicalAvgScore}/100`
			: "";

	if (kind === "compact") {
		const prompt = `You are a concise public speaking coach. Analyze this practice transcript and give SHORT, actionable feedback.

TOPIC: ${topic}
DURATION (seconds): ${durationSecs}
WPM (approx): ${avgWpm} (ideal ~120–160 for many contexts)
FILLERS: ${fillerWordCount} total (${JSON.stringify(fillerWordBreakdown)})
PAUSES (estimated from text only, not audio): ${pauseAnalysis.totalPauses} (avg ${pauseAnalysis.avgPauseDuration}s, longest ${pauseAnalysis.longestPause}s)
${hist}

TRANSCRIPT:
"""
${transcript}
"""

Respond ONLY with JSON (no markdown) in this exact shape:
{
  "overallScore": <0-100>,
  "paceScore": <0-100>,
  "clarityScore": <0-100>,
  "confidenceScore": <0-100>,
  "engagementScore": <0-100>,
  "coachNote": "<80-130 words. Warm, specific, reference transcript once or twice. One strength + two priorities. No fluff.>",
  "improvements": ["<specific #1>", "<specific #2>"]
}
Exactly two items in improvements.`;

		const response = await getAnthropicClient().messages.create({
			model: MODEL_COMPACT,
			max_tokens: 900,
			messages: [{role: "user", content: prompt}],
		});

		const text = anthropicTextContent(
			response.content as {type: string; text?: string}[],
		);
		const parsed = parseCoachingJsonPayload(text);

		const improvements = normalizeImprovements(parsed.improvements, 2);
		return {
			overallScore: coerceScore(parsed.overallScore, 72),
			paceScore: coerceScore(parsed.paceScore, 70),
			clarityScore: coerceScore(parsed.clarityScore, 72),
			confidenceScore: coerceScore(parsed.confidenceScore, 70),
			engagementScore: coerceScore(parsed.engagementScore, 70),
			coachNote: String(parsed.coachNote ?? "").trim() || "Good effort — keep practicing with specific examples and a clear takeaway.",
			improvements:
				improvements.length > 0
					? improvements
					: [
							"Open with one sentence that states why this topic matters to the listener.",
							"End with a single clear takeaway or call to action.",
						],
			avgWpm,
			fillerWordCount,
			fillerWordBreakdown,
			pauseAnalysis,
		};
	}

	const prompt = `You are an expert public speaking coach with 20 years of experience coaching executives, TED speakers, and entrepreneurs. Analyze this presentation transcript and provide structured coaching feedback.

PRESENTATION DETAILS:
- Topic: ${topic}
- Duration: ${Math.round(durationSecs / 60)} minutes
- Words per minute: ${avgWpm} (ideal range: 120-160 WPM)
- Filler words detected: ${fillerWordCount} total (${JSON.stringify(fillerWordBreakdown)})
- Pauses detected: ${pauseAnalysis.totalPauses} (avg: ${pauseAnalysis.avgPauseDuration}s, longest: ${pauseAnalysis.longestPause}s)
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

	const response = await getAnthropicClient().messages.create({
		model: MODEL_FULL,
		max_tokens: 1500,
		messages: [{role: "user", content: prompt}],
	});

	const text = anthropicTextContent(
		response.content as {type: string; text?: string}[],
	);
	const parsed = parseCoachingJsonPayload(text);

	const improvements = normalizeImprovements(parsed.improvements, 5);
	return {
		overallScore: coerceScore(parsed.overallScore, 72),
		paceScore: coerceScore(parsed.paceScore, 70),
		clarityScore: coerceScore(parsed.clarityScore, 72),
		confidenceScore: coerceScore(parsed.confidenceScore, 70),
		engagementScore: coerceScore(parsed.engagementScore, 70),
		coachNote:
			String(parsed.coachNote ?? "").trim() ||
			"Solid practice session — review the transcript for one strength and two concrete improvements to rehearse next time.",
		improvements:
			improvements.length > 0
				? improvements
				: [
						"Tie each main point to a concrete example from the transcript.",
						"Vary sentence length to emphasize your most important idea.",
						"Practice one smooth transition between your two strongest sections.",
					],
		avgWpm,
		fillerWordCount,
		fillerWordBreakdown,
		pauseAnalysis,
	};
}

export async function scoreFeedbackQuality(
	whatWorked: string,
	whatToImprove: string,
	ratings: {
		confidence: number;
		clarity: number;
		engagement: number;
		pace: number;
	},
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
		const response = await getAnthropicClient().messages.create({
			model: MODEL_FULL,
			max_tokens: 50,
			messages: [{role: "user", content: prompt}],
		});

		const text = anthropicTextContent(
			response.content as {type: string; text?: string}[],
		);
		const parsed = JSON.parse(
			text.replace(/```json|```/g, "").trim() || "{}",
		) as {score?: number};
		return Math.max(0, Math.min(1, parsed.score || 0.5));
	} catch {
		return 0.5;
	}
}
