"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {Button} from "@/components/ui/button";
import {useToast} from "@/components/ui/toast";

export function PresenterEndSessionButton({
	sessionId,
	label = "End session",
	variant = "outline",
}: {
	sessionId: string;
	label?: string;
	variant?: "default" | "outline" | "destructive" | "secondary" | "ghost" | "link";
}) {
	const router = useRouter();
	const {addToast} = useToast();
	const [loading, setLoading] = useState(false);

	async function onEnd() {
		setLoading(true);
		try {
			const res = await fetch(`/api/sessions/${sessionId}/end`, {method: "POST"});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) {
				addToast({
					type: "error",
					message: typeof data.error === "string" ? data.error : "Could not end session",
				});
				return;
			}
			addToast({
				type: "success",
				message: data.alreadyEnded ? "Session was already ended." : "Session ended.",
			});
			router.push(`/sessions/${sessionId}`);
			router.refresh();
		} finally {
			setLoading(false);
		}
	}

	return (
		<Button type="button" variant={variant} loading={loading} onClick={onEnd}>
			{label}
		</Button>
	);
}
