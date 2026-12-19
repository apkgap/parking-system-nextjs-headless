import CarrentBookingIsland from '@/features/booking/CarrentBookingIsland';
import { fetchPageMetaBySlugs, HOME_CATALOG_QUERY, type HomeCatalogData } from '@/graphql/catalog';
import { wpGraphQL } from '@/lib/graphql/client';

export const dynamic = 'force-dynamic';

export default async function CarrentBookingPage() {
	const [meta, catalog] = await Promise.all([
		fetchPageMetaBySlugs(['carrent', 'rentcar']),
		wpGraphQL<HomeCatalogData>(HOME_CATALOG_QUERY),
	]);
	const pageTitle = meta.carrentTitle?.trim() || 'เช่ารถพร้อมคนขับ · ข้อมูลเดินทาง';
	const packages = catalog.rentalPackages?.nodes ?? [];

	return (
		<section id="okp-page-carrent-booking" className="okp-page okp-page--carrent-booking mx-auto box-content max-w-[1200px] px-4 py-12 md:px-6 lg:px-8" data-figma-page="08-carrent-booking">
			<header className="mb-8">
				<div className="font-mono text-xs font-medium text-[var(--primary-text)]">TRAVEL DETAILS</div>
				<h1 className="mt-2 mb-0 text-page-title font-medium text-foreground">{pageTitle}</h1>
			</header>
			<CarrentBookingIsland packages={packages} />
		</section>
	);
}
