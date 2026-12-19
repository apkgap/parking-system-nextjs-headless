import Link from 'next/link';
import { fetchPageMetaBySlugs, HOME_CATALOG_QUERY, type HomeCatalogData } from '@/graphql/catalog';
import { wpGraphQL } from '@/lib/graphql/client';

export const dynamic = 'force-dynamic';

interface ResultsPageProps {
	searchParams: Promise<{ origin?: string; destination?: string }>;
}

export default async function CarrentResultsPage({ searchParams }: ResultsPageProps) {
	const [{ origin = '', destination = '' }, meta, catalog] = await Promise.all([
		searchParams,
		fetchPageMetaBySlugs(['carrent', 'rentcar']),
		wpGraphQL<HomeCatalogData>(HOME_CATALOG_QUERY),
	]);

	const pageTitle = meta.carrentTitle?.trim() || 'เช่ารถพร้อมคนขับ · ผลค้นหา';
	const emptyText = meta.carrentEmptyText?.trim() || 'ไม่พบแพ็กเกจสำหรับเส้นทางที่เลือก';
	const allPackages = catalog.rentalPackages?.nodes ?? [];
	const oNorm = origin.trim().toLowerCase();
	const dNorm = destination.trim().toLowerCase();
	const filtered = allPackages.filter((pkg) => {
		const po = (pkg.origin || '').toLowerCase();
		const pd = (pkg.destination || '').toLowerCase();
		const okO = !oNorm || po.includes(oNorm) || oNorm.includes(po);
		const okD = !dNorm || pd.includes(dNorm) || dNorm.includes(pd);
		return okO && okD;
	});
	const packages = filtered.length > 0 ? filtered : allPackages;

	return (
		<section id="okp-page-carrent-results" className="okp-page okp-page--carrent-results mx-auto box-content max-w-[1200px] px-4 py-12 md:px-6 lg:px-8" data-figma-page="07-carrent-results">
			<header className="mb-8 flex flex-wrap items-end justify-between gap-4">
				<div>
					<div className="font-mono text-xs font-medium text-[var(--primary-text)]">SEARCH RESULTS</div>
					<h1 className="mt-2 mb-0 text-page-title font-medium text-foreground">{pageTitle}</h1>
				</div>
				<Link className="inline-flex h-[46px] items-center justify-center rounded-full border border-border bg-card px-5 text-xs font-medium text-foreground no-underline hover:bg-secondary" href="/carrent">
					← เปลี่ยนเส้นทาง
				</Link>
			</header>

			{packages.length === 0 ? (
				<div className="rounded-[var(--radius-card)] border border-dashed border-border bg-card p-10 text-center text-xs text-muted-foreground">
					{emptyText}
				</div>
			) : (
				<div id="okp-carrent-results-grid" className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
					{packages.map((pkg) => (
						<article key={pkg.databaseId} className="flex flex-col justify-between gap-4 rounded-[var(--radius-card)] border border-border bg-card p-6">
							<div>
								<span className="inline-flex rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
									{pkg.carType || 'รถพร้อมคนขับ'}
								</span>
								<h2 className="mt-3 mb-1.5 text-sm font-medium text-foreground">{pkg.title}</h2>
								<p className="m-0 text-xs text-muted-foreground">
									{[pkg.origin, pkg.destination].filter(Boolean).join(' → ') || 'เส้นทางตามแพ็กเกจ'}
								</p>
							</div>
							<div className="flex items-center justify-between gap-3 border-t border-border pt-4">
								<strong className="text-sm font-semibold text-[var(--primary-text)]">
									{pkg.price !== null ? `฿${pkg.price.toLocaleString('th-TH')}` : 'สอบถามราคา'}
								</strong>
								<Link
									className="inline-flex h-[46px] items-center justify-center rounded-full bg-primary px-5 text-xs font-medium text-primary-foreground no-underline transition hover:brightness-95"
									href={`/carrent/booking?package=${pkg.databaseId}`}
								>
									เลือกแพ็กเกจ
								</Link>
							</div>
						</article>
					))}
				</div>
			)}
		</section>
	);
}
