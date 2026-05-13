"use client";

import {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {format} from "date-fns";

type Row = {
	id: string;
	topic: string;
	durationSecs: number;
	status: string;
	createdAt: string;
	user: {email: string; name: string};
	report: {overallScore: number} | null;
};

export default function AdminAiSessionsPage() {
	const [page, setPage] = useState(1);
	const [status, setStatus] = useState("");
	const [loading, setLoading] = useState(true);
	const [total, setTotal] = useState(0);
	const [rows, setRows] = useState<Row[]>([]);
	const limit = 25;

	const load = useCallback(async () => {
		setLoading(true);
		const p = new URLSearchParams({page: String(page), limit: String(limit)});
		if (status) p.set("status", status);
		const res = await fetch(`/api/admin/ai-sessions?${p}`);
		const json = await res.json();
		if (res.ok && json.success) {
			setRows(json.data.sessions);
			setTotal(json.data.total);
		} else {
			setRows([]);
			setTotal(0);
		}
		setLoading(false);
	}, [page, status]);

	useEffect(() => {
		void load();
	}, [load]);

	return (
		<div className="space-y-4">
			<h2 className="font-display text-lg font-semibold text-white">
				AI practice sessions
			</h2>
			<label className="text-xs text-white/45">
				Status contains
				<input
					value={status}
					onChange={(e) => {
						setStatus(e.target.value);
						setPage(1);
					}}
					placeholder="e.g. processing"
					className="ml-2 rounded-lg px-2 py-1.5 text-sm"
					style={{
						background: "rgba(255,255,255,0.06)",
						border: "1px solid rgba(255,255,255,0.1)",
						color: "#fafafa",
					}}
				/>
			</label>
			<div
				className="overflow-x-auto rounded-xl"
				style={{
					border: "1px solid rgba(255,255,255,0.08)",
					background: "rgba(255,255,255,0.02)",
				}}
			>
				<table className="w-full min-w-[720px] text-left text-sm">
					<thead className="text-xs uppercase tracking-wider text-white/45">
						<tr>
							<th className="p-3">Topic</th>
							<th className="p-3">User</th>
							<th className="p-3">Status</th>
							<th className="p-3">Score</th>
							<th className="p-3">Created</th>
						</tr>
					</thead>
					<tbody>
						{loading ? (
							<tr>
								<td colSpan={5} className="p-6 text-white/45">
									Loading…
								</td>
							</tr>
						) : rows.length === 0 ? (
							<tr>
								<td colSpan={5} className="p-6 text-white/45">
									No rows.
								</td>
							</tr>
						) : (
							rows.map((r) => (
								<tr
									key={r.id}
									className="border-t border-white/5 hover:bg-white/[0.03]"
								>
									<td className="p-3">
										<Link
											href={`/admin/ai-sessions/${r.id}`}
											className="text-[#e5ff00] hover:underline line-clamp-2"
										>
											{r.topic}
										</Link>
									</td>
									<td className="p-3 text-xs text-white/55">
										{r.user.name}
										<div>{r.user.email}</div>
									</td>
									<td className="p-3 text-xs">{r.status}</td>
									<td className="p-3 tabular-nums text-white/70">
										{r.report?.overallScore != null
											? r.report.overallScore.toFixed(1)
											: "—"}
									</td>
									<td className="p-3 text-xs whitespace-nowrap text-white/45">
										{format(new Date(r.createdAt), "MMM d HH:mm")}
									</td>
								</tr>
							))
						)}
					</tbody>
				</table>
			</div>
			<div className="flex justify-between text-sm text-white/50">
				<span>
					Page {page} · {total} total
				</span>
				<div className="flex gap-2">
					<button
						type="button"
						disabled={page <= 1 || loading}
						onClick={() => setPage((p) => p - 1)}
						className="rounded-lg border border-white/15 px-3 py-1 disabled:opacity-40"
					>
						Prev
					</button>
					<button
						type="button"
						disabled={page * limit >= total || loading}
						onClick={() => setPage((p) => p + 1)}
						className="rounded-lg border border-white/15 px-3 py-1 disabled:opacity-40"
					>
						Next
					</button>
				</div>
			</div>
		</div>
	);
}
