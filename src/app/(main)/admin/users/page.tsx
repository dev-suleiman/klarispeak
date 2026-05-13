"use client";

import {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {format} from "date-fns";
import {Search} from "lucide-react";

type Row = {
	id: string;
	email: string;
	name: string;
	role: string;
	subscriptionTier: string;
	pointsBalance: number;
	freeAISessionsRemaining: number;
	emailVerified: boolean;
	createdAt: string;
	googleId: string | null;
	_count: {
		hostedSessions: number;
		participations: number;
		aiSessions: number;
		paymentRecords: number;
	};
};

export default function AdminUsersPage() {
	const [input, setInput] = useState("");
	const [appliedQuery, setAppliedQuery] = useState("");
	const [page, setPage] = useState(1);
	const [loading, setLoading] = useState(true);
	const [total, setTotal] = useState(0);
	const [users, setUsers] = useState<Row[]>([]);
	const limit = 25;

	const load = useCallback(async () => {
		setLoading(true);
		const params = new URLSearchParams({page: String(page), limit: String(limit)});
		if (appliedQuery) params.set("q", appliedQuery);
		const res = await fetch(`/api/admin/users?${params}`);
		const json = await res.json();
		if (res.ok && json.success) {
			setUsers(json.data.users);
			setTotal(json.data.total);
		} else {
			setUsers([]);
			setTotal(0);
		}
		setLoading(false);
	}, [page, appliedQuery]);

	useEffect(() => {
		void load();
	}, [load]);

	return (
		<div className="space-y-4">
			<h2 className="font-display text-lg font-semibold text-white">Users</h2>
			<form
				className="flex flex-wrap gap-2"
				onSubmit={(e) => {
					e.preventDefault();
					setAppliedQuery(input.trim());
					setPage(1);
				}}
			>
				<div className="relative min-w-[200px] flex-1">
					<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/35" />
					<input
						value={input}
						onChange={(e) => setInput(e.target.value)}
						placeholder="Search email, name, or user id…"
						className="w-full rounded-lg py-2 pl-10 pr-3 text-sm outline-none"
						style={{
							background: "rgba(255,255,255,0.04)",
							border: "1px solid rgba(255,255,255,0.1)",
							color: "#fafafa",
						}}
					/>
				</div>
				<button
					type="submit"
					className="rounded-lg px-4 py-2 text-sm font-semibold text-black"
					style={{background: "#e5ff00"}}
				>
					Search
				</button>
			</form>

			<div
				className="overflow-x-auto rounded-xl"
				style={{
					border: "1px solid rgba(255,255,255,0.08)",
					background: "rgba(255,255,255,0.02)",
				}}
			>
				<table className="w-full min-w-[720px] text-left text-sm">
					<thead>
						<tr className="border-b border-white/10 text-xs uppercase tracking-wider text-white/45">
							<th className="p-3 font-medium">User</th>
							<th className="p-3 font-medium">Role / tier</th>
							<th className="p-3 font-medium">Points</th>
							<th className="p-3 font-medium">AI free</th>
							<th className="p-3 font-medium">Counts</th>
							<th className="p-3 font-medium">Joined</th>
						</tr>
					</thead>
					<tbody>
						{loading ? (
							<tr>
								<td colSpan={6} className="p-6 text-white/45">
									Loading…
								</td>
							</tr>
						) : users.length === 0 ? (
							<tr>
								<td colSpan={6} className="p-6 text-white/45">
									No users found.
								</td>
							</tr>
						) : (
							users.map((u) => (
								<tr
									key={u.id}
									className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]"
								>
									<td className="p-3">
										<Link
											href={`/admin/users/${u.id}`}
											className="font-medium text-[#e5ff00] hover:underline"
										>
											{u.name}
										</Link>
										<div className="text-xs text-white/45">{u.email}</div>
										{u.googleId ? (
											<span className="mt-0.5 inline-block text-[10px] uppercase text-white/35">
												Google
											</span>
										) : null}
									</td>
									<td className="p-3 text-white/80">
										<div>{u.role}</div>
										<div className="text-xs text-white/45">{u.subscriptionTier}</div>
										{!u.emailVerified ? (
											<span className="text-xs text-amber-400/90">Unverified</span>
										) : null}
									</td>
									<td className="p-3 tabular-nums text-white/80">
										{u.pointsBalance}
									</td>
									<td className="p-3 tabular-nums text-white/80">
										{u.freeAISessionsRemaining}
									</td>
									<td className="p-3 text-xs text-white/50">
										<div>Host {u._count.hostedSessions}</div>
										<div>Join {u._count.participations}</div>
										<div>AI {u._count.aiSessions}</div>
									</td>
									<td className="p-3 text-xs text-white/45 whitespace-nowrap">
										{format(new Date(u.createdAt), "MMM d, yyyy")}
									</td>
								</tr>
							))
						)}
					</tbody>
				</table>
			</div>

			<div className="flex items-center justify-between text-sm text-white/50">
				<span>
					Page {page} · {total} total
				</span>
				<div className="flex gap-2">
					<button
						type="button"
						disabled={page <= 1 || loading}
						onClick={() => setPage((p) => Math.max(1, p - 1))}
						className="rounded-lg border border-white/15 px-3 py-1.5 text-white/80 disabled:opacity-40"
					>
						Previous
					</button>
					<button
						type="button"
						disabled={page * limit >= total || loading}
						onClick={() => setPage((p) => p + 1)}
						className="rounded-lg border border-white/15 px-3 py-1.5 text-white/80 disabled:opacity-40"
					>
						Next
					</button>
				</div>
			</div>
		</div>
	);
}
