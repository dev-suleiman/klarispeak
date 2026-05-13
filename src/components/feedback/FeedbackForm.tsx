"use client";
import {useState} from "react";
import {Star, Send, Lightbulb} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Textarea} from "@/components/ui/textarea";
import {cn} from "@/lib/utils";
import {useToast} from "@/components/ui/toast";

interface FeedbackFormProps {
	sessionId: string;
	onSuccess?: () => void;
}

const dimensions = [
	{
		key: "confidenceRating",
		label: "Confidence",
		description: "How confident did the presenter appear?",
	},
	{
		key: "clarityRating",
		label: "Clarity",
		description: "Was the message clear and easy to follow?",
	},
	{
		key: "engagementRating",
		label: "Engagement",
		description: "How engaged were you throughout?",
	},
	{
		key: "paceRating",
		label: "Pace",
		description: "Was the speaking pace comfortable?",
	},
] as const;

const FEEDBACK_TEMPLATES = {
	whatWorked: [
		"Their opening hook immediately grabbed my attention because...",
		"I appreciated the specific example they used to illustrate...",
		"The presenter's tone and energy made me feel...",
	],
	whatToImprove: [
		"Slow down during technical sections. Pause after key points to let ideas settle.",
		"Use more pauses between sentences instead of filler words like 'um' and 'uh'.",
		"Add 1-2 concrete examples to the section about... to make it more relatable.",
	],
};

function StarRating({
	value,
	onChange,
}: {
	value: number;
	onChange: (v: number) => void;
}) {
	const [hovered, setHovered] = useState(0);
	return (
		<div className="flex gap-1">
			{[1, 2, 3, 4, 5].map((star) => (
				<button
					key={star}
					type="button"
					onClick={() => onChange(star)}
					onMouseEnter={() => setHovered(star)}
					onMouseLeave={() => setHovered(0)}
					className="transition-transform hover:scale-110"
				>
					<Star
						className={cn(
							"w-6 h-6 transition-colors",
							star <= (hovered || value)
								? "text-accent fill-accent"
								: "text-muted-foreground",
						)}
					/>
				</button>
			))}
		</div>
	);
}

