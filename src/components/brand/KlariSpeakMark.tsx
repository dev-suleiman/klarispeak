import {cn} from "@/lib/utils";

/** Concept 1 "Arc Clarity" — icon from brand concepts (speech arc + waveform + tail). */
export function KlariSpeakIcon({className}: {className?: string}) {
	return (
		<svg
			className={className}
			viewBox="0 0 64 64"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			aria-hidden
		>
			<path
				d="M10 32 C10 18 20 8 32 8 C44 8 54 18 54 32"
				stroke="#e5ff00"
				strokeWidth="4"
				strokeLinecap="round"
				fill="none"
			/>
			<path
				d="M18 32 C18 22 24 15 32 15 C40 15 46 22 46 32"
				stroke="#ff6b35"
				strokeWidth="3"
				strokeLinecap="round"
				fill="none"
			/>
			<rect x="22" y="33" width="4" height="10" rx="2" fill="#e5ff00" />
			<rect x="30" y="28" width="4" height="15" rx="2" fill="#e5ff00" />
			<rect x="38" y="33" width="4" height="10" rx="2" fill="#e5ff00" />
			<circle cx="32" cy="56" r="3.5" fill="#ff6b35" />
			<line
				x1="32"
				y1="43"
				x2="32"
				y2="52"
				stroke="#ff6b35"
				strokeWidth="2"
				strokeLinecap="round"
			/>
		</svg>
	);
}

const markSizes = {
	sm: {
		iconWrap: "size-6",
		klari: "text-[13px] leading-none",
		speak: "text-[11px] leading-none tracking-[0.28em]",
		gap: "gap-2",
	},
	md: {
		iconWrap: "size-7",
		klari: "text-[15px] leading-none",
		speak: "text-[13px] leading-none tracking-[0.28em]",
		gap: "gap-2.5",
	},
	lg: {
		iconWrap: "size-8",
		klari: "text-[17px] leading-none",
		speak: "text-[15px] leading-none tracking-[0.28em]",
		gap: "gap-3",
	},
} as const;

export type KlariSpeakMarkSize = keyof typeof markSizes;

/**
 * Full lockup: Arc Clarity icon + two-line wordmark (KLARI / SPEAK), matching brand concepts HTML.
 */
export function KlariSpeakMark({
	size = "md",
	className,
}: {
	size?: KlariSpeakMarkSize;
	className?: string;
}) {
	const s = markSizes[size];
	return (
		<span
			className={cn("inline-flex items-center", s.gap, className)}
			aria-label="KlariSpeak"
		>
			<span className={cn("shrink-0 flex items-center justify-center", s.iconWrap)}>
				<KlariSpeakIcon className="h-full w-full" />
			</span>
			<span className="flex flex-col justify-center gap-0.5">
				<span
					className={cn(
						"font-display font-extrabold text-primary tracking-tight",
						s.klari,
					)}
				>
					KLARI
				</span>
				<span
					className={cn(
						"font-display font-normal text-white",
						s.speak,
					)}
				>
					SPEAK
				</span>
			</span>
		</span>
	);
}
