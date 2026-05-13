"use client";

import {useCallback, useEffect, useState} from "react";
import {format} from "date-fns";

type Row = {
	id: string;
	title: string;
	topic: string;
	status: string;
	scheduledAt: string;
	pointsCost: number;
	presenter: {email: string; name: string};
	_count: {participants: number; feedback: number};
};

export default function AdminPresentationSessionsPage() {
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
		const res = await fetch(`/api/admin/presentation-sessions?${p}`);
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
				Live presentation sessions
			</h2>
			<div className="flex flex-wrap items-center gap-2">
				<label className="text-xs text-white/45">
					Status filter
					<select
						value={status}
						onChange={(e) => {
							setStatus(e.target.value);
							setPage(1);
						}}
						className="ml-2 rounded-lg px-2 py-1.5 text-sm text-black"
					>
						<option value="">All</option>
						{["SCHEDULED", "LIVE", "COMPLETED", "CANCELLED"].map((s) => (
							<option key={s} value={s}>
								{s}
							</option>
						))}
					</select>
				</label>
			</div>
			<div
				className="overflow-x-auto rounded-xl"
				style={{
					border: "1px solid rgba(255,255,255,0.08)",
					background: "rgba(255,255,255,0.02)",
				}}
			>
				<table className="w-full min-w-[800px] text-left text-sm">
					<thead className="text-xs uppercase tracking-wider text-white/45">
						<tr>
							<th className="p-3">Title / topic</th>
							<th className="p-3">Presenter</th>
							<th className="p-3">Status</th>
							<th className="p-3">Scheduled</th>
							<th className="p-3">Pts</th>
							<th className="p-3">Aud / FB</th>
						</tr>
					</thead>
					<tbody>
						{loading ? (
							<tr>
								<td colSpan={6} className="p-6 text-white/45">
									Loading…
								</td>
							</tr>
						) : rows.length === 0 ? (
							<tr>
								<td colSpan={6} className="p-6 text-white/45">
									No sessions.
								</td>
							</tr>
						) : (
							rows.map((r) => (
								<tr
									key={r.id}
									className="border-t border-white/5 hover:bg-white/[0.03]"
								>
									<td className="p-3">
										<div className="font-medium text-white/90">{r.title}</div>
										<div className="text-xs text-white/45 line-clamp-2">
											{r.topic}
										</div>
									</td>
									<td className="p-3 text-xs text-white/55">
										{r.presenter.name}
										<div>{r.presenter.email}</div>
									</td>
									<td className="p-3 text-xs">{r.status}</td>
									<td className="p-3 text-xs whitespace-nowrap text-white/50">
										{format(new Date(r.scheduledAt), "MMM d, yyyy HH:mm")}
									</td>
									<td className="p-3 tabular-nums">{r.pointsCost}</td>
									<td className="p-3 text-xs text-white/50">
										{r._count.participants} / {r._count.feedback}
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
