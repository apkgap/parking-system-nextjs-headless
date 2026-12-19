import CarparkWizardNav from '@/components/CarparkWizardNav';
import CarparkCustomerIsland from '@/features/booking/CarparkCustomerIsland';
import { fetchPageMetaBySlugs } from '@/graphql/catalog';

export const dynamic = 'force-dynamic';

export default async function CarparkCustomerPage() {
	const meta = await fetchPageMetaBySlugs(['carpark', 'parking', 'customer-information']);
	const pageTitle = meta.carparkStep3Title?.trim() || 'บริการเสริมและข้อมูลผู้จอง';

	return (
		<section id="okp-page-carpark-step3" className="okp-page okp-page--carpark-step3 mx-auto box-content max-w-[1200px] px-4 py-12 md:px-6 lg:px-8" data-figma-page="04-carpark-step3">
			<header className="mb-7">
				<div className="font-mono text-xs font-medium text-[var(--primary-text)]">STEP 03 · CUSTOMER & ADD-ONS</div>
				<h1 className="mt-2 mb-2 text-page-title font-medium text-foreground">{pageTitle}</h1>
			</header>
			<CarparkWizardNav activeStep={3} />
			<CarparkCustomerIsland />
		</section>
	);
}
