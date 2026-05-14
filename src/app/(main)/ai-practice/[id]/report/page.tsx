import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ArrowLeft, Brain, Target, Zap, Clock, ArrowRight, RotateCcw } from "lucide-react";
import { getLetterGrade, formatDate } from "@/lib/utils";

function toNum(v: unknown, fallback = 0): number {
	const n = typeof v === "number" ? v : Number(v);
	return Number.isFinite(n) ? n : fallback;
}

function asStringArray(v: unknown): string[] {
	return Array.isArray(v)
		? v.map((x) => String(x).trim()).filter(Boolean)
		: [];
}

function asFillers(v: unknown): Record<string, number> {
	if (!v || typeof v !== "object" || Array.isArray(v)) return {};
	const out: Record<string, number> = {};
	for (const [k, val] of Object.entries(v)) {
		const n = typeof val === "number" ? val : Number(val);
		if (Number.isFinite(n) && n > 0) out[k] = n;
	}
	return out;
}

function toPauseAnalysis(v: unknown): {
	totalPauses: number;
	avgPauseDuration: number;
	longestPause: number;
} {
	const base = {totalPauses: 0, avgPauseDuration: 0, longestPause: 0};
	if (!v || typeof v !== "object" || Array.isArray(v)) return base;
	const o = v as Record<string, unknown>;
	return {
		totalPauses: toNum(o.totalPauses, 0),
		avgPauseDuration: toNum(o.avgPauseDuration, 0),
		longestPause: toNum(o.longestPause, 0),
	};
}

function ScoreRing({ score, size = 80 }: { score: number; size?: number }) {
  const r = (size / 2) - 6;
  const circ = 2 * Math.PI * r;
  const pct = score / 100;
  const color = score >= 80 ? "#e5ff00" : score >= 60 ? "#ff6b35" : "#ef4444";
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="5"
          strokeDasharray={`${circ * pct} ${circ}`} strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display font-800 text-xl" style={{ color }}>{score.toFixed(0)}</span>
      </div>
    </div>
  );
}

function DimBar({ label, score }: { label: string; score: number }) {
  const color = score >= 80 ? "#e5ff00" : score >= 60 ? "#ff6b35" : "#ef4444";
  return (
    <div>
      <div className="flex justify-between text-sm mb-2">
        <span className="font-medium" style={{ color: "rgba(255,255,255,0.7)" }}>{label}</span>
        <span className="font-bold" style={{ color }}>{score.toFixed(0)}/100</span>
      </div>
      <div className="h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
        <div className="h-full rounded-full transition-all duration-1000"
          style={{ width: `${score}%`, background: color, boxShadow: `0 0 8px ${color}40` }} />
      </div>
    </div>
  );
}

