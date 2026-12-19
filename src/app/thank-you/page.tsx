import ThankYouIsland from '@/features/booking/ThankYouIsland';
import { fetchPageMetaBySlugs } from '@/graphql/catalog';

export const dynamic = 'force-dynamic';

export default async function ThankYouPage() {
	const meta = await fetchPageMetaBySlugs(['thank-you', 'thank', 'page-thank']);
	const pageTitle = meta.thankTitle?.trim() || 'จองและชำระเงินสำเร็จ';
	const pageSubtitle = meta.thankSubtitle?.trim() || 'ระบบได้ส่งรายละเอียดการจองและ QR Code ไปยังอีเมลของท่านแล้ว';
	const nextNote = meta.thankNextNote?.trim() || 'กรุณาแสดง QR Code ต่อเจ้าหน้าที่เมื่อถึงจุดจอด';

	return (
		<section id="okp-page-thank-you" className="okp-page okp-page--thank-you mx-auto box-content max-w-[1200px] px-4 py-16 md:px-6 lg:px-8" data-figma-page="10-thank-you">
			<ThankYouIsland pageTitle={pageTitle} pageSubtitle={pageSubtitle} nextNote={nextNote} />
		</section>
	);
}
