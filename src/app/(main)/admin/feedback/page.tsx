"use client";

import {useCallback, useEffect, useState} from "react";
import {format} from "date-fns";

type Row = {
	id: string;
	confidenceRating: number;
	clarityRating: number;
	qualityScore: number;
	createdAt: string;
	whatWorked: string;
	whatToImprove: string;
	audienceMember: {email: string; name: string};
	session: {id: string; title: string; topic: string; status: string};
};

export default function AdminFeedbackPage() {
	const [page, setPage] = useState(1);
	const [loading, setLoading] = useState(true);
	const [total, setTotal] = useState(0);
	const [rows, setRows] = useState<Row[]>([]);
	const limit = 20;

	const load = useCallback(async () => {
		setLoading(true);
		const p = new URLSearchParams({page: String(page), limit: String(limit)});
		const res = await fetch(`/api/admin/feedback?${p}`);
		const json = await res.json();
		if (res.ok && json.success) {
			setRows(json.data.feedback);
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
				Live session feedback
			</h2>
			<div className="space-y-4">
				{loading ? (
					<p className="text-white/45">Loading…</p>
				) : rows.length === 0 ? (
					<p className="text-white/45">No feedback.</p>
				) : (
					rows.map((r) => (
						<article
							key={r.id}
							className="rounded-xl p-4 text-sm"
							style={{
								border: "1px solid rgba(255,255,255,0.08)",
								background: "rgba(255,255,255,0.02)",
							}}
						>
							<div className="flex flex-wrap justify-between gap-2 text-xs text-white/45">
								<span>
									{r.session.title} ·{" "}
									<span className="text-white/55">{r.session.status}</span>
								</span>
								<span>{format(new Date(r.createdAt), "PPp")}</span>
							</div>
							<p className="mt-1 text-xs text-white/40">
								From {r.audienceMember.name} ({r.audienceMember.email})
							</p>
							<p className="mt-2 text-xs text-white/50">
								Ratings: confidence {r.confidenceRating}, clarity{" "}
								{r.clarityRating}, quality {r.qualityScore.toFixed(1)}
							</p>
							<p className="mt-2 text-white/80">
								<span className="text-white/45">Worked: </span>
								{r.whatWorked}
							</p>
							<p className="mt-1 text-white/80">
								<span className="text-white/45">Improve: </span>
								{r.whatToImprove}
							</p>
						</article>
					))
				)}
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
