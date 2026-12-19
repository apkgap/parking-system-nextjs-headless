'use client';

import { useEffect, useState } from 'react';
import { CARPARK_SESSION_KEY, loadLastOrder, type LastOrderState } from './carparkSession';

interface ThankYouIslandProps {
	pageTitle: string;
	pageSubtitle: string;
	nextNote: string;
}

export default function ThankYouIsland({ pageTitle, pageSubtitle, nextNote }: ThankYouIslandProps) {
	const [order] = useState<LastOrderState | null>(() => loadLastOrder());

	useEffect(() => {
		try {
			window.sessionStorage.removeItem(CARPARK_SESSION_KEY);
		} catch {
			return;
		}
	}, []);

	return (
		<div id="okp-thank-card" className="okp-thank__card mx-auto flex max-w-[600px] flex-col items-center gap-4 rounded-[var(--radius-card)] border border-border bg-card p-8 text-center sm:p-10">
			<span id="okp-thank-icon" className="okp-thank__icon inline-flex size-14 items-center justify-center rounded-full bg-[#dcfce7] text-lg font-bold text-[#15803d]" aria-hidden="true">
				✓
			</span>
			<h1 id="okp-thank-title" className="okp-thank__title m-0 text-page-title font-medium text-foreground">
				{pageTitle}
			</h1>
			<p id="okp-thank-subtitle" className="okp-thank__subtitle m-0 text-xs font-normal text-muted-foreground">
				{pageSubtitle}
			</p>
			{order?.orderCode && (
				<div id="okp-thank-order-code" className="rounded-xl bg-accent px-4 py-2 font-mono text-sm font-semibold text-[var(--primary-text)]">
					Order #{order.orderCode} · {order.totalPrice.toLocaleString('th-TH')} บาท
				</div>
			)}
			<div id="okp-thank-qr" className="okp-thank__qr my-2 flex size-36 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-border bg-background font-mono text-xs font-semibold text-muted-foreground">
				{order?.qrCodeUrl ? (
					<img id="okp-thank-qr-img" className="size-full object-contain p-2" src={order.qrCodeUrl} alt={`QR Code ${order.orderCode}`} />
				) : (
					'QR CODE'
				)}
			</div>
			<div id="okp-thank-note" className="okp-thank__note w-full rounded-xl border border-border bg-background px-4 py-3 text-xs text-muted-foreground">
				{nextNote}
			</div>
			<div id="okp-thank-actions" className="okp-thank__actions mt-2 flex flex-wrap justify-center gap-3">
				<a id="okp-thank-profile-btn" className="okp-thank__cta inline-flex h-[46px] items-center justify-center rounded-full bg-primary px-6 text-xs font-medium text-primary-foreground no-underline transition hover:brightness-95" href="/profile">
					ดูรายการจองของฉัน
				</a>
				<a id="okp-thank-home-btn" className="okp-thank__home inline-flex h-[46px] items-center justify-center rounded-full border border-border bg-background px-6 text-xs font-medium text-foreground no-underline hover:bg-secondary" href="/">
					กลับหน้าแรก
				</a>
			</div>
		</div>
	);
}
