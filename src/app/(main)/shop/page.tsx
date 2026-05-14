import {auth} from "@/lib/auth";
import {redirect} from "next/navigation";
import {AISessionShop} from "@/components/shop/AISessionShop";
import {PointsShop} from "@/components/shop/PointsShop";

export const metadata = {
	title: "Shop | KlariSpeak",
	description: "Extra coaching report runs and points for live hosting",
};

export default async function ShopPage() {
	const session = await auth();
	if (!session?.user) {
		redirect("/login");
	}

	return (
		<div className="min-h-screen bg-gradient-to-b from-background to-muted/50 py-12">
			<div className="max-w-6xl mx-auto px-4 space-y-12">
				<section>
					<AISessionShop />
				</section>

				<section>
					<PointsShop />
				</section>
			</div>
		</div>
	);
}