export default async function AIReportPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const aiSession = await prisma.aISession.findUnique({
    where: { id: params.id },
    include: { report: true },
  });
  if (!aiSession || aiSession.userId !== session.user.id) notFound();

  if (!aiSession.report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 rounded-full border-2 border-t-transparent mx-auto mb-4 animate-spin" style={{ borderColor: "rgba(229,255,0,0.2)", borderTopColor: "#e5ff00" }} />
          <p style={{ color: "rgba(255,255,255,0.4)" }}>Generating your report...</p>
        </div>
      </div>
    );
  }

  const r = aiSession.report;
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { subscriptionTier: true },
  });
  const canExport =
    dbUser?.subscriptionTier === "PRO" || dbUser?.subscriptionTier === "COACH";
  const isCompact =
    (r as { reportTier?: string }).reportTier === "COMPACT";

  const overallScore = toNum(r.overallScore);
  const paceScore = toNum(r.paceScore);
  const clarityScore = toNum(r.clarityScore);
  const confidenceScore = toNum(r.confidenceScore);
  const engagementScore = toNum(r.engagementScore);
  const avgWpm = toNum(r.avgWpm);
  const fillerWordCount = Math.round(toNum(r.fillerWordCount));

  const grade = getLetterGrade(overallScore);
  const fillerBreakdown = asFillers(r.fillerWordBreakdown);
  const improvements = asStringArray(r.improvements);
  const pauseAnalysis = toPauseAnalysis(r.pauseAnalysis);

  const gradeColor = overallScore >= 80 ? "#e5ff00" : overallScore >= 60 ? "#ff6b35" : "#ef4444";

  return (
    <div className="min-h-screen px-5 py-12 pb-28 md:pb-12" style={{ color: "#fafafa" }}>
      <div className="w-full max-w-3xl mx-auto">
        {/* Back */}
        <Link href="/ai-practice" className="inline-flex items-center gap-2 text-sm mb-8 transition-colors"
          style={{ color: "rgba(255,255,255,0.4)" }}>
          <ArrowLeft className="w-4 h-4" /> Back to studio
        </Link>

        {isCompact ? (
          <div className="mb-6 rounded-2xl px-4 py-3 text-sm" style={{ background: "rgba(229,255,0,0.08)", border: "1px solid rgba(229,255,0,0.2)", color: "rgba(255,255,255,0.85)" }}>
            <span className="font-semibold text-[#e5ff00]">Free insight report.</span>{" "}
            You get scores, a concise debrief, and two focus areas (transcript-based pacing — no audio-deep analysis).
            {" "}
            <Link href="/pricing" className="underline font-medium text-white hover:text-[#e5ff00]">Upgrade to Pro</Link>
            {" "}for full coach debriefs, audio-aware pause analysis, compare takes, and report export.
          </div>
        ) : null}

        {canExport ? (
          <div className="mb-6">
            <a
              href={`/api/ai-sessions/${params.id}/export`}
              className="inline-flex rounded-xl border px-4 py-2 text-sm font-semibold transition-colors hover:border-[rgba(229,255,0,0.35)]"
              style={{ borderColor: "rgba(255,255,255,0.12)", color: "#e5ff00" }}
            >
              Download report (.md)
            </a>
          </div>
        ) : null}
        <div className="relative rounded-3xl p-8 mb-6 overflow-hidden"
          style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: `radial-gradient(ellipse at 20% 50%, ${gradeColor}08 0%, transparent 60%)` }} />
          <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="flex items-center gap-5">
              <ScoreRing score={overallScore} size={90} />
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-display font-800 text-6xl" style={{ color: gradeColor }}>{grade}</span>
                  <div>
                    <p className="font-display font-700 text-xl text-white">Overall Score</p>
                    <p className="text-sm" style={{ color: "rgba(255,255,255,0.35)" }}>{overallScore.toFixed(1)}/100</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="sm:ml-auto grid grid-cols-2 gap-3 text-center">
              <div className="px-4 py-3 rounded-xl" style={{ background: "rgba(255,255,255,0.04)" }}>
                <p className="font-display font-700 text-xl text-white">{avgWpm.toFixed(0)}</p>
                <p className="text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>WPM</p>
              </div>
              <div className="px-4 py-3 rounded-xl" style={{ background: "rgba(255,255,255,0.04)" }}>
                <p className="font-display font-700 text-xl text-white">{fillerWordCount}</p>
                <p className="text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>Fillers</p>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-4" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.3)" }}>
              {aiSession.topic} · {formatDate(aiSession.createdAt)} · {Math.round(aiSession.durationSecs / 60)} min
            </p>
          </div>
        </div>

        {/* Dimensions */}
        <div className="rounded-2xl p-7 mb-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <h2 className="font-display font-700 text-xl text-white mb-6">Dimension Scores</h2>
          <div className="space-y-5">
            <DimBar label="Pace" score={paceScore} />
            <DimBar label="Clarity" score={clarityScore} />
            <DimBar label="Confidence" score={confidenceScore} />
            <DimBar label="Engagement" score={engagementScore} />
          </div>
        </div>

        {/* Long-form coaching debrief from the model */}
        <div className="rounded-2xl p-7 mb-5 relative overflow-hidden"
          style={{ background: "rgba(229,255,0,0.02)", border: "1px solid rgba(229,255,0,0.1)" }}>
          <div className="absolute top-0 right-0 w-32 h-32 rounded-bl-full opacity-10"
            style={{ background: "radial-gradient(circle, #e5ff00, transparent)" }} />
          <div className="flex items-center gap-2 mb-4">
            <Brain className="w-5 h-5" style={{ color: "#e5ff00" }} />
            <h2 className="font-display font-700 text-xl text-white">Debrief</h2>
          </div>
          <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: "rgba(255,255,255,0.6)", fontFamily: "var(--font-sans)" }}>
            {r.coachNote}
          </p>
        </div>

        {/* Improvements */}
        <div className="rounded-2xl p-7 mb-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="flex items-center gap-2 mb-5">
            <Target className="w-5 h-5" style={{ color: "#ff6b35" }} />
            <h2 className="font-display font-700 text-xl text-white">Things to work on</h2>
          </div>
          <div className="space-y-4">
            {improvements.map((item, i) => (
              <div key={i} className="flex gap-4">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 font-display font-700 text-sm"
                  style={{ background: "rgba(255,107,53,0.1)", color: "#ff6b35", border: "1px solid rgba(255,107,53,0.15)" }}>
                  {i + 1}
                </div>
                <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.6)" }}>{item}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Filler words */}
        {fillerWordCount > 0 && (
          <div className="rounded-2xl p-7 mb-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="flex items-center gap-2 mb-4">
              <Zap className="w-5 h-5" style={{ color: "#ff6b35" }} />
              <h2 className="font-display font-700 text-xl text-white">Filler Words</h2>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              {Object.entries(fillerBreakdown).map(([word, count]) => (
                <div key={word} className="px-3 py-2 rounded-xl text-center"
                  style={{ background: "rgba(255,107,53,0.08)", border: "1px solid rgba(255,107,53,0.15)" }}>
                  <p className="font-bold text-sm" style={{ color: "#ff6b35" }}>×{count}</p>
                  <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>&ldquo;{word}&rdquo;</p>
                </div>
              ))}
            </div>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.3)" }}>
              {fillerWordCount < 5 ? "Solid control. A handful of fillers is totally normal." : "Replace filler words with a confident 1-2 second pause instead."}
            </p>
          </div>
        )}

        {/* Pause analysis */}
        {pauseAnalysis.totalPauses > 0 && !isCompact ? (
          <div className="rounded-2xl p-7 mb-5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5" style={{ color: "#60a5fa" }} />
              <h2 className="font-display font-700 text-xl text-white">Pause Analysis</h2>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { v: pauseAnalysis.totalPauses, l: "Pauses" },
                { v: `${pauseAnalysis.avgPauseDuration.toFixed(1)}s`, l: "Avg length" },
                { v: `${pauseAnalysis.longestPause.toFixed(1)}s`, l: "Longest" },
              ].map(m => (
                <div key={m.l} className="py-3 rounded-xl" style={{ background: "rgba(255,255,255,0.03)" }}>
                  <p className="font-display font-700 text-xl text-white">{m.v}</p>
                  <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>{m.l}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <Link
            href="/ai-practice"
            className="flex-1 inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-colors"
            style={{
              background: "rgba(255,255,255,0.05)",
              color: "rgba(255,255,255,0.7)",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <RotateCcw className="w-4 h-4" /> Practice Again
          </Link>
          <Link
            href="/dashboard"
            className="flex-1 inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-opacity hover:opacity-90"
            style={{ background: "#e5ff00", color: "#09090b" }}
          >
            Dashboard <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
