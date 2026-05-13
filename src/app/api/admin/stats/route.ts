import {NextResponse} from "next/server";
import {requireAdminGate} from "@/lib/admin-guard";
import {getAdminOverviewData} from "@/lib/admin-overview";

export async function GET() {
	const gate = await requireAdminGate();
	if (!gate.ok) return gate.response;

	const data = await getAdminOverviewData();
	return NextResponse.json({success: true, data});
}
