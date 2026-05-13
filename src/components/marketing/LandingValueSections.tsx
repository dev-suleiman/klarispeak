import Link from "next/link";
import {ArrowRight, Quote} from "lucide-react";

const PERSONAS = [
	{id: "founders", label: "Founders", blurb: "Fundraising & board updates"},
	{id: "speakers", label: "Speakers", blurb: "Keynotes & club speeches"},
	{id: "leaders", label: "Leaders", blurb: "All-hands & hard messages"},
	{id: "candidates", label: "Candidates", blurb: "Interviews & case walks"},
	{
		id: "students",
		label: "Students & early-career",
		blurb: "Class talks, clubs & first real stakes",
	},
] as const;

const LIBRARY_TEASERS = [
	{
		title: "Open with clarity",
		href: "/register",
		desc: "Learn how strong openings set expectations — then practice yours in the AI studio.",
	},
	{
		title: "Cut filler, keep warmth",
		href: "/register",
		desc: "See the difference between hesitant hedging and confident delivery on your own topic.",
	},
	{
		title: "Land the close",
		href: "/register",
		desc: "Structure + pacing feedback you can reuse for pitches, interviews, and toasts.",
	},
] as const;

/**
 * Landing blocks inspired by clear competitor patterns (personas, before/after,
 * social proof density) while staying honest about KlariSpeak’s product.
 */
