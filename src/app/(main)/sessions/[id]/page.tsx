import {notFound} from "next/navigation";
import Link from "next/link";
import {ArrowLeft, Users, Clock, Coins, Video, Lock} from "lucide-react";
import {auth} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {Button} from "@/components/ui/button";
import {Badge} from "@/components/ui/badge";
import {Card} from "@/components/ui/card";
import {formatDate, formatTime, formatRelativeTime} from "@/lib/utils";
import {JoinButton} from "./JoinButton";
import {PresenterEndSessionButton} from "@/components/sessions/PresenterEndSessionButton";

export default async function SessionDetailPage({
	params,
}: {
	params: {id: string};
}) {
	const session = await auth();

	const presentationSession = await prisma.presentationSession.findUnique({
		where: {id: params.id},
		include: {
			presenter: {
				select: {
					id: true,
					name: true,
					avatarUrl: true,
					subscriptionTier: true,
				},
			},
			_count: {select: {participants: true, feedback: true}},
			participants: session?.user?.id
				? {
						where: {userId: session.user.id},
						select: {
							hasSubmittedFeedback: true,
							attendancePct: true,
							pointsEarned: true,
						},
					}
				: false,
		},
	});

	if (!presentationSession) notFound();

	const s = presentationSession;
	const isPresenter = session?.user?.id === s.presenterId;
	const userParticipation = (s as any).participants?.[0];
	const spotsLeft = s.maxAudienceSize - s._count.participants;
	const canJoin = s.status === "LIVE" && spotsLeft > 0 && !isPresenter;

	const statusConfig = {
		LIVE: "bg-red-500 text-white",
		SCHEDULED: "bg-blue-500 text-white",
		COMPLETED: "bg-muted text-muted-foreground",
		CANCELLED: "bg-muted text-muted-foreground",
	};

	return (
		<div className="w-full max-w-5xl mx-auto px-4 sm:px-6 max-w-3xl py-8">
			<Link
				href="/sessions"
				className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 text-sm"
			>
				<ArrowLeft className="w-4 h-4" /> Back to sessions
			</Link>

			<div className="space-y-6">
				{/* Main card */}
				<Card className="p-8">
					<div className="flex items-start justify-between gap-4 mb-4">
						<h1 className="text-3xl font-extrabold">{s.title}</h1>
						<Badge
							className={`shrink-0 ${statusConfig[s.status as any as keyof typeof statusConfig] ?? statusConfig.SCHEDULED}`}
						>
							{s.status === "LIVE"
								? "🔴 Live Now"
								: s.status.charAt(0) +
									s.status.slice(1).toLowerCase()}
						</Badge>
					</div>

					<div className="flex items-center gap-3 mb-6">
						<div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
							{s.presenter.name[0]}
						</div>
						<div>
							<Link
								href={`/profile/${s.presenter.id}`}
								className="font-semibold hover:text-primary transition-colors"
							>
								{s.presenter.name}
							</Link>
							<p className="text-sm text-muted-foreground">
								{s.topic}
							</p>
						</div>
					</div>

					{s.description && (
						<p className="text-muted-foreground leading-relaxed mb-6">
							{s.description}
						</p>
					)}

					<div className="grid grid-cols-3 gap-4 py-4 border-y border-border">
						<div className="text-center">
							<div className="flex items-center justify-center gap-1.5 text-muted-foreground mb-1">
								<Clock className="w-4 h-4" />
							</div>
							<p className="font-bold">{s.durationMinutes} min</p>
							<p className="text-xs text-muted-foreground">
								Duration
							</p>
						</div>
						<div className="text-center">
							<div className="flex items-center justify-center gap-1.5 text-muted-foreground mb-1">
								<Users className="w-4 h-4" />
							</div>
							<p className="font-bold">
								{s._count.participants}/{s.maxAudienceSize}
							</p>
							<p className="text-xs text-muted-foreground">
								Audience
							</p>
						</div>
						<div className="text-center">
							<div className="flex items-center justify-center gap-1.5 text-muted-foreground mb-1">
								<Coins className="w-4 h-4" />
							</div>
							<p className="font-bold">{s.pointsCost} pts</p>
							<p className="text-xs text-muted-foreground">
								Session cost
							</p>
						</div>
					</div>

					<div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
						<span>
							{formatDate(s.scheduledAt)} at{" "}
							{formatTime(s.scheduledAt)}
						</span>
						{s.status === "SCHEDULED" && (
							<span className="font-medium text-foreground">
								{formatRelativeTime(s.scheduledAt)}
							</span>
						)}
					</div>
				</Card>

				{/* Action area */}
				{s.status === "LIVE" && (
					<Card className="p-6 border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-950/20">
						<div className="flex items-center gap-3">
							<span className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
							<div className="flex-1">
								<p className="font-bold text-red-700 dark:text-red-400">
									This session is live!
								</p>
								<p className="text-sm text-red-600/80 dark:text-red-400/80">
									{spotsLeft > 0
										? `${spotsLeft} spot${spotsLeft > 1 ? "s" : ""} remaining`
										: "Session is full"}
								</p>
							</div>
							{isPresenter ? (
								<div className="flex flex-wrap items-center justify-end gap-2">
									<PresenterEndSessionButton
										sessionId={s.id}
										label="End session"
										variant="destructive"
									/>
									<Link href={`/sessions/${s.id}/room`}>
										<Button>
											<Video className="w-4 h-4" />
											Return to Room
										</Button>
									</Link>
								</div>
							) : canJoin && session?.user ? (
								<JoinButton sessionId={s.id} />
							) : !session?.user ? (
								<Link href="/login">
									<Button>Login to Join</Button>
								</Link>
							) : null}
						</div>
					</Card>
				)}

				{s.status === "SCHEDULED" && isPresenter && (
					<Card className="p-6">
						<p className="font-semibold mb-3">
							You're hosting this session
						</p>
						<div className="flex flex-col gap-3 sm:flex-row sm:items-center">
							<Link href={`/sessions/${s.id}/room`} className="flex-1">
								<Button size="lg" className="w-full">
									<Video className="w-4 h-4" />
									Open room & start
								</Button>
							</Link>
							<PresenterEndSessionButton
								sessionId={s.id}
								label="End without going live"
								variant="outline"
							/>
						</div>
						<p className="mt-3 text-xs text-muted-foreground">
							If you won&apos;t run this session, end it here so your dashboard stays accurate. Points spent to create the session are not refunded.
						</p>
					</Card>
				)}

				{s.status === "COMPLETED" &&
					userParticipation &&
					!userParticipation.hasSubmittedFeedback &&
					userParticipation.attendancePct >= 40 && (
						<Card className="p-6 border-accent/20 bg-accent/5">
							<p className="font-bold mb-1">Give your feedback</p>
							<p className="text-sm text-muted-foreground mb-4">
								You attended this session. Share your feedback
								and earn 15 points!
							</p>
							<Link href={`/sessions/${s.id}/feedback`}>
								<Button className="bg-accent hover:bg-accent/90 text-accent-foreground">
									Give Feedback (+15 pts)
								</Button>
							</Link>
						</Card>
					)}

				{s.isPrivate && (
					<div className="flex items-center gap-2 text-sm text-muted-foreground">
						<Lock className="w-4 h-4" />
						This is a private session.
					</div>
				)}
			</div>
		</div>
	);
}
