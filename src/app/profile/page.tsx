import Link from 'next/link';
import { ProfileDashboardIsland } from '@/features/auth/AuthIslands';
import { fetchPageMetaBySlugs } from '@/graphql/catalog';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
	const meta = await fetchPageMetaBySlugs(['profile', 'my-account']);
	const pageTitle = meta.profileTitle?.trim() || 'บัญชีของฉัน';
	const emptyBookings = meta.profileEmptyBookings?.trim() || 'ยังไม่มีรายการจอง';
	const emptyPlates = meta.profileEmptyPlates?.trim() || 'ยังไม่มีทะเบียนรถที่บันทึกไว้';

	return (
		<section id="okp-page-profile" className="okp-page okp-page--profile mx-auto box-content max-w-[1200px] px-4 py-12 md:px-6 lg:px-8" data-figma-page="14-profile">
			<header className="mb-8 flex flex-wrap items-end justify-between gap-4">
				<div>
					<div className="font-mono text-xs font-medium text-[var(--primary-text)]">MEMBER DASHBOARD</div>
					<h1 className="mt-2 mb-0 text-page-title font-medium text-foreground">{pageTitle}</h1>
				</div>
				<Link className="inline-flex h-[46px] items-center justify-center rounded-full bg-primary px-6 text-xs font-medium text-primary-foreground no-underline transition hover:brightness-95" href="/carpark">
					จองที่จอดรถ
				</Link>
			</header>
			<ProfileDashboardIsland emptyBookings={emptyBookings} emptyPlates={emptyPlates} />
		</section>
	);
}
