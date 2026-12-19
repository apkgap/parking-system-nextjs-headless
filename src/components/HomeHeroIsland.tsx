'use client';

import { useState } from 'react';
import Link from 'next/link';

interface HomeHeroIslandProps {
	tabParkingLabel: string;
	tabCarrentLabel: string;
	heroTitleLine1: string;
	heroTitleLine2: string;
	heroSubtitle: string;
	ctaPrimaryText: string;
	ctaPrimaryUrl: string;
	ctaSecondaryText: string;
	airportCode: string;
	airportName: string;
}

export default function HomeHeroIsland({
	tabParkingLabel,
	tabCarrentLabel,
	heroTitleLine1,
	heroTitleLine2,
	heroSubtitle,
	ctaPrimaryText,
	ctaPrimaryUrl,
	ctaSecondaryText,
	airportCode,
	airportName,
}: HomeHeroIslandProps) {
	const [mode, setMode] = useState<'parking' | 'carrent'>('parking');
	const isParking = mode === 'parking';

	return (
		<section id="okp-home-hero" className="okp-home-hero py-12 lg:pt-12 lg:pb-16">
			<div
				id="okp-home-hero-grid"
				className="okp-home-hero__grid mx-auto box-content grid max-w-[1200px] grid-cols-1 items-center justify-between gap-10 px-4 md:px-6 lg:grid-cols-[minmax(0,440px)_minmax(0,672.8px)] lg:px-8"
			>
				<div id="okp-home-hero-copy" className="okp-home-hero__copy">
					<div
						id="okp-service-switch"
						className="okp-service-switch inline-flex items-center gap-1 rounded-full bg-secondary p-[5px]"
						role="tablist"
						aria-label="เลือกบริการ"
					>
						<button
							id="okp-switch-parking"
							className={`okp-service-switch__btn h-[42.8px] cursor-pointer rounded-full border-0 px-[18px] text-xs font-normal transition-colors ${
								isParking ? 'bg-foreground text-background' : 'bg-transparent text-foreground'
							}`}
							type="button"
							role="tab"
							aria-selected={isParking}
							onClick={() => setMode('parking')}
						>
							{tabParkingLabel}
						</button>
						<button
							id="okp-switch-carrent"
							className={`okp-service-switch__btn h-[42.8px] cursor-pointer rounded-full border-0 px-[18px] text-xs font-normal transition-colors ${
								!isParking ? 'bg-foreground text-background' : 'bg-transparent text-foreground'
							}`}
							type="button"
							role="tab"
							aria-selected={!isParking}
							onClick={() => setMode('carrent')}
						>
							{tabCarrentLabel}
						</button>
					</div>

					<h1 id="okp-hero-heading" className="okp-home-hero__title mt-5 mb-0 flex flex-col text-hero font-medium">
						<span id="okp-hero-line1" className="okp-home-hero__line1 text-foreground">
							{isParking ? heroTitleLine1 : 'รถพร้อมคนขับ'}
						</span>
						<span id="okp-hero-line2" className="okp-home-hero__line2 text-[var(--primary-text)]">
							{isParking ? heroTitleLine2 : 'รับส่งสนามบิน'}
						</span>
					</h1>

					<p id="okp-hero-subtitle" className="okp-home-hero__subtitle mt-5 mb-0 max-w-[380px] text-xs font-normal text-muted-foreground">
						{isParking ? heroSubtitle : 'นัดรถพร้อมคนขับรับส่งถึงจุดหมาย พร้อมติดตามเที่ยวบิน'}
					</p>

					<div id="okp-hero-actions" className="okp-home-hero__actions mt-9 flex flex-wrap items-center gap-5">
						<Link
							id="okp-hero-cta"
							className="okp-home-hero__cta inline-flex h-[56.4px] items-center justify-center gap-2 rounded-full bg-primary px-7 text-xs font-medium text-primary-foreground no-underline transition hover:brightness-95"
							href={isParking ? ctaPrimaryUrl : '/carrent'}
						>
							<span id="okp-hero-cta-text" className="okp-home-hero__cta-text">
								{isParking ? ctaPrimaryText : 'ค้นหารถพร้อมคนขับ'}
							</span>
							<span id="okp-hero-cta-arrow" className="okp-home-hero__cta-arrow" aria-hidden="true">
								→
							</span>
						</Link>
						<a
							id="okp-hero-secondary"
							className="okp-home-hero__secondary inline-flex items-center gap-1.5 text-xs font-normal text-foreground no-underline hover:text-[var(--primary-text)]"
							href="#how-to-book"
						>
							<span id="okp-hero-secondary-text" className="okp-home-hero__secondary-text">
								{ctaSecondaryText}
							</span>
							<span id="okp-hero-secondary-arrow" className="okp-home-hero__secondary-arrow" aria-hidden="true">
								↓
							</span>
						</a>
					</div>
				</div>

				<div
					id="okp-hero-media"
					className="okp-home-hero__media relative h-[360px] w-full overflow-hidden rounded-[32px] lg:h-[570px]"
				>
					<img
						id="okp-hero-image"
						className="okp-home-hero__img block size-full object-cover"
						src={isParking ? '/images/home-hero-parking.png' : '/images/home-transfer.png'}
						alt="รถสีขาวในอาคารจอดรถ OK Parking"
					/>
					{isParking && (
						<div
							id="okp-hero-caption"
							className="okp-home-hero__figcaption absolute bottom-6 left-6 inline-flex h-[50.4px] items-center gap-3 rounded-[14px] bg-[#101010]/90 px-5 text-xs font-medium text-white backdrop-blur-xs"
						>
							<span id="okp-hero-caption-icon" className="okp-home-hero__caption-icon" aria-hidden="true">
								✈
							</span>
							<span id="okp-hero-airport-code" className="okp-home-hero__airport-code text-xs font-medium">
								{airportCode}
							</span>
							<span id="okp-hero-caption-divider" className="okp-home-hero__caption-divider h-[22px] w-px bg-[#777777]" aria-hidden="true" />
							<span id="okp-hero-airport-name" className="okp-home-hero__airport-name text-xs font-medium">
								{airportName}
							</span>
						</div>
					)}
				</div>
			</div>
		</section>
	);
}
