'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadLastOrder, type LastOrderState } from './carparkSession';

interface CheckoutIslandProps {
	supportNote?: string;
}

export default function CheckoutIsland({
	supportNote = 'หากพบปัญหาการชำระเงิน กรุณาติดต่อ Line OA',
}: CheckoutIslandProps) {
	const router = useRouter();
	const [order] = useState<LastOrderState | null>(() => loadLastOrder());
	const [method, setMethod] = useState<'promptpay' | 'card' | 'transfer'>('promptpay');

	const handleConfirmPayment = (e: React.FormEvent) => {
		e.preventDefault();
		const code = order?.orderCode || '';
		router.push(`/thank-you${code ? `?order_code=${encodeURIComponent(code)}` : ''}`);
	};

	return (
		<div id="okp-checkout-layout" className="okp-checkout__layout grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
			<form
				id="okp-checkout-card"
				className="okp-checkout__card flex flex-col gap-5 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8"
				onSubmit={handleConfirmPayment}
			>
				<h2 id="okp-checkout-form-title" className="okp-checkout__section-title m-0 text-sm font-medium text-foreground">
					ข้อมูลผู้ชำระเงิน {order?.orderCode ? `(#${order.orderCode})` : ''}
				</h2>

				<div id="okp-checkout-fields" className="okp-checkout__fields grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div id="okp-checkout-field-name" className="okp-checkout__field flex flex-col gap-1.5">
						<label className="okp-checkout__label text-xs font-medium text-foreground" htmlFor="okp-pay-name">
							ชื่อผู้ชำระเงิน
						</label>
						<input
							id="okp-pay-name"
							className="okp-checkout__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="text"
							defaultValue={order?.customerName || ''}
							placeholder="ชื่อ-นามสกุล"
							required
						/>
					</div>
					<div id="okp-checkout-field-email" className="okp-checkout__field flex flex-col gap-1.5">
						<label className="okp-checkout__label text-xs font-medium text-foreground" htmlFor="okp-pay-email">
							อีเมลรับใบเสร็จ / QR Code
						</label>
						<input
							id="okp-pay-email"
							className="okp-checkout__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="email"
							defaultValue={order?.customerEmail || ''}
							placeholder="name@example.com"
							required
						/>
					</div>
				</div>

				<div id="okp-checkout-methods" className="okp-checkout__methods flex flex-col gap-3 border-t border-border pt-5">
					<h3 className="m-0 text-xs font-semibold text-foreground">ช่องทางชำระเงิน</h3>
					<label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-xs text-foreground">
						<input
							id="okp-pay-method-promptpay"
							type="radio"
							name="payMethod"
							checked={method === 'promptpay'}
							onChange={() => setMethod('promptpay')}
						/>
						<span>PromptPay QR Code</span>
					</label>
					<label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-xs text-foreground">
						<input
							id="okp-pay-method-card"
							type="radio"
							name="payMethod"
							checked={method === 'card'}
							onChange={() => setMethod('card')}
						/>
						<span>บัตรเครดิต / เดบิต (2C2P)</span>
					</label>
					<label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-xs text-foreground">
						<input
							id="okp-pay-method-transfer"
							type="radio"
							name="payMethod"
							checked={method === 'transfer'}
							onChange={() => setMethod('transfer')}
						/>
						<span>โอนเงินผ่านธนาคาร</span>
					</label>
				</div>

				<div id="okp-checkout-support" className="rounded-xl border border-border bg-background px-4 py-3 text-xs text-muted-foreground">
					{supportNote}
				</div>

				<button
					id="okp-checkout-submit"
					className="okp-checkout__submit inline-flex h-[46px] w-full cursor-pointer items-center justify-center rounded-full border-0 bg-primary px-7 text-xs font-medium text-primary-foreground transition hover:brightness-95"
					type="submit"
				>
					ยืนยันชำระเงิน →
				</button>
			</form>

			<aside id="okp-checkout-summary" className="okp-booking-summary flex flex-col gap-5 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8 lg:sticky lg:top-24">
				<div className="font-mono text-xs font-medium text-[var(--primary-text)]">ORDER SUMMARY</div>
				<h2 className="m-0 text-sm font-medium text-foreground">
					{order?.summaryTitle || 'สรุปรายการสั่งซื้อ'}
				</h2>
				<dl className="m-0 flex flex-col gap-3 border-y border-border py-4 text-xs">
					<div className="flex items-center justify-between gap-4">
						<dt className="text-muted-foreground">รหัสคำสั่งจอง</dt>
						<dd className="m-0 font-mono font-semibold text-foreground">{order?.orderCode || '-'}</dd>
					</div>
					<div className="flex items-center justify-between gap-4">
						<dt className="text-muted-foreground">รายละเอียด</dt>
						<dd className="m-0 text-right font-medium text-foreground">{order?.summarySub || '-'}</dd>
					</div>
				</dl>
				<div className="flex items-center justify-between gap-4">
					<span className="text-xs text-muted-foreground">ยอดชำระสุทธิ</span>
					<strong className="text-xl font-semibold text-[var(--primary-text)]">
						{(order?.totalPrice ?? 0).toLocaleString('th-TH')} บาท
					</strong>
				</div>
			</aside>
		</div>
	);
}
