import Link from "next/link";
import {Clock, Users, Coins, Zap} from "lucide-react";
import {cn, formatRelativeTime} from "@/lib/utils";
import {Badge} from "@/components/ui/badge";
import {Card} from "@/components/ui/card";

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
		presenter: {name: string; subscriptionTier: string};
		_count: {participants: number};
	};
	compact?: boolean;
}

const statusConfig = {
	LIVE: {label: "Live Now", className: "bg-red-500 text-white animate-pulse"},
	SCHEDULED: {label: "Upcoming", className: "bg-blue-500 text-white"},
	COMPLETED: {
		label: "Completed",
		className: "bg-muted text-muted-foreground",
	},
	CANCELLED: {
		label: "Cancelled",
		className: "bg-muted text-muted-foreground",
	},
};

export function SessionCard({session, compact = false}: SessionCardProps) {
	const status =
		statusConfig[session.status as keyof typeof statusConfig] ??
		statusConfig.SCHEDULED;
	const spotsLeft = session.maxAudienceSize - session._count.participants;

	return (
		<Link href={`/sessions/${session.id}`}>
			<Card
				className={cn(
					"group card-hover cursor-pointer p-5",
					session.status === "LIVE" &&
						"border-red-200 dark:border-red-900/50",
				)}
			>
				{/* Header */}
				<div className="flex items-start justify-between gap-2 mb-3">
					<div className="flex-1 min-w-0">
						<h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
							{session.title}
						</h3>
						<p className="text-sm text-muted-foreground mt-0.5">
							{session.topic}
						</p>
					</div>
					<Badge
						className={cn(
							"shrink-0 text-xs font-semibold",
							status.className,
						)}
					>
						{status.label}
					</Badge>
				</div>

				{/* Presenter */}
				<div className="mb-3 flex min-w-0 items-center gap-2">
					<div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
						{session.presenter.name[0]}
					</div>
					<span className="min-w-0 truncate text-sm text-muted-foreground">
						{session.presenter.name}
					</span>
					{session.presenter.subscriptionTier === "PRO" && (
						<Badge
							variant="outline"
							className="text-xs text-accent border-accent/30 py-0"
						>
							Pro
						</Badge>
					)}
				</div>

				{!compact && (
					<div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
						<span className="flex shrink-0 items-center gap-1">
							<Clock className="size-3.5 shrink-0" />
							{session.durationMinutes}min
						</span>
						<span className="flex min-w-0 items-center gap-1">
							<Users className="size-3.5 shrink-0" />
							<span className="truncate">
								{session._count.participants}/{session.maxAudienceSize}
							</span>
							{spotsLeft <= 2 && spotsLeft > 0 && (
								<span className="ml-1 shrink-0 font-medium text-orange-500">
									{spotsLeft} left!
								</span>
							)}
						</span>
						<span className="flex basis-full shrink-0 items-center gap-1 sm:ml-auto sm:basis-auto sm:justify-end">
							{session.status === "LIVE" ? (
								<span className="flex items-center gap-1 font-semibold text-red-500">
									<Zap className="size-3.5 shrink-0" />
									Join now
								</span>
							) : (
								<span className="flex min-w-0 items-center gap-1">
									<Clock className="size-3.5 shrink-0" />
									<span className="truncate">
										{formatRelativeTime(session.scheduledAt)}
									</span>
								</span>
							)}
						</span>
					</div>
				)}
			</Card>
		</Link>
	);
}