export function FeedbackForm({sessionId, onSuccess}: FeedbackFormProps) {
	const {addToast} = useToast();
	const [ratings, setRatings] = useState({
		confidenceRating: 0,
		clarityRating: 0,
		engagementRating: 0,
		paceRating: 0,
	});
	const [whatWorked, setWhatWorked] = useState("");
	const [whatToImprove, setWhatToImprove] = useState("");
	const [loading, setLoading] = useState(false);
	const [submitted, setSubmitted] = useState(false);

	const allRated = Object.values(ratings).every((v) => v > 0);
	const allTextFilled =
		whatWorked.trim().length >= 10 && whatToImprove.trim().length >= 10;
	const canSubmit = allRated && allTextFilled;

	async function handleSubmit() {
		if (!allRated) {
			addToast({type: "error", message: "Please rate all 4 dimensions"});
			return;
		}
		if (!allTextFilled) {
			addToast({
				type: "error",
				message:
					"Please provide detailed feedback in both fields (minimum 10 characters each)",
			});
			return;
		}

		setLoading(true);
		try {
			const res = await fetch(`/api/sessions/${sessionId}/feedback`, {
				method: "POST",
				headers: {"Content-Type": "application/json"},
				body: JSON.stringify({...ratings, whatWorked, whatToImprove}),
			});
			if (!res.ok)
				throw new Error((await res.json()).error ?? "Failed to submit");
			const data = await res.json();
			addToast({
				type: "points",
				message: `+${data.pointsEarned} pts for your feedback!`,
			});
			setSubmitted(true);
			onSuccess?.();
		} catch (err: any) {
			addToast({type: "error", message: err.message});
		} finally {
			setLoading(false);
		}
	}

	if (submitted) {
		return (
			<div className="text-center py-12">
				<div className="w-16 h-16 gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
					<Send className="w-8 h-8 text-white" />
				</div>
				<h3 className="text-xl font-bold mb-2">Feedback submitted!</h3>
				<p className="text-muted-foreground">
					Thank you for helping this presenter grow.
				</p>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<div>
				<h3 className="text-lg font-bold mb-1">Share your feedback</h3>
				<p className="text-muted-foreground text-sm">
					Your detailed feedback helps presenters improve. Be specific
					and constructive.
				</p>
			</div>

			{/* Star ratings */}
			<div className="space-y-4">
				{dimensions.map((dim) => (
					<div
						key={dim.key}
						className="flex items-center justify-between gap-4"
					>
						<div>
							<p className="font-medium text-sm">{dim.label}</p>
							<p className="text-xs text-muted-foreground">
								{dim.description}
							</p>
						</div>
						<StarRating
							value={ratings[dim.key]}
							onChange={(v) =>
								setRatings((r) => ({...r, [dim.key]: v}))
							}
						/>
					</div>
				))}
			</div>

			{/* Text fields with templates */}
			<div className="space-y-4">
				<div>
					<div className="flex items-center gap-2 mb-2">
						<label className="text-sm font-medium">
							One thing that worked well *
						</label>
						<span className="text-xs text-muted-foreground">
							({whatWorked.length} chars)
						</span>
					</div>
					<Textarea
						placeholder="Be specific. What exactly did they do well? Give one concrete example..."
						value={whatWorked}
						onChange={(e) => setWhatWorked(e.target.value)}
						rows={3}
						className={cn(
							"resize-none",
							whatWorked.trim().length < 10 &&
								whatWorked.length > 0 &&
								"border-orange-500",
						)}
					/>
					<div className="mt-2 space-y-1">
						<div className="flex items-center gap-2 text-xs text-muted-foreground">
							<Lightbulb className="w-3 h-3" />
							<span>Ideas:</span>
						</div>
						<div className="grid gap-1">
							{FEEDBACK_TEMPLATES.whatWorked.map(
								(template, i) => (
									<button
										key={i}
										onClick={() => setWhatWorked(template)}
										className="text-left text-xs px-2 py-1 rounded hover:bg-accent/10 transition-colors text-muted-foreground hover:text-foreground"
									>
										"{template}"
									</button>
								),
							)}
						</div>
					</div>
				</div>

				<div>
					<div className="flex items-center gap-2 mb-2">
						<label className="text-sm font-medium">
							One thing to improve *
						</label>
						<span className="text-xs text-muted-foreground">
							({whatToImprove.length} chars)
						</span>
					</div>
					<Textarea
						placeholder="Be constructive. What's one specific area they could work on? Tie it to what you observed..."
						value={whatToImprove}
						onChange={(e) => setWhatToImprove(e.target.value)}
						rows={3}
						className={cn(
							"resize-none",
							whatToImprove.trim().length < 10 &&
								whatToImprove.length > 0 &&
								"border-orange-500",
						)}
					/>
					<div className="mt-2 space-y-1">
						<div className="flex items-center gap-2 text-xs text-muted-foreground">
							<Lightbulb className="w-3 h-3" />
							<span>Ideas:</span>
						</div>
						<div className="grid gap-1">
							{FEEDBACK_TEMPLATES.whatToImprove.map(
								(template, i) => (
									<button
										key={i}
										onClick={() =>
											setWhatToImprove(template)
										}
										className="text-left text-xs px-2 py-1 rounded hover:bg-accent/10 transition-colors text-muted-foreground hover:text-foreground"
									>
										"{template}"
									</button>
								),
							)}
						</div>
					</div>
				</div>
			</div>

			{/* Submit button */}
			<Button
				onClick={handleSubmit}
				disabled={!canSubmit || loading}
				className="w-full"
				size="lg"
			>
				{loading ? "Submitting..." : "Submit Feedback"}
			</Button>

			{!canSubmit && (
				<div className="text-xs text-muted-foreground bg-muted/50 rounded p-3">
					{!allRated && <p>✓ Rate all dimensions</p>}
					{!allTextFilled && (
						<>
							<p>
								✓ "What worked" field needs more detail
								(currently {whatWorked.length} chars)
							</p>
							<p>
								✓ "To improve" field needs more detail
								(currently {whatToImprove.length} chars)
							</p>
						</>
					)}
				</div>
			)}
		</div>
	);
}
