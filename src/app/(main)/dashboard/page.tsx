import {redirect} from "next/navigation";
import Link from "next/link";
import {auth} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {
	Brain,
	Plus,
	Users,
	Zap,
	TrendingUp,
	ArrowRight,
	History,
} from "lucide-react";
import {getLetterGrade, formatDate} from "@/lib/utils";
import {PRO_AI_MONTHLY_SOFT_CAP} from "@/lib/subscription-config";

export default async function DashboardPage() {
	const session = await auth();
	if (!session?.user?.id) redirect("/login");

	const rollingAiSince = new Date();
	rollingAiSince.setDate(rollingAiSince.getDate() - 30);
	rollingAiSince.setHours(0, 0, 0, 0);

	const [user, aiSessions, transactions, hostedSessions, rollingAiCount] =
		await Promise.all([
		prisma.user.findUnique({
			where: {id: session.user.id},
			select: {
				id: true,
				name: true,
				pointsBalance: true,
				subscriptionTier: true,
				freeAISessionsRemaining: true,
				_count: {select: {hostedSessions: true, participations: true}},
			},
		}),
		prisma.aISession.findMany({
			where: {userId: session.user.id},
			include: {report: true},
			orderBy: {createdAt: "desc"},
			take: 10,
		}),
		prisma.pointTransaction.findMany({
			where: {userId: session.user.id},
			orderBy: {createdAt: "desc"},
			take: 8,
		}),
		prisma.presentationSession.findMany({
			where: {presenterId: session.user.id},
			include: {_count: {select: {participants: true, feedback: true}}},
			orderBy: {scheduledAt: "desc"},
			take: 3,
		}),
		prisma.aISession.count({
			where: {
				userId: session.user.id,
				createdAt: {gte: rollingAiSince},
			},
		}),
	]);

	if (!user) redirect("/login");

	const aiUsageLimit =
		user.subscriptionTier === "FREE"
			? 5
			: user.subscriptionTier === "PRO"
				? PRO_AI_MONTHLY_SOFT_CAP
				: Infinity;
	const aiUsageDisplay =
		user.subscriptionTier === "FREE"
			? `${user.freeAISessionsRemaining}/5`
			: `${rollingAiCount}/${aiUsageLimit === Infinity ? "∞" : aiUsageLimit}`;
	const avgScore =
		aiSessions.filter((s: any) => s.report).length > 0
			? aiSessions
					.filter((s: any) => s.report)
					.reduce(
						(sum: number, s: any) =>
							sum + (s.report?.overallScore ?? 0),
						0,
					) / aiSessions.filter((s: any) => s.report).length
			: null;

	const cardStyle = {
		background: "rgba(255,255,255,0.02)",
		border: "1px solid rgba(255,255,255,0.06)",
		borderRadius: "16px",
	};

	return (
		<div
			className="min-h-screen px-5 py-10 pb-24 md:pb-10"
			style={{color: "#fafafa"}}
		>
			<div className="w-full max-w-5xl mx-auto space-y-6">
				{/* Header */}
				<div className="flex items-center justify-between">
					<div>
						<h1 className="font-display font-700 text-4xl text-white">
							Dashboard
						</h1>
						<p
							className="text-sm mt-1"
							style={{color: "rgba(255,255,255,0.35)"}}
						>
							Hey {user.name.split(" ")[0]} 👋
						</p>
					</div>
					<Link href="/ai-practice">
						<button
							className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm hover:opacity-90 transition-all"
							style={{background: "#e5ff00", color: "#09090b"}}
						>
							<Brain className="w-4 h-4" /> New Session
						</button>
					</Link>
				</div>

				{/* Stats row */}
				<div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
					{[
						{
							label: "AI Sessions",
							value: aiSessions.length,
							icon: Brain,
							color: "#e5ff00",
						},
						{
							label: "Avg Score",
							value: avgScore
								? `${avgScore.toFixed(0)}/100`
								: "—",
							icon: TrendingUp,
							color: "#ff6b35",
						},
						{
							label:
								user.subscriptionTier === "FREE"
									? "Free AI left"
									: "AI (30d)",
							value: aiUsageDisplay,
							icon: Zap,
							color: "#a78bfa",
						},
						{
							label: "Points",
							value: user.pointsBalance,
							icon: Zap,
							color: "#e5ff00",
						},
					].map((s: any) => (
						<div
							key={s.label}
							className="p-5 rounded-2xl"
							style={cardStyle}
						>
							<div className="flex items-center justify-between mb-3">
								<p
									className="text-xs font-medium"
									style={{color: "rgba(255,255,255,0.4)"}}
								>
									{s.label}
								</p>
								<s.icon
									className="w-4 h-4"
									style={{color: s.color}}
								/>
							</div>
							<p className="font-display font-700 text-2xl text-white">
								{s.value}
							</p>
						</div>
					))}
				</div>

				<div className="grid lg:grid-cols-3 gap-5">
					{/* AI sessions history */}
					<div
						className="lg:col-span-2 rounded-2xl p-6"
						style={cardStyle}
					>
						<div className="flex items-center justify-between mb-5">
							<h2 className="font-display font-700 text-xl text-white">
								AI Coaching History
							</h2>
							<Link
								href="/ai-practice"
								className="text-xs font-semibold hover:text-white transition-colors"
								style={{color: "rgba(255,255,255,0.35)"}}
							>
								New session →
							</Link>
						</div>
						{aiSessions.length === 0 ? (
							<div className="text-center py-10">
								<Brain
									className="w-10 h-10 mx-auto mb-3"
									style={{color: "rgba(255,255,255,0.1)"}}
								/>
								<p
									className="text-sm mb-4"
									style={{color: "rgba(255,255,255,0.3)"}}
								>
									No sessions yet. Start your first AI
									coaching session.
								</p>
								<Link href="/ai-practice">
									<button
										className="px-5 py-2 rounded-xl text-sm font-semibold"
										style={{
											background: "#e5ff00",
											color: "#09090b",
										}}
									>
										Start practicing
									</button>
								</Link>
							</div>
						) : (
							<div className="space-y-2">
								{aiSessions.map((s: any) => (
									<Link
										key={s.id}
										href={`/ai-practice/${s.id}/report`}
									>
										<div className="flex items-center justify-between p-3.5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer">
											<div className="flex items-center gap-3 min-w-0">
												<div
													className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
													style={{
														background:
															"rgba(229,255,0,0.07)",
														border: "1px solid rgba(229,255,0,0.12)",
													}}
												>
													<Brain
														className="w-4 h-4"
														style={{
															color: "#e5ff00",
														}}
													/>
												</div>
												<div className="min-w-0">
													<p className="text-sm font-medium text-white truncate">
														{s.topic}
													</p>
													<p
														className="text-xs"
														style={{
															color: "rgba(255,255,255,0.3)",
														}}
													>
														{formatDate(
															s.createdAt,
														)}{" "}
														·{" "}
														{Math.round(
															s.durationSecs / 60,
														)}{" "}
														min
													</p>
												</div>
											</div>
											{s.report ? (
												<div className="flex items-center gap-2 shrink-0 ml-3">
													<span
														className="font-display font-700 text-lg"
														style={{
															color:
																s.report
																	.overallScore >=
																80
																	? "#e5ff00"
																	: s.report
																				.overallScore >=
																		  60
																		? "#ff6b35"
																		: "#ef4444",
														}}
													>
														{s.report.overallScore.toFixed(
															0,
														)}
													</span>
													<span
														className="text-xs px-2 py-0.5 rounded-full font-bold"
														style={{
															background:
																"rgba(229,255,0,0.08)",
															color: "#e5ff00",
														}}
													>
														{getLetterGrade(
															s.report
																.overallScore,
														)}
													</span>
												</div>
											) : (
												<span
													className="text-xs"
													style={{
														color: "rgba(255,255,255,0.25)",
													}}
												>
													Processing...
												</span>
											)}
										</div>
									</Link>
								))}
							</div>
						)}
					</div>

					{/* Right column */}
					<div className="space-y-4">
						{/* Points log */}
						<div className="rounded-2xl p-5" style={cardStyle}>
							<div className="flex items-center justify-between mb-4">
								<p className="font-semibold text-sm text-white">
									Points
								</p>
								<span
									className="font-display font-700 text-xl"
									style={{color: "#e5ff00"}}
								>
									{user.pointsBalance}
								</span>
							</div>
							<div className="space-y-1">
								{transactions.slice(0, 6).map((tx: any) => (
									<div
										key={tx.id}
										className="flex items-center justify-between py-1.5"
									>
										<p
											className="text-xs truncate max-w-[140px]"
											style={{
												color: "rgba(255,255,255,0.35)",
											}}
										>
											{tx.description}
										</p>
										<span
											className="text-xs font-bold ml-2"
											style={{
												color:
													tx.amount > 0
														? "#e5ff00"
														: "rgba(255,255,255,0.4)",
											}}
										>
											{tx.amount > 0 ? "+" : ""}
											{tx.amount}
										</span>
									</div>
								))}
							</div>
						</div>

						{/* Live sessions - secondary */}
						<div
							className="rounded-2xl p-5"
							style={{...cardStyle, opacity: 0.7}}
						>
							<div className="flex items-center justify-between mb-3">
								<p className="font-semibold text-sm text-white flex items-center gap-2">
									<Users
										className="w-4 h-4"
										style={{color: "rgba(255,255,255,0.4)"}}
									/>
									Live Sessions
									<span
										className="text-xs px-1.5 py-0.5 rounded"
										style={{
											background:
												"rgba(255,255,255,0.06)",
											color: "rgba(255,255,255,0.35)",
										}}
									>
										Pro
									</span>
								</p>
							</div>
							<p
								className="text-xs mb-3"
								style={{color: "rgba(255,255,255,0.3)"}}
							>
								Host live sessions with real audiences.
								Available on Pro tier.
							</p>
							<div className="space-y-1">
								{hostedSessions.slice(0, 2).map((s: any) => (
									<Link key={s.id} href={`/sessions/${s.id}`}>
										<div className="flex items-center justify-between py-1.5 text-xs">
											<span
												className="truncate max-w-[140px]"
												style={{
													color: "rgba(255,255,255,0.4)",
												}}
											>
												{s.title}
											</span>
											<span
												style={{
													color: "rgba(255,255,255,0.25)",
												}}
											>
												{s._count.participants} attended
											</span>
										</div>
									</Link>
								))}
							</div>
							{user.subscriptionTier === "FREE" && (
								<Link href="/pricing">
									<button
										className="w-full mt-3 py-2 rounded-lg text-xs font-semibold hover:opacity-80 transition-all"
										style={{
											background:
												"rgba(255,255,255,0.05)",
											color: "rgba(255,255,255,0.5)",
											border: "1px solid rgba(255,255,255,0.07)",
										}}
									>
										Upgrade to unlock
									</button>
								</Link>
							)}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
