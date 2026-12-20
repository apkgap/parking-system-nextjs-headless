import Link from 'next/link';

interface BookingSummaryCardProps {
	idPrefix: string;
	ctaText: string;
	ctaHref: string;
	locationText?: string;
	vehicleText?: string;
	slotText?: string;
	totalText?: string;
}

export default function BookingSummaryCard({
	idPrefix,
	ctaText,
	ctaHref,
	locationText = 'สนามบินสุวรรณภูมิ (BKK)',
	vehicleText = 'รถยนต์ · 1 คัน',
	slotText = 'ยังไม่ระบุช่อง',
	totalText = 'คำนวณตามจริง',
}: BookingSummaryCardProps) {
	return (
		<aside
			id={`${idPrefix}-summary`}
			className="okp-booking-summary flex flex-col gap-5 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8 lg:sticky lg:top-24"
		>
			<div id={`${idPrefix}-summary-eyebrow`} className="okp-booking-summary__eyebrow font-mono text-xs font-medium text-[var(--primary-text)]">
				BOOKING SUMMARY
			</div>
			<h2 id={`${idPrefix}-summary-title`} className="okp-booking-summary__title m-0 text-sm font-medium text-foreground">
				สรุปรายการจอง
			</h2>
			<dl id={`${idPrefix}-summary-list`} className="okp-booking-summary__list m-0 flex flex-col gap-3 border-y border-border py-4 text-xs">
				<div className="flex items-center justify-between gap-4">
					<dt className="text-muted-foreground">สถานที่</dt>
					<dd id={`${idPrefix}-val-location`} className="m-0 font-medium text-foreground">{locationText}</dd>
				</div>
				<div className="flex items-center justify-between gap-4">
					<dt className="text-muted-foreground">รถ</dt>
					<dd id={`${idPrefix}-val-vehicle`} className="m-0 text-right font-medium text-foreground">{vehicleText}</dd>
				</div>
				<div className="flex items-center justify-between gap-4">
					<dt className="text-muted-foreground">ช่องจอด</dt>
					<dd className="m-0 font-medium text-foreground">{slotText}</dd>
				</div>
			</dl>
			<div className="flex items-center justify-between gap-4">
				<span className="text-xs text-muted-foreground">ยอดรวมโดยประมาณ</span>
				<strong className="text-sm font-semibold text-[var(--primary-text)]">{totalText}</strong>
			</div>
			<Link
				id={`${idPrefix}-summary-cta`}
				className="inline-flex h-[46px] w-full items-center justify-center rounded-full bg-primary px-6 text-xs font-medium text-primary-foreground no-underline transition hover:brightness-95"
				href={ctaHref}
			>
				{ctaText}
			</Link>
		</aside>
	);
}
