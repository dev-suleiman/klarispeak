"use client";

import {useCallback, useEffect, useState} from "react";
import Link from "next/link";
import {format} from "date-fns";

type Row = {
	id: string;
	quantity: number;
	price: number;
	bundleType: string;
	status: string;
	sessionsUsed: number;
	purchasedAt: string;
	expiresAt: string;
	user: {id: string; email: string; name: string};
};

export default function AdminAiPurchasesPage() {
	const [page, setPage] = useState(1);
	const [loading, setLoading] = useState(true);
	const [total, setTotal] = useState(0);
	const [rows, setRows] = useState<Row[]>([]);
	const limit = 25;

	const load = useCallback(async () => {
		setLoading(true);
		const p = new URLSearchParams({page: String(page), limit: String(limit)});
		const res = await fetch(`/api/admin/ai-purchases?${p}`);
		const json = await res.json();
		if (res.ok && json.success) {
			setRows(json.data.purchases);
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
				AI session bundles
			</h2>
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
							<th className="p-3">User</th>
							<th className="p-3">Bundle</th>
							<th className="p-3">Used / qty</th>
							<th className="p-3">Price</th>
							<th className="p-3">Status</th>
							<th className="p-3">Expires</th>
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
									No purchases.
								</td>
							</tr>
						) : (
							rows.map((r) => (
								<tr key={r.id} className="border-t border-white/5">
									<td className="p-3 text-xs">
										<Link
											href={`/admin/users/${r.user.id}`}
											className="text-[#e5ff00] hover:underline"
										>
											{r.user.name}
										</Link>
										<div className="text-white/45">{r.user.email}</div>
									</td>
									<td className="p-3 text-xs">{r.bundleType}</td>
									<td className="p-3 tabular-nums text-xs">
										{r.sessionsUsed} / {r.quantity}
									</td>
									<td className="p-3 tabular-nums">{r.price}</td>
									<td className="p-3 text-xs">{r.status}</td>
									<td className="p-3 text-xs whitespace-nowrap text-white/50">
										{format(new Date(r.expiresAt), "MMM d, yyyy")}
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
