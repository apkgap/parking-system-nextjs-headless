import Link from 'next/link';
import { fetchPageMetaBySlugs, HOME_CATALOG_QUERY, type HomeCatalogData } from '@/graphql/catalog';
import { wpGraphQL } from '@/lib/graphql/client';

export const dynamic = 'force-dynamic';

export default async function CarrentSearchPage() {
	const [meta, catalog] = await Promise.all([
		fetchPageMetaBySlugs(['carrent', 'rentcar']),
		wpGraphQL<HomeCatalogData>(HOME_CATALOG_QUERY),
	]);

	const pageTitle = meta.carrentTitle?.trim() || 'เช่ารถพร้อมคนขับ';
	const pageSubtitle = meta.carrentSubtitle?.trim() || 'เลือกต้นทาง ปลายทาง และแพ็กเกจรถเช่าที่ต้องการ';
	const searchBtnText = meta.carrentSearchBtn?.trim() || 'ค้นหาแพ็กเกจ';
	const locations = catalog.carLocations?.nodes ?? [];
	const packages = catalog.rentalPackages?.nodes ?? [];

	return (
		<section id="okp-page-carrent-search" className="okp-page okp-page--carrent-search mx-auto box-content max-w-[1200px] px-4 py-12 md:px-6 lg:px-8" data-figma-page="06-carrent-search">
			<header className="mb-8">
				<div className="font-mono text-xs font-medium text-[var(--primary-text)]">AIRPORT TRANSFER · CAR RENTAL</div>
				<h1 className="mt-2 mb-2 text-page-title font-medium text-foreground">{pageTitle}</h1>
				<p className="m-0 text-xs font-normal text-muted-foreground">{pageSubtitle}</p>
			</header>

			<div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,527px)_minmax(0,1fr)]">
				<form className="flex flex-col gap-5 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8" action="/carrent/results" method="get">
					<h2 className="m-0 text-sm font-medium text-foreground">ค้นหาเส้นทาง</h2>
					<div className="flex flex-col gap-1.5">
						<label className="text-xs font-medium text-foreground" htmlFor="okp-carrent-origin">ต้นทาง</label>
						<select id="okp-carrent-origin" className="h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground" name="origin">
							<option value="">เลือกจุดรับต้นทาง</option>
							{locations.map((loc) => (
								<option key={loc.databaseId} value={loc.slug}>{loc.title}</option>
							))}
						</select>
					</div>
					<div className="flex flex-col gap-1.5">
						<label className="text-xs font-medium text-foreground" htmlFor="okp-carrent-dest">ปลายทาง</label>
						<select id="okp-carrent-dest" className="h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground" name="destination">
							<option value="">เลือกจุดหมายปลายทาง</option>
							{locations.map((loc) => (
								<option key={loc.databaseId} value={loc.slug}>{loc.title}</option>
							))}
						</select>
					</div>
					<button className="inline-flex h-[46px] w-full cursor-pointer items-center justify-center rounded-full border-0 bg-primary px-6 text-xs font-medium text-primary-foreground transition hover:brightness-95" type="submit">
						{searchBtnText} →
					</button>
				</form>

				<div className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8">
					<h2 className="m-0 text-sm font-medium text-foreground">แพ็กเกจยอดนิยมจาก WordPress ({packages.length})</h2>
					<div className="flex flex-col gap-3">
						{packages.slice(0, 4).map((pkg) => (
							<Link
								key={pkg.databaseId}
								className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-background px-4 py-3.5 text-xs no-underline transition hover:border-primary"
								href={`/carrent/booking?package=${pkg.databaseId}`}
							>
								<div>
									<div className="font-medium text-foreground">{pkg.title}</div>
									<div className="text-muted-foreground">{[pkg.origin, pkg.destination].filter(Boolean).join(' → ') || 'รถพร้อมคนขับ'}</div>
								</div>
								<strong className="font-semibold text-[var(--primary-text)]">
									{pkg.price !== null ? `฿${pkg.price.toLocaleString('th-TH')}` : 'สอบถามราคา'}
								</strong>
							</Link>
						))}
					</div>
				</div>
			</div>
		</section>
	);
}