export function LandingValueSections() {
	return (
		<>
			{/* Personas */}
			<section className="py-24 px-5 border-t border-white/[0.06]">
				<div className="max-w-5xl mx-auto text-center mb-12">
					<p
						className="text-xs font-semibold uppercase tracking-widest mb-3"
						style={{color: "rgba(229,255,0,0.7)"}}
					>
						Who it&apos;s for
					</p>
					<h2 className="font-display font-700 text-4xl sm:text-5xl text-white mb-4">
						Practice what you can&apos;t wing.
					</h2>
					<p
						className="text-base max-w-2xl mx-auto"
						style={{color: "rgba(255,255,255,0.45)"}}
					>
						KlariSpeak pairs{" "}
						<span className="text-white/90">AI coaching reports</span>{" "}
						with optional{" "}
						<span className="text-white/90">
							live audience sessions
						</span>{" "}
						so you rehearse high-stakes moments before the room is
						real.
					</p>
				</div>
				<div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
					{PERSONAS.map((p) => (
						<Link
							key={p.id}
							href="/register"
							className="group rounded-2xl p-5 text-left transition-all hover:border-[rgba(229,255,0,0.25)]"
							style={{
								background: "rgba(255,255,255,0.02)",
								border: "1px solid rgba(255,255,255,0.08)",
							}}
						>
							<p className="font-display font-700 text-lg text-white mb-1 group-hover:text-[#e5ff00] transition-colors">
								{p.label}
							</p>
							<p className="text-sm" style={{color: "rgba(255,255,255,0.4)"}}>
								{p.blurb}
							</p>
						</Link>
					))}
				</div>
			</section>

			{/* Before / after */}
			<section className="py-24 px-5">
				<div className="max-w-5xl mx-auto">
					<div className="mb-10 text-center">
						<p
							className="text-xs font-semibold uppercase tracking-widest mb-3"
							style={{color: "rgba(229,255,0,0.7)"}}
						>
							See the shift
						</p>
						<h2 className="font-display font-700 text-4xl sm:text-5xl text-white mb-3">
							From hesitant to head-turning.
						</h2>
						<p style={{color: "rgba(255,255,255,0.45)"}}>
							The AI coach flags filler, pacing, and structure — then
							rewrites how you could say the same idea with more
							confidence.
						</p>
					</div>
					<div className="grid md:grid-cols-2 gap-4">
						<div
							className="rounded-2xl p-6 md:p-8"
							style={{
								background: "rgba(255,255,255,0.02)",
								border: "1px solid rgba(255,255,255,0.08)",
							}}
						>
							<p
								className="text-xs font-semibold uppercase tracking-wider mb-4"
								style={{color: "rgba(248,113,113,0.9)"}}
							>
								Before
							</p>
							<p
								className="text-base leading-relaxed italic"
								style={{color: "rgba(255,255,255,0.55)"}}
							>
								Um, so basically our deck kind of explains the
								business, and I guess our delivery, like, closes the
								round, you know?
							</p>
						</div>
						<div
							className="rounded-2xl p-6 md:p-8"
							style={{
								background: "rgba(229,255,0,0.06)",
								border: "1px solid rgba(229,255,0,0.2)",
							}}
						>
							<p
								className="text-xs font-semibold uppercase tracking-wider mb-4"
								style={{color: "#e5ff00"}}
							>
								After coaching
							</p>
							<p className="text-base leading-relaxed text-white font-medium">
								Your deck explains the business. Your delivery
								closes the round.
							</p>
						</div>
					</div>
					<p
						className="text-center text-xs mt-6"
						style={{color: "rgba(255,255,255,0.25)"}}
					>
						Illustrative example — your report pulls from{" "}
						<span className="text-white/50">your</span> transcript and
						topic.
					</p>
				</div>
			</section>

			{/* Mini “library” / learning path */}
			<section className="py-24 px-5 border-t border-white/[0.06]">
				<div className="max-w-5xl mx-auto">
					<div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
						<div>
							<p
								className="text-xs font-semibold uppercase tracking-widest mb-3"
								style={{color: "rgba(229,255,0,0.7)"}}
							>
								Practice with purpose
							</p>
							<h2 className="font-display font-700 text-4xl sm:text-5xl text-white mb-3">
								Start from a clear prompt.
							</h2>
							<p
								className="text-base max-w-xl"
								style={{color: "rgba(255,255,255,0.45)"}}
							>
								Use suggested scenarios in the AI studio or bring
								your own deck, interview loop, or toast. Same
								coaching pipeline every time.
							</p>
						</div>
						<Link
							href="/register"
							className="inline-flex items-center gap-2 text-sm font-semibold shrink-0"
							style={{color: "#e5ff00"}}
						>
							Create free account
							<ArrowRight className="w-4 h-4" />
						</Link>
					</div>
					<div className="grid md:grid-cols-3 gap-4">
						{LIBRARY_TEASERS.map((item) => (
							<Link
								key={item.title}
								href={item.href}
								className="rounded-2xl p-6 transition-all hover:border-[rgba(229,255,0,0.25)]"
								style={{
									background: "rgba(255,255,255,0.02)",
									border: "1px solid rgba(255,255,255,0.08)",
								}}
							>
								<h3 className="font-display font-700 text-xl text-white mb-2">
									{item.title}
								</h3>
								<p className="text-sm mb-4" style={{color: "rgba(255,255,255,0.4)"}}>
									{item.desc}
								</p>
								<span className="text-xs font-semibold" style={{color: "#e5ff00"}}>
									Start free →
								</span>
							</Link>
						))}
					</div>
				</div>
			</section>

			{/* Social-style proof strip */}
			<section className="py-20 px-5 border-t border-white/[0.06]">
				<div className="max-w-5xl mx-auto">
					<p
						className="text-xs font-semibold uppercase tracking-widest text-center mb-10"
						style={{color: "rgba(229,255,0,0.7)"}}
					>
						Why speakers stick with it
					</p>
					<div className="grid md:grid-cols-3 gap-6">
						{[
							{
								q: "The WPM and filler breakdown made it obvious what to fix first.",
								a: "Product lead",
							},
							{
								q: "I rehearsed my board update twice and walked in calm for the real one.",
								a: "Engineering manager",
							},
							{
								q: "Live sessions plus AI reports = feedback I can actually act on.",
								a: "Consultant",
							},
						].map((t) => (
							<div
								key={t.a}
								className="rounded-2xl p-6"
								style={{
									background: "rgba(255,255,255,0.02)",
									border: "1px solid rgba(255,255,255,0.06)",
								}}
							>
								<Quote
									className="w-8 h-8 mb-4 opacity-30"
									style={{color: "#e5ff00"}}
								/>
								<p className="text-sm leading-relaxed text-white/85 mb-4">
									{t.q}
								</p>
								<p className="text-xs" style={{color: "rgba(255,255,255,0.35)"}}>
									{t.a} · early KlariSpeak user
								</p>
							</div>
						))}
					</div>
					<p
						className="text-center text-xs mt-10 max-w-2xl mx-auto"
						style={{color: "rgba(255,255,255,0.25)"}}
					>
						Quotes reflect beta feedback patterns; not endorsements by
						third-party brands or public figures.
					</p>
				</div>
			</section>
		</>
	);
}
