import CarparkWizardNav from '@/components/CarparkWizardNav';
import CarparkStep2Island from '@/features/booking/CarparkStep2Island';
import { fetchPageMetaBySlugs } from '@/graphql/catalog';

export const dynamic = 'force-dynamic';

export default async function CarparkSpacesPage() {
	const meta = await fetchPageMetaBySlugs(['carpark', 'parking', 'parking-booking']);
	const pageTitle = meta.carparkStep2Title?.trim() || 'เลือกช่องจอดรถ';
	const fullNotice = meta.carparkNoticeFull?.trim() || 'ช่องจอดเต็มทั้งหมดในช่วงเวลาที่เลือก';

	return (
		<section id="okp-page-carpark-step2" className="okp-page okp-page--carpark-step2 mx-auto box-content max-w-[1320px] px-4 py-8 pb-28 md:px-6 lg:px-8 lg:pb-12" data-figma-page="03-carpark-step2">
			<CarparkWizardNav activeStep={2} />
			<CarparkStep2Island pageTitle={pageTitle} fullNotice={fullNotice} />
		</section>
	);
}
