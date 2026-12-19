import CheckoutIsland from '@/features/booking/CheckoutIsland';
import { fetchPageMetaBySlugs } from '@/graphql/catalog';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
	const meta = await fetchPageMetaBySlugs(['checkout', 'payment']);
	const pageTitle = meta.checkoutTitle?.trim() || 'ชำระเงิน';
	const instruction = meta.checkoutInstruction?.trim() || 'กรุณาตรวจสอบยอดชำระและเลือกช่องทางชำระเงิน';
	const supportNote = meta.checkoutSupportNote?.trim() || 'หากพบปัญหาการชำระเงิน กรุณาติดต่อ Line OA';

	return (
		<section id="okp-page-checkout" className="okp-page okp-page--checkout mx-auto box-content max-w-[1200px] px-4 py-12 md:px-6 lg:px-8" data-figma-page="09-checkout">
			<header className="mb-8">
				<div className="font-mono text-xs font-medium text-[var(--primary-text)]">STEP 09 · CHECKOUT</div>
				<h1 className="mt-2 mb-2 text-page-title font-medium text-foreground">{pageTitle}</h1>
				<p className="m-0 text-xs font-normal text-muted-foreground">{instruction}</p>
			</header>
			<CheckoutIsland supportNote={supportNote} />
		</section>
	);
}
