import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPoints(points: number): string {
  return points.toLocaleString();
}

export function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatTime(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

export function formatRelativeTime(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const diff = d.getTime() - now.getTime();
  const absDiff = Math.abs(diff);

  if (absDiff < 60000) return "just now";
  if (absDiff < 3600000) {
    const mins = Math.floor(absDiff / 60000);
    return diff > 0 ? `in ${mins}m` : `${mins}m ago`;
  }
  if (absDiff < 86400000) {
    const hours = Math.floor(absDiff / 3600000);
    return diff > 0 ? `in ${hours}h` : `${hours}h ago`;
  }
  const days = Math.floor(absDiff / 86400000);
  return diff > 0 ? `in ${days}d` : `${days}d ago`;
}

export function getPointsCost(durationMinutes: number, maxAudienceSize: number): number {
  // Simplified points system: BASIC (2 pts) for small sessions, PREMIUM (5 pts) for larger
  if (durationMinutes <= 10 && maxAudienceSize <= 5) return 2;
  if (durationMinutes <= 10 && maxAudienceSize <= 8) return 5;
  if (durationMinutes <= 15 && maxAudienceSize <= 5) return 2;
  if (durationMinutes <= 15 && maxAudienceSize <= 8) return 5;
  if (durationMinutes <= 60 && maxAudienceSize <= 25) return 5;
  return 5;
}

export function getLetterGrade(score: number): string {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-green-600";
  if (score >= 60) return "text-yellow-600";
  return "text-red-600";
}

export function isPaystackRegion(countryCode?: string): boolean {
  const paystackCountries = ["NG", "GH", "KE", "ZA", "EG", "CI", "TZ", "UG", "RW", "ZM", "SN", "CM"];
  return paystackCountries.includes(countryCode?.toUpperCase() ?? "");
}

export function generateInviteCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export function getAverageRating(ratings: number[]): number {
  if (!ratings.length) return 0;
  return ratings.reduce((a, b) => a + b, 0) / ratings.length;
}
/**
 * Points charged when a Free-tier user creates a live session (length + max audience).
 * Audience earn rates live in `points-economy.ts`; shop copy uses `liveSessionPointsCostRange()`.
 */
export function calculatePointsCost(durationMinutes: number, maxAudienceSize: number): number {
  const audienceFactor = Math.max(0, maxAudienceSize - 2) * 4;
  const durationPremium = durationMinutes >= 15 ? 10 : 0;
  return 10 + audienceFactor + durationPremium;
}

/** Min/max points to host a live session with current pricing rules (Free tier). */
export function liveSessionPointsCostRange(): { min: number; max: number } {
  return {
    min: calculatePointsCost(10, 2),
    max: calculatePointsCost(15, 8),
  };
}

export function countFillerWords(text: string): { total: number; breakdown: Record<string, number> } {
  const fillers = ["um", "uh", "like", "you know", "basically", "literally", "actually", "right", "so"];
  const lower = text.toLowerCase();
  const breakdown: Record<string, number> = {};
  for (const word of fillers) {
    const matches = lower.match(new RegExp(`\\b${word}\\b`, "g"));
    if (matches?.length) breakdown[word] = matches.length;
  }
  const total = Object.values(breakdown).reduce((a, b) => a + b, 0);
  return { total, breakdown };
}

export function calculateWPM(transcript: string, durationSecs: number): number {
  const words = transcript.trim().split(/\s+/).filter(Boolean).length;
  const minutes = durationSecs / 60;
  return minutes > 0 ? Math.round(words / minutes) : 0;
}
