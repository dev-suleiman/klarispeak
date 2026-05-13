/**
 * Pay-as-you-go point packs (USD). Single source for shop UI + checkout API + webhook validation.
 */
export const POINT_PURCHASE_BUNDLES = [
	{id: "SMALL", points: 5, priceUsd: 0.5, label: "Small bundle", popular: false},
	{id: "MEDIUM", points: 15, priceUsd: 1.0, label: "Medium bundle", popular: false},
	{id: "LARGE", points: 40, priceUsd: 2.0, label: "Large bundle", popular: true},
	{id: "XL", points: 100, priceUsd: 5.0, label: "XL bundle", popular: false},
] as const;

export type PointBundleId = (typeof POINT_PURCHASE_BUNDLES)[number]["id"];

export function getPointPurchaseBundle(
	id: string,
): (typeof POINT_PURCHASE_BUNDLES)[number] | undefined {
	return POINT_PURCHASE_BUNDLES.find((b) => b.id === id);
}
