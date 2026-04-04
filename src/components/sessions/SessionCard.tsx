import Link from "next/link";
import { Clock, Users, Coins, Zap } from "lucide-react";
import { cn, formatRelativeTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface SessionCardProps {
  session: {
    id: string;
    title: string;
    topic: string;
    durationMinutes: number;
    maxAudienceSize: number;
    status: string;
    scheduledAt: Date | string;
    pointsCost: number;
    presenter: { name: string; subscriptionTier: string };
    _count: { participants: number };
  };
  compact?: boolean;
}

const statusConfig = {
  LIVE: { label: "Live Now", className: "bg-red-500 text-white animate-pulse" },
  SCHEDULED: { label: "Upcoming", className: "bg-blue-500 text-white" },
  COMPLETED: { label: "Completed", className: "bg-muted text-muted-foreground" },
  CANCELLED: { label: "Cancelled", className: "bg-muted text-muted-foreground" },
};

export function SessionCard({ session, compact = false }: SessionCardProps) {
  const status = statusConfig[session.status as keyof typeof statusConfig] ?? statusConfig.SCHEDULED;
  const spotsLeft = session.maxAudienceSize - session._count.participants;

  return (
    <Link href={`/sessions/${session.id}`}>
      <Card className={cn(
        "group card-hover cursor-pointer p-5",
        session.status === "LIVE" && "border-red-200 dark:border-red-900/50"
      )}>
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
              {session.title}
            </h3>
            <p className="text-sm text-muted-foreground mt-0.5">{session.topic}</p>
          </div>
          <Badge className={cn("shrink-0 text-xs font-semibold", status.className)}>
            {status.label}
          </Badge>
        </div>

        {/* Presenter */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">
            {session.presenter.name[0]}
          </div>
          <span className="text-sm text-muted-foreground">{session.presenter.name}</span>
          {session.presenter.subscriptionTier === "PRO" && (
            <Badge variant="outline" className="text-xs text-accent border-accent/30 py-0">Pro</Badge>
          )}
          {session.presenter.subscriptionTier === "COACH" && (
            <Badge variant="outline" className="text-xs text-primary border-primary/30 py-0">Coach</Badge>
          )}
        </div>

        {!compact && (
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {session.durationMinutes}min
            </span>
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              {session._count.participants}/{session.maxAudienceSize}
              {spotsLeft <= 2 && spotsLeft > 0 && (
                <span className="text-orange-500 font-medium ml-1">{spotsLeft} left!</span>
              )}
            </span>
            <span className="flex items-center gap-1 ml-auto">
              {session.status === "LIVE" ? (
                <span className="text-red-500 font-semibold flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5" />
                  Join now
                </span>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5" />
                  {formatRelativeTime(session.scheduledAt)}
                </>
              )}
            </span>
          </div>
        )}
      </Card>
    </Link>
  );
}
