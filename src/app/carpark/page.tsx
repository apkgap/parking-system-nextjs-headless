import BookingSummaryCard from '@/components/BookingSummaryCard';
import CarparkWizardNav from '@/components/CarparkWizardNav';
import CarparkStep1Form from '@/features/booking/CarparkStep1Form';
import { fetchPageMetaBySlugs, HOME_CATALOG_QUERY, type HomeCatalogData } from '@/graphql/catalog';
import { wpGraphQL } from '@/lib/graphql/client';

export const dynamic = 'force-dynamic';

export default async function CarparkStep1Page() {
	const [meta, catalog] = await Promise.all([
		fetchPageMetaBySlugs(['carpark', 'parking', 'parking-booking']),
		wpGraphQL<HomeCatalogData>(HOME_CATALOG_QUERY),
	]);

	const pageTitle = meta.carparkTitle?.trim() || 'จองที่จอดรถสนามบิน';
	const pageSubtitle =
		meta.carparkSubtitle?.trim() || 'เลือกวันเวลา ประเภทรถ ช่องจอด และกรอกข้อมูลผู้จอง';
	const notice24h =
		meta.carparkNotice24h?.trim() || 'สำหรับการจองล่วงหน้าน้อยกว่า 24 ชม. กรุณาติดต่อผ่าน Line OA';
	const vehicleTypes = catalog.vehicleTypes?.nodes ?? [];

	return (
		<section id="okp-page-carpark-step1" className="okp-page okp-page--carpark-step1 mx-auto box-content max-w-[1200px] px-4 py-12 md:px-6 lg:px-8" data-figma-page="02-carpark-step1">
			<header id="okp-carpark1-header" className="okp-carpark__header mb-7">
				<div className="font-mono text-xs font-medium text-[var(--primary-text)]">STEP 01 · CARPARK RESERVATION</div>
				<h1 className="mt-2 mb-2 text-page-title font-medium text-foreground">{pageTitle}</h1>
				<p className="m-0 text-xs font-normal text-muted-foreground">{pageSubtitle}</p>
			</header>

			<CarparkWizardNav activeStep={1} />

			<div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
				<CarparkStep1Form vehicleTypes={vehicleTypes} notice24h={notice24h} />
				<BookingSummaryCard idPrefix="okp-carpark1" ctaText="เลือกช่องจอด →" ctaHref="/carpark/spaces" />
			</div>
		</section>
	);
}
