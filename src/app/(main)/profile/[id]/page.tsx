import {notFound} from "next/navigation";
import {prisma} from "@/lib/db";
import {auth} from "@/lib/auth";
import {Card} from "@/components/ui/card";
import {Badge} from "@/components/ui/badge";
import {SessionCard} from "@/components/sessions/SessionCard";
import {Star, Users, Calendar} from "lucide-react";
import {formatDate} from "@/lib/utils";

export default async function ProfilePage({params}: {params: {id: string}}) {
	const currentSession = await auth();

	const user = await prisma.user.findUnique({
		where: {id: params.id},
		select: {
			id: true,
			name: true,
			bio: true,
			avatarUrl: true,
			subscriptionTier: true,
			createdAt: true,
			_count: {select: {hostedSessions: true, participations: true}},
		},
	});

	if (!user) notFound();

	const sessions = await prisma.presentationSession.findMany({
		where: {presenterId: params.id, isPrivate: false},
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
		},
		orderBy: {scheduledAt: "desc"},
		take: 6,
	});

	const completedIds = sessions
		.filter((s: any) => s.status === "COMPLETED")
		.map((s: any) => s.id);
	const allFeedback =
		completedIds.length > 0
			? await prisma.feedback.findMany({
					where: {sessionId: {in: completedIds}},
					select: {
						confidenceRating: true,
						clarityRating: true,
						engagementRating: true,
						paceRating: true,
					},
				})
			: [];

	const avg = (arr: number[]) =>
		arr.length
			? (
					arr.reduce((a: number, b: number) => a + b, 0) / arr.length
				).toFixed(1)
			: "—";
	const overallAvg = allFeedback.length
		? avg(
				allFeedback.map(
					(f: any) =>
						(f.confidenceRating +
							f.clarityRating +
							f.engagementRating +
							f.paceRating) /
						4,
				),
			)
		: "—";

	const isOwnProfile = currentSession?.user?.id === params.id;

	return (
		<div className="w-full max-w-5xl mx-auto px-4 sm:px-6 max-w-3xl py-8 space-y-6">
			{/* Profile header */}
			<Card className="p-8">
				<div className="flex items-start gap-6">
					<div className="w-20 h-20 rounded-2xl bg-primary/20 flex items-center justify-center text-primary text-3xl font-extrabold shrink-0">
						{user.avatarUrl ? (
							<img
								src={user.avatarUrl}
								alt={user.name}
								className="w-full h-full rounded-2xl object-cover"
							/>
						) : (
							user.name[0].toUpperCase()
						)}
					</div>
					<div className="flex-1 min-w-0">
						<div className="flex items-center gap-3 flex-wrap mb-1">
							<h1 className="text-2xl font-extrabold">
								{user.name}
							</h1>
							{user.subscriptionTier !== "FREE" && (
								<Badge className="gradient-primary text-white border-0">
									{user.subscriptionTier}
								</Badge>
							)}
						</div>
						{user.bio && (
							<p className="text-muted-foreground leading-relaxed mb-3">
								{user.bio}
							</p>
						)}
						<p className="text-sm text-muted-foreground flex items-center gap-1.5">
							<Calendar className="w-3.5 h-3.5" />
							Member since {formatDate(user.createdAt)}
						</p>
					</div>
				</div>

				<div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-border">
					<div className="text-center">
						<p className="text-2xl font-extrabold">
							{user._count.hostedSessions}
						</p>
						<p className="text-sm text-muted-foreground">
							Sessions Hosted
						</p>
					</div>
					<div className="text-center">
						<p className="text-2xl font-extrabold">
							{user._count.participations}
						</p>
						<p className="text-sm text-muted-foreground">
							Sessions Attended
						</p>
					</div>
					<div className="text-center">
						<div className="flex items-center justify-center gap-1 mb-0.5">
							<Star className="w-4 h-4 text-accent fill-accent" />
							<p className="text-2xl font-extrabold">
								{overallAvg}
							</p>
						</div>
						<p className="text-sm text-muted-foreground">
							Avg Rating
						</p>
					</div>
				</div>
			</Card>

			{/* Sessions */}
			{sessions.length > 0 && (
				<div>
					<h2 className="font-bold text-xl mb-4">Sessions</h2>
					<div className="grid sm:grid-cols-2 gap-4">
						{sessions.map((s: any) => (
							<SessionCard key={s.id} session={s} />
						))}
					</div>
				</div>
			)}

			{sessions.length === 0 && (
				<Card className="p-8 text-center text-muted-foreground">
					<Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
					<p>No public sessions yet.</p>
				</Card>
			)}
		</div>
	);
}
