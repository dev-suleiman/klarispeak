import {getAdminOverviewData} from "@/lib/admin-overview";

function StatCard({
	title,
	value,
	sub,
}: {
	title: string;
	value: string | number;
	sub?: string;
}) {
	return (
		<div
			className="rounded-xl p-4"
			style={{
				background: "rgba(255,255,255,0.03)",
				border: "1px solid rgba(255,255,255,0.08)",
			}}
		>
			<p className="text-xs font-medium uppercase tracking-wider text-white/40">
				{title}
			</p>
			<p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
				{value}
			</p>
			{sub ? (
				<p className="mt-1 text-xs text-white/45">{sub}</p>
			) : null}
		</div>
	);
}

export default async function AdminOverviewPage() {
	const d = await getAdminOverviewData();
	const ps = d.presentationSessions.byStatus;

	return (
		<div className="space-y-8">
			<p className="text-sm text-white/50">
				High-level counts across users, live sessions, AI practice, commerce,
				and engagement. All mutations and sensitive exports use the staff APIs
				under{" "}
				<code className="text-[#e5ff00]/90">/api/admin/*</code>.
			</p>

			<section>
				<h2 className="mb-3 text-sm font-semibold text-white">Users</h2>
				<div className="grid gap-3 sm:grid-cols-3">
					<StatCard title="Total accounts" value={d.users.total} />
					<StatCard
						title="New (7 days)"
						value={d.users.last7d}
						sub="Signups in rolling week"
					/>
					<StatCard
						title="New (24 hours)"
						value={d.users.last24h}
						sub="Recent registrations"
					/>
				</div>
			</section>

			<section>
				<h2 className="mb-3 text-sm font-semibold text-white">
					Live presentation sessions
				</h2>
				<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
					<StatCard title="Total" value={d.presentationSessions.total} />
					{["SCHEDULED", "LIVE", "COMPLETED", "CANCELLED"].map((st) => (
						<StatCard
							key={st}
							title={st.toLowerCase()}
							value={ps[st] ?? 0}
						/>
					))}
				</div>
			</section>

			<section>
				<h2 className="mb-3 text-sm font-semibold text-white">AI practice</h2>
				<div className="grid gap-3 sm:grid-cols-3">
					<StatCard title="AI sessions total" value={d.aiSessions.total} />
					<StatCard
						title="AI sessions (7 days)"
						value={d.aiSessions.last7d}
					/>
					<StatCard
						title="Active session bundles"
						value={d.aiPurchases.activeBundles}
						sub="Purchases not expired, status ACTIVE"
					/>
				</div>
			</section>

			<section>
				<h2 className="mb-3 text-sm font-semibold text-white">
					Commerce & points surface
				</h2>
				<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
					<StatCard
						title="Payments (completed)"
						value={d.payments.completedCount}
					/>
					<StatCard
						title="Recorded revenue (sum)"
						value={d.payments.completedSum.toLocaleString(undefined, {
							minimumFractionDigits: 0,
							maximumFractionDigits: 2,
						})}
						sub="Sum of completed PaymentRecord.amount"
					/>
					<StatCard
						title="Payments (30 days)"
						value={d.payments.last30dCount}
						sub="All statuses, by createdAt"
					/>
					<StatCard
						title="Audience feedback rows"
						value={d.feedback.total}
					/>
				</div>
			</section>

			<section>
				<h2 className="mb-3 text-sm font-semibold text-white">Engagement</h2>
				<div className="grid gap-3 sm:grid-cols-2">
					<StatCard
						title="Session participant rows"
						value={d.participants.total}
						sub="Join records (not unique users)"
					/>
					<StatCard
						title="Coach–student links"
						value={d.coachStudents.links}
					/>
				</div>
			</section>
		</div>
	);
}
