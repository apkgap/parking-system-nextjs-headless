import CarparkWizardNav from '@/components/CarparkWizardNav';
import CarparkReviewIsland from '@/features/booking/CarparkReviewIsland';
import { fetchPageMetaBySlugs } from '@/graphql/catalog';

export const dynamic = 'force-dynamic';

export default async function CarparkReviewPage() {
	const meta = await fetchPageMetaBySlugs(['carpark', 'parking', 'parking-booking']);
	const pageTitle = meta.carparkStep4Title?.trim() || 'ตรวจสอบและยืนยันการจอง';

	return (
		<section id="okp-page-carpark-step4" className="okp-page okp-page--carpark-step4 mx-auto box-content max-w-[1200px] px-4 py-12 md:px-6 lg:px-8" data-figma-page="05-carpark-step4">
			<header className="mb-7">
				<div className="font-mono text-xs font-medium text-[var(--primary-text)]">STEP 04 · REVIEW & CONFIRM</div>
				<h1 className="mt-2 mb-2 text-page-title font-medium text-foreground">{pageTitle}</h1>
			</header>
			<CarparkWizardNav activeStep={4} />
			<CarparkReviewIsland />
		</section>
	);
}
