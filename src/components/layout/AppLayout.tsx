"use client";
import {usePathname} from "next/navigation";
import Link from "next/link";
import {useSession} from "next-auth/react";
import {
	Mic2,
	LayoutDashboard,
	Users,
	Brain,
	Settings,
	Menu,
	X,
	Zap,
	ChevronRight,
	ShoppingCart,
	Shield,
} from "lucide-react";
import {useState} from "react";
import {cn} from "@/lib/utils";

const NO_CHROME = ["/login", "/register"];
const ROOM_PAGES = ["/room"];

const navItems = [
	{href: "/ai-practice", label: "AI Coach", icon: Brain, primary: true},
	{href: "/sessions", label: "Live Sessions", icon: Users},
	{href: "/dashboard", label: "Dashboard", icon: LayoutDashboard},
	{href: "/shop", label: "Shop", icon: ShoppingCart},
	{href: "/settings", label: "Settings", icon: Settings},
];

export default function AppLayout({children}: {children: React.ReactNode}) {
	const {data: session} = useSession();
	const pathname = usePathname();
	const [open, setOpen] = useState(false);

	const adminItem = {
		href: "/admin" as const,
		label: "Admin",
		icon: Shield,
		primary: false as const,
	};
	const visibleNav =
		session?.user?.role === "ADMIN"
			? [...navItems, adminItem]
			: navItems;

	const noChrome =
		NO_CHROME.includes(pathname) ||
		ROOM_PAGES.some((p) => pathname.includes(p));
	if (noChrome) return <>{children}</>;

	return (
		<div
			className="min-h-screen flex flex-col"
			style={{background: "var(--color-background)"}}
		>
			{/* ── NAV ── */}
			<header
				className="fixed top-0 left-0 right-0 z-50 h-14"
				style={{borderBottom: "1px solid rgba(255,255,255,0.06)"}}
			>
				<div
					className="absolute inset-0"
					style={{
						background: "rgba(9,9,11,0.85)",
						backdropFilter: "blur(20px)",
					}}
				/>
				<div className="relative w-full max-w-6xl mx-auto px-5 h-full flex items-center justify-between">
					{/* Logo */}
					<Link href="/" className="flex items-center gap-2.5 group">
						<div
							className="w-7 h-7 rounded-lg flex items-center justify-center"
							style={{background: "#e5ff00"}}
						>
							<Mic2
								className="w-3.5 h-3.5"
								style={{color: "#09090b"}}
							/>
						</div>
						<span className="font-display font-800 text-lg text-white tracking-tight">
							KlariSpeak
						</span>
					</Link>

					{/* Desktop nav */}
					<nav className="hidden md:flex items-center gap-1">
						{visibleNav.map((item) => {
							const active = pathname.startsWith(item.href);
							if (item.primary)
								return (
									<Link
										key={item.href}
										href={item.href}
										className={cn(
											"flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all mr-2",
											active
												? "text-black"
												: "text-white hover:text-black",
										)}
										style={{
											background: active
												? "#e5ff00"
												: "rgba(229,255,0,0.1)",
											border: "1px solid rgba(229,255,0,0.2)",
										}}
									>
										<item.icon className="w-3.5 h-3.5" />
										{item.label}
									</Link>
								);
							return (
								<Link
									key={item.href}
									href={item.href}
									className={cn(
										"flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
										active
											? "text-white bg-white/8"
											: "text-white/50 hover:text-white hover:bg-white/5",
									)}
								>
									<item.icon className="w-3.5 h-3.5" />
									{item.label}
								</Link>
							);
						})}
					</nav>

					{/* Right */}
					<div className="flex items-center gap-3">
						{session?.user ? (
							<>
								<div
									className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold"
									style={{
										background: "rgba(229,255,0,0.08)",
										border: "1px solid rgba(229,255,0,0.15)",
										color: "#e5ff00",
									}}
								>
									<Zap className="w-3.5 h-3.5" />
									{session.user.pointsBalance}{" "}
									pts
								</div>
								<Link href="/settings">
									<div
										className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold cursor-pointer"
										style={{
											background: "rgba(255,255,255,0.1)",
											color: "#e5ff00",
											border: "1px solid rgba(229,255,0,0.2)",
										}}
									>
										{session.user.name?.[0]?.toUpperCase() ??
											"U"}
									</div>
								</Link>
							</>
						) : (
							<div className="hidden sm:flex items-center gap-2">
								<Link
									href="/login"
									className="text-sm text-white/50 hover:text-white px-3 py-1.5 rounded-lg transition-colors"
								>
									Log in
								</Link>
								<Link href="/register">
									<button
										className="flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg transition-all hover:opacity-90"
										style={{
											background: "#e5ff00",
											color: "#09090b",
										}}
									>
										Get Started{" "}
										<ChevronRight className="w-3.5 h-3.5" />
									</button>
								</Link>
							</div>
						)}
						<button
							className="md:hidden p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/5"
							onClick={() => setOpen(!open)}
						>
							{open ? (
								<X className="w-5 h-5" />
							) : (
								<Menu className="w-5 h-5" />
							)}
						</button>
					</div>
				</div>

				{/* Mobile menu */}
				{open && (
					<div
						className="md:hidden absolute top-14 left-0 right-0 border-t py-3 px-5 space-y-1"
						style={{
							background: "rgba(9,9,11,0.98)",
							backdropFilter: "blur(20px)",
							borderColor: "rgba(255,255,255,0.06)",
						}}
					>
						{visibleNav.map((item) => (
							<Link
								key={item.href}
								href={item.href}
								onClick={() => setOpen(false)}
								className={cn(
									"flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
									pathname.startsWith(item.href)
										? "text-white bg-white/8"
										: "text-white/50 hover:text-white hover:bg-white/5",
								)}
							>
								<item.icon className="w-4 h-4" />
								{item.label}
							</Link>
						))}
						{!session?.user && (
							<Link
								href="/register"
								onClick={() => setOpen(false)}
							>
								<button
									className="w-full mt-2 py-2.5 rounded-lg text-sm font-semibold"
									style={{
										background: "#e5ff00",
										color: "#09090b",
									}}
								>
									Get Started Free
								</button>
							</Link>
						)}
					</div>
				)}
			</header>

			<main className="flex-1 pt-14">{children}</main>

			{/* Mobile bottom nav */}
			{session?.user && (
				<nav
					className="md:hidden fixed bottom-0 left-0 right-0 z-50 h-16 flex"
					style={{
						background: "rgba(9,9,11,0.95)",
						backdropFilter: "blur(20px)",
						borderTop: "1px solid rgba(255,255,255,0.06)",
					}}
				>
					{visibleNav.map((item) => {
						const active = pathname.startsWith(item.href);
						return (
							<Link
								key={item.href}
								href={item.href}
								className="flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors"
								style={{
									color: active
										? "#e5ff00"
										: "rgba(255,255,255,0.35)",
								}}
							>
								<item.icon className="w-5 h-5" />
								<span className="text-[10px] font-medium">
									{item.label.split(" ")[0]}
								</span>
							</Link>
						);
					})}
				</nav>
			)}
		</div>
	);
}
