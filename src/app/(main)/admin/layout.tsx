import {auth} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {redirect} from "next/navigation";
import AdminShell from "./AdminShell";

export default async function AdminLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const session = await auth();
	if (!session?.user?.id) {
		redirect("/login?callbackUrl=/admin");
	}
	const row = await prisma.user.findUnique({
		where: {id: session.user.id},
		select: {role: true},
	});
	if (row?.role !== "ADMIN") {
		redirect("/dashboard");
	}
	return <AdminShell>{children}</AdminShell>;
}
