import Link from 'next/link';
import HomeHeroIsland from '@/components/HomeHeroIsland';
import { HOME_CATALOG_QUERY, type HomeCatalogData } from '@/graphql/catalog';
import { wpGraphQL } from '@/lib/graphql/client';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
	const data = await wpGraphQL<HomeCatalogData>(HOME_CATALOG_QUERY);
	const pages = data.pages?.nodes ?? [];
	const homePage =
		pages.find((p) => p.isFrontPage) ||
		pages.find((p) => ['home', 'front-page', 'index'].includes(p.slug.toLowerCase())) ||
		null;
	const meta = homePage?.okpPageMeta;

	const tabParkingLabel = meta?.homeTabParking?.trim() || 'จองที่จอดรถ';
	const tabCarrentLabel = meta?.homeTabCarrent?.trim() || 'รถพร้อมคนขับ';
	const heroTitleLine1 = meta?.homeHeroTitle?.trim() || 'ที่จอดรถ';
	const heroTitleLine2 = meta?.homeHeroTitleAccent?.trim() || 'ใกล้สนามบิน';
	const heroSubtitle =
		meta?.homeHeroSubtitle?.trim() || 'เลือกช่องจอดใกล้สุวรรณภูมิ พร้อมกำหนดวันและเวลาจอดล่วงหน้า';
	const ctaPrimaryText = meta?.homeCtaPrimaryText?.trim() || 'เริ่มจองที่จอด';
	const ctaPrimaryUrl = meta?.homeCtaPrimaryUrl?.trim() || '/carpark';
	const ctaSecondaryText = meta?.homeCtaSecondary?.trim() || 'ดูวิธีจอง';
	const airportCode = meta?.homeAirportCode?.trim() || 'BKK';
	const airportName = meta?.homeAirportName?.trim() || 'สุวรรณภูมิ';
	const stepsTitle = meta?.homeStepsTitle?.trim() || 'วิธีจองที่จอดรถ';
	const stepsList = [
		{
			num: '01',
			title: meta?.homeStep1Title?.trim() || 'กำหนดเวลา',
			desc: meta?.homeStep1Desc?.trim() || 'เลือกสนามบิน เวลาเข้าและออก พร้อมจำนวนรถ',
		},
		{
			num: '02',
			title: meta?.homeStep2Title?.trim() || 'เลือกช่องจอด',
			desc: meta?.homeStep2Desc?.trim() || 'ดูผังหรือรายการช่องว่าง แล้วกรอกทะเบียนรถแต่ละคัน',
		},
		{
			num: '03',
			title: meta?.homeStep3Title?.trim() || 'ระบุข้อมูลผู้จอง',
			desc: meta?.homeStep3Desc?.trim() || 'เลือกบริการเสริมและกรอกข้อมูลติดต่อ',
		},
		{
			num: '04',
			title: meta?.homeStep4Title?.trim() || 'ตรวจสอบการจอง',
			desc: meta?.homeStep4Desc?.trim() || 'ตรวจช่องจอด ทะเบียน และยอดชำระก่อนยืนยัน',
		},
	];
	const shuttleEyebrow = meta?.homeShuttleEyebrow?.trim() || 'AIRPORT TRANSFER';
	const shuttleTitle = meta?.homeShuttleTitle?.trim() || 'ลงเครื่องแล้วไปต่อ';
	const shuttleDesc =
		meta?.homeShuttleDesc?.trim() ||
		'นัดรถพร้อมคนขับให้มารับที่สนามบิน แล้วเดินทางต่อไปยังจุดหมายของคุณ';
	const shuttleCtaText = meta?.homeShuttleCtaText?.trim() || 'ค้นหารถพร้อมคนขับ';
	const shuttleCtaUrl = meta?.homeShuttleCtaUrl?.trim() || '/carrent';

	return (
		<div id="okp-page-home" className="okp-page okp-page--home">
			<HomeHeroIsland
				tabParkingLabel={tabParkingLabel}
				tabCarrentLabel={tabCarrentLabel}
				heroTitleLine1={heroTitleLine1}
				heroTitleLine2={heroTitleLine2}
				heroSubtitle={heroSubtitle}
				ctaPrimaryText={ctaPrimaryText}
				ctaPrimaryUrl={ctaPrimaryUrl}
				ctaSecondaryText={ctaSecondaryText}
				airportCode={airportCode}
				airportName={airportName}
			/>

			<section id="how-to-book" className="okp-home-steps pt-2">
				<div id="okp-home-steps-inner" className="okp-home-steps__inner mx-auto box-content max-w-[1200px] px-4 md:px-6 lg:px-8">
					<div id="okp-home-steps-divider" className="okp-home-steps__divider h-px bg-border" />
					<h2 id="okp-home-steps-heading" className="okp-home-steps__heading mt-[52px] mb-9 text-page-title font-medium text-foreground">
						{stepsTitle}
					</h2>
					<div id="okp-home-steps-grid" className="okp-home-steps__grid grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
						{stepsList.map((step, index) => (
							<article id={`okp-step-card-${index + 1}`} key={step.num} className="okp-home-steps__item">
								<span
									id={`okp-step-num-${index + 1}`}
									className="okp-home-steps__badge inline-flex size-[30px] items-center justify-center rounded-full bg-accent font-mono text-xs font-medium text-accent-foreground"
								>
									{step.num}
								</span>
								<h3 id={`okp-step-title-${index + 1}`} className="okp-home-steps__title mt-2.5 mb-1.5 text-sm font-medium text-foreground">
									{step.title}
								</h3>
								<p id={`okp-step-desc-${index + 1}`} className="okp-home-steps__desc m-0 text-xs font-normal text-muted-foreground">
									{step.desc}
								</p>
							</article>
						))}
					</div>
				</div>
			</section>

			<section id="okp-home-transfer" className="okp-home-transfer mt-16">
				<div id="okp-home-transfer-inner" className="okp-home-transfer__inner mx-auto box-content max-w-[1200px] px-4 md:px-6 lg:px-8">
					<div
						id="okp-home-transfer-card"
						className="okp-home-transfer__card grid grid-cols-1 items-center overflow-hidden rounded-[var(--radius-card)] border border-border bg-card lg:grid-cols-[580px_minmax(0,1fr)]"
					>
						<div id="okp-home-transfer-media" className="okp-home-transfer__media h-[260px] lg:h-[386.7px]">
							<img
								id="okp-home-transfer-img"
								className="okp-home-transfer__img block size-full rounded-[var(--radius-card)] object-cover"
								src="/images/home-transfer.png"
								alt="ผู้เดินทางกับรถที่สนามบิน"
							/>
						</div>
						<div id="okp-home-transfer-body" className="okp-home-transfer__body p-6 sm:p-8 lg:px-14 lg:py-10">
							<div id="okp-home-transfer-eyebrow" className="okp-home-transfer__eyebrow font-mono text-xs font-medium tracking-[1.6px] text-[var(--primary-text)]">
								{shuttleEyebrow}
							</div>
							<h2 id="okp-home-transfer-title" className="okp-home-transfer__title mt-2.5 mb-4 text-page-title font-medium text-foreground">
								{shuttleTitle}
							</h2>
							<p id="okp-home-transfer-desc" className="okp-home-transfer__desc mt-0 mb-7 max-w-[390px] text-xs font-normal text-muted-foreground">
								{shuttleDesc}
							</p>
							<Link
								id="okp-home-transfer-cta"
								className="okp-home-transfer__cta inline-flex h-[46.4px] items-center justify-center rounded-full bg-foreground px-6 text-xs font-medium text-background no-underline transition-opacity hover:opacity-90"
								href={shuttleCtaUrl}
							>
								{shuttleCtaText}
							</Link>
						</div>
					</div>
				</div>
			</section>
		</div>
	);
}
