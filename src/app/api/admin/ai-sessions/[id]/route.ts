import {NextResponse} from "next/server";
import {requireAdminGate} from "@/lib/admin-guard";
import {prisma} from "@/lib/db";

const TRANSCRIPT_PREVIEW = 24_000;

export async function GET(
	_req: Request,
	{params}: {params: {id: string}},
) {
	const gate = await requireAdminGate();
	if (!gate.ok) return gate.response;

	const session = await prisma.aISession.findUnique({
		where: {id: params.id},
		select: {
			id: true,
			userId: true,
			topic: true,
			durationSecs: true,
			status: true,
			audioUrl: true,
			transcriptRaw: true,
			createdAt: true,
			user: {select: {id: true, email: true, name: true}},
			report: true,
		},
	});

	if (!session) {
		return NextResponse.json({error: "Not found"}, {status: 404});
	}

	const raw = session.transcriptRaw;
	const truncated =
		raw && raw.length > TRANSCRIPT_PREVIEW
			? raw.slice(0, TRANSCRIPT_PREVIEW) +
				"\n\n… [truncated for admin preview]"
			: raw;

	return NextResponse.json({
		success: true,
		data: {
			...session,
			transcriptRaw: truncated,
			transcriptWasTruncated: Boolean(
				raw && raw.length > TRANSCRIPT_PREVIEW,
			),
		},
	});
}
