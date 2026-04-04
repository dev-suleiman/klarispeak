import type { User, PresentationSession, SessionParticipant, Feedback, PointTransaction, AISession, AIReport } from "@prisma/client";

export type { User, PresentationSession, SessionParticipant, Feedback, PointTransaction, AISession, AIReport };

export type SessionWithPresenter = PresentationSession & {
  presenter: Pick<User, "id" | "name" | "avatarUrl">;
  _count: { participants: number; feedback: number };
};

export type SessionWithDetails = PresentationSession & {
  presenter: Pick<User, "id" | "name" | "avatarUrl" | "bio">;
  participants: (SessionParticipant & { user: Pick<User, "id" | "name" | "avatarUrl"> })[];
  feedback: Feedback[];
  _count: { participants: number; feedback: number };
};

export type FeedbackWithUser = Feedback & {
  audienceMember: Pick<User, "id" | "name" | "avatarUrl">;
};

export type AISessionWithReport = AISession & {
  report: AIReport | null;
};

export type PresenterStats = {
  totalSessions: number;
  avgScore: number;
  totalAudience: number;
  avgScores: { confidence: number; clarity: number; engagement: number; pace: number };
  scoreHistory: Array<{ date: string; score: number }>;
};

export type ApiResponse<T = unknown> = { success: true; data: T } | { success: false; error: string };
export type SessionFilter = "all" | "live" | "upcoming" | "completed";
export type SubscriptionTier = "FREE" | "PRO" | "COACH";
