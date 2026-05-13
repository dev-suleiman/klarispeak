"use client";

import {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {format} from "date-fns";

type Row = {
	id: string;
	createdAt: string;
	coach: {id: string; email: string; name: string};
	student: {id: string; email: string; name: string};
};

export default function AdminCoachStudentsPage() {
	const [page, setPage] = useState(1);
	const [loading, setLoading] = useState(true);
	const [total, setTotal] = useState(0);
	const [rows, setRows] = useState<Row[]>([]);
	const limit = 30;

	const load = useCallback(async () => {
		setLoading(true);
		const p = new URLSearchParams({page: String(page), limit: String(limit)});
		const res = await fetch(`/api/admin/coach-students?${p}`);
		const json = await res.json();
		if (res.ok && json.success) {
			setRows(json.data.links);
			setTotal(json.data.total);
		} else {
			setRows([]);
			setTotal(0);
		}
		setLoading(false);
	}, [page]);

	useEffect(() => {
		void load();
	}, [load]);

	return (
		<div className="space-y-4">
			<h2 className="font-display text-lg font-semibold text-white">
				Coach ↔ student links
			</h2>
			<div
				className="overflow-x-auto rounded-xl"
				style={{
					border: "1px solid rgba(255,255,255,0.08)",
					background: "rgba(255,255,255,0.02)",
				}}
			>
				<table className="w-full min-w-[560px] text-left text-sm">
					<thead className="text-xs uppercase tracking-wider text-white/45">
						<tr>
							<th className="p-3">Coach</th>
							<th className="p-3">Student</th>
							<th className="p-3">Linked</th>
						</tr>
					</thead>
					<tbody>
						{loading ? (
							<tr>
								<td colSpan={3} className="p-6 text-white/45">
									Loading…
								</td>
							</tr>
						) : rows.length === 0 ? (
							<tr>
								<td colSpan={3} className="p-6 text-white/45">
									No links.
								</td>
							</tr>
						) : (
							rows.map((r) => (
								<tr key={r.id} className="border-t border-white/5">
									<td className="p-3 text-xs">
										<Link
											href={`/admin/users/${r.coach.id}`}
											className="text-[#e5ff00] hover:underline"
										>
											{r.coach.name}
										</Link>
										<div className="text-white/45">{r.coach.email}</div>
									</td>
									<td className="p-3 text-xs">
										<Link
											href={`/admin/users/${r.student.id}`}
											className="text-[#e5ff00] hover:underline"
										>
											{r.student.name}
										</Link>
										<div className="text-white/45">{r.student.email}</div>
									</td>
									<td className="p-3 text-xs whitespace-nowrap text-white/50">
										{format(new Date(r.createdAt), "MMM d, yyyy")}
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
