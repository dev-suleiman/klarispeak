"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {
	LayoutDashboard,
	Users,
	Mic2,
	Brain,
	CreditCard,
	Coins,
	ShoppingBag,
	UserCog,
	MessageSquare,
	ArrowLeft,
} from "lucide-react";
import {cn} from "@/lib/utils";

const links = [
	{href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true},
	{href: "/admin/users", label: "Users", icon: Users},
	{href: "/admin/presentation-sessions", label: "Live sessions", icon: Mic2},
	{href: "/admin/ai-sessions", label: "AI sessions", icon: Brain},
	{href: "/admin/ai-purchases", label: "AI bundles", icon: ShoppingBag},
	{href: "/admin/payments", label: "Payments", icon: CreditCard},
	{href: "/admin/point-transactions", label: "Points ledger", icon: Coins},
	{href: "/admin/coach-students", label: "Coach links", icon: UserCog},
	{href: "/admin/feedback", label: "Feedback", icon: MessageSquare},
];

export default function AdminShell({children}: {children: React.ReactNode}) {
	const pathname = usePathname();

	return (
		<div className="w-full max-w-7xl mx-auto px-4 sm:px-5 py-6 pb-24 md:pb-8">
			<div className="mb-6 flex flex-wrap items-center justify-between gap-3">
				<div>
					<p className="text-xs font-semibold uppercase tracking-widest text-white/35">
						Staff
					</p>
					<h1 className="font-display text-2xl font-bold text-white">
						Admin
					</h1>
				</div>
				<Link
					href="/dashboard"
					className="inline-flex items-center gap-2 text-sm text-white/50 hover:text-white transition-colors"
				>
					<ArrowLeft className="size-4" />
					Exit to app
				</Link>
			</div>

			<div className="flex flex-col gap-6 lg:flex-row">
				<nav
					className="flex gap-1 overflow-x-auto pb-1 lg:w-52 lg:flex-shrink-0 lg:flex-col lg:overflow-visible lg:pb-0"
					style={{
						borderBottom: "1px solid rgba(255,255,255,0.06)",
					}}
				>
					{links.map(({href, label, icon: Icon, exact}) => {
						const active = exact
							? pathname === href
							: pathname === href || pathname.startsWith(`${href}/`);
						return (
							<Link
								key={href}
								href={href}
								className={cn(
									"flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
									active
										? "bg-[rgba(229,255,0,0.12)] text-[#e5ff00]"
										: "text-white/55 hover:bg-white/5 hover:text-white",
								)}
							>
								<Icon className="size-4 shrink-0 opacity-80" />
								{label}
							</Link>
						);
					})}
				</nav>

				<div className="min-w-0 flex-1">{children}</div>
			</div>
		</div>
	);
}
