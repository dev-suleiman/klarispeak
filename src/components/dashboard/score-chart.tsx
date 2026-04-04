"use client";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface FeedbackEntry {
  confidenceRating: number;
  clarityRating: number;
  engagementRating: number;
  paceRating: number;
  sessionId: string;
  createdAt: Date | string;
}

interface Session {
  id: string;
  title: string;
  scheduledAt: Date | string;
}

interface ScoreChartProps {
  feedback: FeedbackEntry[];
  sessions: Session[];
}

export function ScoreChart({ feedback, sessions }: ScoreChartProps) {
  // Group feedback by session and compute averages
  const sessionMap = new Map(sessions.map(s => [s.id, s]));
  const bySession = feedback.reduce<Record<string, FeedbackEntry[]>>((acc, f) => {
    (acc[f.sessionId] ??= []).push(f);
    return acc;
  }, {});

  const data = Object.entries(bySession)
    .map(([sessionId, entries]) => {
      const s = sessionMap.get(sessionId);
      const avg = (key: keyof FeedbackEntry) =>
        (entries.reduce((sum, e) => sum + (e[key] as number), 0) / entries.length) * 20; // convert 1-5 to 0-100
      return {
        name: s?.title?.slice(0, 15) + "…" ?? sessionId.slice(0, 8),
        Confidence: +avg("confidenceRating").toFixed(1),
        Clarity: +avg("clarityRating").toFixed(1),
        Engagement: +avg("engagementRating").toFixed(1),
        Pace: +avg("paceRating").toFixed(1),
      };
    })
    .slice(-6); // last 6 sessions

  const colors = {
    Confidence: "hsl(var(--primary))",
    Clarity: "hsl(var(--accent))",
    Engagement: "#22c55e",
    Pace: "#3b82f6",
  };

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
        <Tooltip
          contentStyle={{
            background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "8px",
            fontSize: 12,
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {Object.entries(colors).map(([key, color]) => (
          <Line key={key} type="monotone" dataKey={key} stroke={color} strokeWidth={2} dot={{ r: 3 }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
