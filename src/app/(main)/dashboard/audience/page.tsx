import {redirect} from "next/navigation";
import Link from "next/link";
import {auth} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {Card} from "@/components/ui/card";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {formatDate, formatRelativeTime} from "@/lib/utils";
import {Users, MessageSquare, Coins, Calendar} from "lucide-react";

export default async function AudienceDashboardPage() {
	const session = await auth();
	if (!session?.user?.id) redirect("/login");

	const [participations, feedbackGiven, upcoming, transactions] =
		await Promise.all([
			prisma.sessionParticipant.findMany({
				where: {userId: session.user.id},
				include: {
					session: {
						include: {presenter: {select: {name: true}}},
					},
				},
				orderBy: {joinedAt: "desc"},
				take: 20,
			}),
			prisma.feedback.findMany({
				where: {audienceMemberId: session.user.id},
				include: {session: {select: {title: true, presenterId: true}}},
				orderBy: {createdAt: "desc"},
				take: 10,
			}),
			prisma.sessionParticipant.findMany({
				where: {
					userId: session.user.id,
					session: {status: "SCHEDULED"},
				},
				include: {
					session: {
						include: {presenter: {select: {name: true}}},
						select: {
							id: true,
							title: true,
							topic: true,
							scheduledAt: true,
							status: true,
							presenter: true,
						},
					},
				},
				orderBy: {session: {scheduledAt: "asc"}},
				take: 5,
			}),
			prisma.pointTransaction.findMany({
				where: {userId: session.user.id},
				orderBy: {createdAt: "desc"},
				take: 10,
			}),
		]);

	const totalPointsEarned = participations.reduce(
		(sum: number, p: any) => sum + p.pointsEarned,
		0,
	);
	const feedbackPts = feedbackGiven.length * 15;

	return (
		<div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-8 space-y-8">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-extrabold">
						Audience Dashboard
					</h1>
					<p className="text-muted-foreground">
						Your activity as an audience member
					</p>
				</div>
				<Link href="/dashboard">
					<Button variant="outline" size="sm">
						Presenter View
					</Button>
				</Link>
			</div>

			{/* Stats */}
			<div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
				{[
					{
						label: "Sessions Attended",
						value: participations.length,
						icon: Users,
					},
					{
						label: "Feedback Given",
						value: feedbackGiven.length,
						icon: MessageSquare,
					},
					{
						label: "Points from Attending",
						value: totalPointsEarned,
						icon: Coins,
					},
					{
						label: "Upcoming RSVPs",
						value: upcoming.length,
						icon: Calendar,
					},
				].map((s: any) => (
					<Card key={s.label} className="p-5">
						<div className="flex items-center justify-between mb-3">
							<p className="text-sm text-muted-foreground">
								{s.label}
							</p>
							<s.icon className="w-4 h-4 text-primary" />
						</div>
						<p className="text-2xl font-extrabold">{s.value}</p>
					</Card>
				))}
			</div>

			<div className="grid lg:grid-cols-2 gap-6">
				{/* Upcoming */}
				{upcoming.length > 0 && (
					<Card className="p-6">
						<h2 className="font-bold text-lg mb-4">
							Upcoming Sessions
						</h2>
						<div className="space-y-3">
							{upcoming.map((p: any) => (
								<Link
									key={p.id}
									href={`/sessions/${p.session.id}`}
								>
									<div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors">
										<div>
											<p className="font-medium text-sm">
												{p.session.title}
											</p>
											<p className="text-xs text-muted-foreground">
												by{" "}
												{
													(p.session as any).presenter
														.name
												}
											</p>
										</div>
										<span className="text-xs text-muted-foreground">
											{formatRelativeTime(
												(p.session as any).scheduledAt,
											)}
										</span>
									</div>
								</Link>
							))}
						</div>
					</Card>
				)}

				{/* Feedback given */}
				<Card className="p-6">
					<h2 className="font-bold text-lg mb-4">
						Feedback Submitted
					</h2>
					{feedbackGiven.length === 0 ? (
						<div className="text-center py-6">
							<p className="text-muted-foreground text-sm">
								No feedback given yet.
							</p>
							<Link
								href="/sessions"
								className="text-sm text-primary hover:underline mt-2 block"
							>
								Browse sessions →
							</Link>
						</div>
					) : (
						<div className="space-y-3">
							{feedbackGiven.map((f: any) => (
								<div
									key={f.id}
									className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
								>
									<div>
										<p className="font-medium text-sm">
											{f.session.title}
										</p>
										<p className="text-xs text-muted-foreground">
											{formatDate(f.createdAt)}
										</p>
									</div>
									<Badge
										variant="outline"
										className="text-green-600 border-green-600/30 text-xs"
									>
										+15 pts
									</Badge>
								</div>
							))}
						</div>
					)}
				</Card>
			</div>

			{/* Session history */}
			<Card className="p-6">
				<h2 className="font-bold text-lg mb-4">Session History</h2>
				{participations.length === 0 ? (
					<div className="text-center py-8">
						<p className="text-muted-foreground mb-4">
							You haven't attended any sessions yet.
						</p>
						<Link href="/sessions">
							<Button>Browse Sessions</Button>
						</Link>
					</div>
				) : (
					<div className="space-y-2">
						{participations.map((p: any) => (
							<Link key={p.id} href={`/sessions/${p.session.id}`}>
								<div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors">
									<div className="flex items-center gap-3">
										<div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
											{p.session.presenter.name[0]}
										</div>
										<div>
											<p className="font-medium text-sm">
												{p.session.title}
											</p>
											<p className="text-xs text-muted-foreground">
												by {p.session.presenter.name} ·{" "}
												{formatDate(p.joinedAt)}
											</p>
										</div>
									</div>
									<div className="text-right">
										<p className="text-sm font-semibold text-green-600">
											+{p.pointsEarned} pts
										</p>
										<p className="text-xs text-muted-foreground">
											{p.attendancePct.toFixed(0)}%
											attended
										</p>
									</div>
								</div>
							</Link>
						))}
					</div>
				)}
			</Card>
		</div>
	);
}
