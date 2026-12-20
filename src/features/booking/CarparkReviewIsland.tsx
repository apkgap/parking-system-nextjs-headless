'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { wpRest } from '../../lib/wp/api';
import { getWpConfig } from '../../lib/wp/config';
import {
	loadCarparkSession,
	saveLastOrder,
	type CarparkSessionState,
} from './carparkSession';

interface PriceResponse {
	success?: boolean;
	data?: {
		days?: number;
		price_per_car?: number;
		total_price?: number;
	};
	message?: string;
}

interface CouponResponse {
	success?: boolean;
	data?: {
		coupon_code?: string;
		discount_amount?: number;
	};
	message?: string;
}

interface BookingResponse {
	success?: boolean;
	data?: {
		post_id: number;
		order_code: string;
		qr_code_url?: string;
		total_price: number;
	};
	message?: string;
}

export default function CarparkReviewIsland() {
	const router = useRouter();
	const config = getWpConfig();
	const [session] = useState<CarparkSessionState>(() => loadCarparkSession());
	const [days, setDays] = useState<number>(1);
	const [baseTotal, setBaseTotal] = useState<number>(0);
	const [pricePerCar, setPricePerCar] = useState<number>(0);
	const [loadingPrice, setLoadingPrice] = useState(true);
	const [couponInput, setCouponInput] = useState('');
	const [couponCode, setCouponCode] = useState('');
	const [discount, setDiscount] = useState(0);
	const [couponMsg, setCouponMsg] = useState('');
	const [submitting, setSubmitting] = useState(false);
	const [errorMsg, setErrorMsg] = useState('');

	useEffect(() => {
		const saved = loadCarparkSession();
		const step2Done =
			saved.carSlots.length > 0 &&
			saved.carSlots.every((c) => Boolean(c.space?.parking_post_id) && Boolean(c.licensePlate?.trim()));
		if (!step2Done) {
			router.replace('/carpark/spaces');
			return;
		}
		if (!saved.customer?.fullname?.trim() || !saved.customer?.phone?.trim() || !saved.customer?.email?.trim()) {
			router.replace('/carpark/customer');
		}
	}, [router]);

	const vehicleQuantities = useMemo(() => {
		const map: Record<string, number> = {};
		session.carSlots.forEach((c) => {
			const key = c.assignedVehicleType || session.vehicleTypeId || 'default';
			map[key] = (map[key] || 0) + 1;
		});
		return map;
	}, [session]);

	useEffect(() => {
		setLoadingPrice(true);
		wpRest<PriceResponse>(`${config.customRestUrl}parking_price`, {
			method: 'POST',
			body: JSON.stringify({
				startDate: session.startDate,
				endDate: session.endDate,
				startTime: session.startTime,
				endTime: session.endTime,
				vehicleQuantities,
			}),
		})
			.then((res) => {
				setDays(Number(res?.data?.days || 1));
				setPricePerCar(Number(res?.data?.price_per_car || 0));
				setBaseTotal(Number(res?.data?.total_price || 0));
			})
			.catch(() => {
				setBaseTotal(0);
			})
			.finally(() => setLoadingPrice(false));
	}, [config.customRestUrl, session.startDate, session.endDate, session.startTime, session.endTime, vehicleQuantities]);

	const handleApplyCoupon = async () => {
		if (!couponInput.trim()) return;
		setCouponMsg('');
		try {
			const res = await wpRest<CouponResponse>(`${config.customRestUrl}validate_coupon`, {
				method: 'POST',
				body: JSON.stringify({
					coupon_code: couponInput.trim(),
					total_price: baseTotal,
					scope: 'parking',
				}),
			});
			const amt = Number(res?.data?.discount_amount || 0);
			setDiscount(amt);
			setCouponCode(couponInput.trim());
			setCouponMsg(`ใช้คูปองสำเร็จ ลด ${amt.toLocaleString('th-TH')} บาท`);
		} catch (err) {
			setDiscount(0);
			setCouponCode('');
			setCouponMsg(err instanceof Error ? err.message : 'คูปองไม่ถูกต้อง');
		}
	};

	const finalTotal = Math.max(0, baseTotal - discount);

	const handleConfirmBooking = async () => {
		setErrorMsg('');
		const validSlots = session.carSlots.filter((c) => c.space && c.space.parking_post_id);
		if (validSlots.length === 0) {
			setErrorMsg('กรุณาเลือกช่องจอดรถก่อนยืนยันการจอง');
			return;
		}
		if (!session.customer?.fullname || !session.customer?.phone) {
			setErrorMsg('กรุณากรอกข้อมูลผู้จองในขั้นตอนที่ 3 ให้ครบถ้วน');
			return;
		}
		setSubmitting(true);
		try {
			const res = await wpRest<BookingResponse>(`${config.customRestUrl}parking_booking`, {
				method: 'POST',
				body: JSON.stringify({
					startDate: session.startDate,
					endDate: session.endDate,
					startTime: session.startTime,
					endTime: session.endTime,
					location: session.location,
					discount,
					coupon_code: couponCode,
					profile: session.customer,
					selectedParkingSpaces: validSlots.map((c) => ({
						id: c.space?.id,
						parking_post_id: c.space?.parking_post_id,
						parking_id: c.space?.parking_id || c.space?.title,
						title: c.space?.title,
						assignedVehicleType: c.assignedVehicleType,
						licensePlate: c.licensePlate,
					})),
				}),
			});
			if (!res?.data?.order_code) {
				throw new Error(res?.message || 'ไม่สามารถสร้างรายการจองได้');
			}
			const locLabel =
				session.location === 'DonMueangAirport' ? 'สนามบินดอนเมือง' : 'สนามบินสุวรรณภูมิ';
			saveLastOrder({
				type: 'carpark',
				postId: res.data.post_id,
				orderCode: res.data.order_code,
				qrCodeUrl: res.data.qr_code_url,
				totalPrice: Number(res.data.total_price ?? finalTotal),
				summaryTitle: `จองที่จอดรถ ${locLabel}`,
				summarySub: `${session.startDate} ${session.startTime} – ${session.endDate} ${session.endTime}`,
				customerName: session.customer.fullname,
				customerEmail: session.customer.email,
			});
			router.push(`/checkout?order_code=${encodeURIComponent(res.data.order_code)}`);
		} catch (err) {
			setErrorMsg(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการสร้างรายการจอง');
			setSubmitting(false);
		}
	};

	const locationLabel =
		session.location === 'DonMueangAirport' ? 'สนามบินดอนเมือง (DMK)' : 'สนามบินสุวรรณภูมิ (BKK)';

	return (
		<div id="okp-carpark4-layout" className="okp-carpark__layout grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
			<div id="okp-carpark4-card" className="okp-carpark__card flex flex-col gap-5 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8">
				<h2 id="okp-carpark4-summary-title" className="okp-carpark__section-title m-0 text-sm font-medium text-foreground">
					รายละเอียดการจองทั้งหมด
				</h2>

				{errorMsg && (
					<div id="okp-carpark4-error" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700" role="alert">
						{errorMsg}
					</div>
				)}

				<dl id="okp-carpark4-details" className="okp-carpark__details m-0 flex flex-col gap-3 rounded-2xl border border-border bg-background p-5 text-xs">
					<div className="flex items-center justify-between gap-4 border-b border-border pb-3">
						<dt className="text-muted-foreground">สถานที่จอด</dt>
						<dd className="m-0 font-medium text-foreground">{locationLabel}</dd>
					</div>
					<div className="flex items-center justify-between gap-4 border-b border-border pb-3">
						<dt className="text-muted-foreground">วันเวลาเข้า - ออก ({days} วัน)</dt>
						<dd className="m-0 font-medium text-foreground">
							{session.startDate} {session.startTime} – {session.endDate} {session.endTime}
						</dd>
					</div>
					<div className="flex items-center justify-between gap-4 border-b border-border pb-3">
						<dt className="text-muted-foreground">ช่องจอดและทะเบียน</dt>
						<dd className="m-0 font-medium text-foreground">
							{session.carSlots
								.map((c, i) => {
									const vLabel = c.assignedVehicleTypeTitle || session.vehicleTypeTitle;
									return `คันที่ ${i + 1} (${vLabel}): ${(c.space?.title || '-').toUpperCase()} (${c.licensePlate || '-'})`;
								})
								.join(' · ')}
						</dd>
					</div>
					<div className="flex items-center justify-between gap-4">
						<dt className="text-muted-foreground">ผู้จอง</dt>
						<dd className="m-0 font-medium text-foreground">
							{session.customer?.fullname || '-'} ({session.customer?.phone || '-'})
						</dd>
					</div>
				</dl>

				<div id="okp-carpark4-coupon" className="okp-carpark__coupon flex flex-col gap-2">
					<label id="okp-carpark4-coupon-label" className="okp-carpark__label text-xs font-medium text-foreground" htmlFor="okp-coupon-input">
						โค้ดส่วนลด (ถ้ามี)
					</label>
					<div className="flex gap-2">
						<input
							id="okp-coupon-input"
							className="okp-carpark__input h-11 flex-1 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="text"
							placeholder="กรอกโค้ดส่วนลด"
							value={couponInput}
							onChange={(e) => setCouponInput(e.target.value)}
						/>
						<button
							id="okp-coupon-apply"
							className="okp-carpark__coupon-btn inline-flex h-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-secondary px-5 text-xs font-medium text-foreground hover:bg-accent"
							type="button"
							onClick={handleApplyCoupon}
						>
							ใช้โค้ด
						</button>
					</div>
					{couponMsg && <p className="m-0 text-xs text-[var(--primary-text)]">{couponMsg}</p>}
				</div>

				<div id="okp-carpark4-actions" className="okp-carpark__actions flex items-center justify-between gap-3 pt-2">
					<a
						id="okp-carpark4-back"
						className="okp-carpark__back-btn inline-flex h-[46px] items-center justify-center rounded-full border border-border bg-background px-6 text-xs font-medium text-foreground no-underline hover:bg-secondary"
						href="/carpark/customer"
					>
						← ย้อนกลับ
					</a>
					<button
						id="okp-carpark4-submit"
						className="okp-carpark__next-btn inline-flex h-[46px] cursor-pointer items-center justify-center rounded-full border-0 bg-primary px-7 text-xs font-medium text-primary-foreground transition hover:brightness-95 disabled:opacity-60"
						type="button"
						disabled={submitting || loadingPrice}
						onClick={handleConfirmBooking}
					>
						{submitting ? 'กำลังสร้างใบจอง...' : 'ดำเนินการชำระเงิน →'}
					</button>
				</div>
			</div>

			<aside id="okp-carpark4-summary" className="okp-booking-summary flex flex-col gap-5 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8 lg:sticky lg:top-24">
				<div className="font-mono text-xs font-medium text-[var(--primary-text)]">PRICE SUMMARY</div>
				<h2 className="m-0 text-sm font-medium text-foreground">ยอดชำระสุทธิ</h2>
				<dl className="m-0 flex flex-col gap-3 border-y border-border py-4 text-xs">
					<div className="flex items-center justify-between gap-4">
						<dt className="text-muted-foreground">ค่าจอดต่อคัน ({days} วัน)</dt>
						<dd className="m-0 font-medium text-foreground">{pricePerCar.toLocaleString('th-TH')} บาท</dd>
					</div>
					<div className="flex items-center justify-between gap-4">
						<dt className="text-muted-foreground">ส่วนลด</dt>
						<dd className="m-0 font-medium text-foreground">-{discount.toLocaleString('th-TH')} บาท</dd>
					</div>
				</dl>
				<div className="flex items-center justify-between gap-4">
					<span className="text-xs text-muted-foreground">ยอดสุทธิ</span>
					<strong className="text-xl font-semibold text-[var(--primary-text)]">
						{loadingPrice ? 'กำลังคำนวณ...' : `${finalTotal.toLocaleString('th-TH')} บาท`}
					</strong>
				</div>
			</aside>
		</div>
	);
}
