'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { wpRest } from '../../lib/wp/api';
import { getWpConfig } from '../../lib/wp/config';
import { saveLastOrder } from './carparkSession';

export interface RentalPackageItem {
	databaseId: number;
	title: string;
	price: number | null;
	origin: string | null;
	destination: string | null;
	carType: string | null;
}

interface CarrentBookingIslandProps {
	packages: RentalPackageItem[];
}

interface CarrentBookingResponse {
	success?: boolean;
	data?: {
		post_id: number;
		order_code: string;
		total_price: number;
	};
	message?: string;
}

export default function CarrentBookingIsland({ packages }: CarrentBookingIslandProps) {
	const router = useRouter();
	const config = getWpConfig();
	const [selectedPkg, setSelectedPkg] = useState<RentalPackageItem | null>(packages[0] || null);

	useEffect(() => {
		const params = new URLSearchParams(window.location.search);
		const pkgId = Number(params.get('package') || 0);
		setSelectedPkg(packages.find((p) => p.databaseId === pkgId) || packages[0] || null);
	}, [packages]);

	const [departDate, setDepartDate] = useState('');
	const [returnDate, setReturnDate] = useState('');
	const [fullname, setFullname] = useState('');
	const [phone, setPhone] = useState('');
	const [email, setEmail] = useState('');
	const [lineId, setLineId] = useState('');
	const [submitting, setSubmitting] = useState(false);
	const [errorMsg, setErrorMsg] = useState('');

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setErrorMsg('');
		if (!selectedPkg) {
			setErrorMsg('ไม่พบแพ็กเกจที่เลือก กรุณากลับไปเลือกแพ็กเกจใหม่');
			return;
		}
		if (!fullname.trim() || !phone.trim()) {
			setErrorMsg('กรุณากรอกชื่อผู้ติดต่อและเบอร์โทรศัพท์');
			return;
		}
		setSubmitting(true);
		try {
			const total = Number(selectedPkg.price || 0);
			const res = await wpRest<CarrentBookingResponse>(`${config.customRestUrl}carrent_booking`, {
				method: 'POST',
				body: JSON.stringify({
					packageId: selectedPkg.databaseId,
					fullname: fullname.trim(),
					phone: phone.trim(),
					email: email.trim(),
					lineId: lineId.trim(),
					departDate,
					returnDate,
					pickupLocation: selectedPkg.origin || '',
					dropoffLocation: selectedPkg.destination || '',
					totalPrice: total,
				}),
			});
			if (!res?.data?.order_code) {
				throw new Error(res?.message || 'ไม่สามารถสร้างรายการเช่ารถได้');
			}
			saveLastOrder({
				type: 'carrent',
				postId: res.data.post_id,
				orderCode: res.data.order_code,
				totalPrice: Number(res.data.total_price ?? total),
				summaryTitle: selectedPkg.title,
				summarySub: [selectedPkg.origin, selectedPkg.destination].filter(Boolean).join(' → ') || 'รถพร้อมคนขับ',
				customerName: fullname.trim(),
				customerEmail: email.trim(),
			});
			router.push(`/checkout?order_code=${encodeURIComponent(res.data.order_code)}`);
		} catch (err) {
			setErrorMsg(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการสร้างรายการจอง');
			setSubmitting(false);
		}
	};

	const pkgPrice = selectedPkg?.price !== null && selectedPkg?.price !== undefined ? selectedPkg.price : 0;

	return (
		<div id="okp-carrent-booking-layout" className="okp-carrent__layout grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
			<form
				id="okp-carrent-booking-card"
				className="okp-carrent__card flex flex-col gap-5 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8"
				onSubmit={handleSubmit}
			>
				<h2 id="okp-carrent-booking-form-title" className="okp-carrent__section-title m-0 text-sm font-medium text-foreground">
					ข้อมูลการเดินทางและผู้ติดต่อ
				</h2>

				{errorMsg && (
					<div id="okp-carrent-booking-error" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700" role="alert">
						{errorMsg}
					</div>
				)}

				<div id="okp-carrent-booking-fields" className="okp-carrent__fields grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div className="okp-carrent__field flex flex-col gap-1.5">
						<label className="okp-carrent__label text-xs font-medium text-foreground" htmlFor="okp-cr-date">วันเดินทาง</label>
						<input
							id="okp-cr-date"
							className="okp-carrent__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="datetime-local"
							value={departDate}
							onChange={(e) => setDepartDate(e.target.value)}
							required
						/>
					</div>
					<div className="okp-carrent__field flex flex-col gap-1.5">
						<label className="okp-carrent__label text-xs font-medium text-foreground" htmlFor="okp-cr-return">วันเดินทางกลับ (ถ้ามี)</label>
						<input
							id="okp-cr-return"
							className="okp-carrent__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="datetime-local"
							value={returnDate}
							onChange={(e) => setReturnDate(e.target.value)}
						/>
					</div>
					<div className="okp-carrent__field flex flex-col gap-1.5">
						<label className="okp-carrent__label text-xs font-medium text-foreground" htmlFor="okp-cr-name">ชื่อผู้ติดต่อ *</label>
						<input
							id="okp-cr-name"
							className="okp-carrent__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="text"
							placeholder="ระบุชื่อ-นามสกุล"
							value={fullname}
							onChange={(e) => setFullname(e.target.value)}
							required
						/>
					</div>
					<div className="okp-carrent__field flex flex-col gap-1.5">
						<label className="okp-carrent__label text-xs font-medium text-foreground" htmlFor="okp-cr-phone">เบอร์โทรศัพท์ *</label>
						<input
							id="okp-cr-phone"
							className="okp-carrent__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="tel"
							placeholder="08x-xxx-xxxx"
							value={phone}
							onChange={(e) => setPhone(e.target.value)}
							required
						/>
					</div>
					<div className="okp-carrent__field flex flex-col gap-1.5">
						<label className="okp-carrent__label text-xs font-medium text-foreground" htmlFor="okp-cr-email">อีเมล</label>
						<input
							id="okp-cr-email"
							className="okp-carrent__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="email"
							placeholder="name@example.com"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
						/>
					</div>
					<div className="okp-carrent__field flex flex-col gap-1.5">
						<label className="okp-carrent__label text-xs font-medium text-foreground" htmlFor="okp-cr-line">LINE ID</label>
						<input
							id="okp-cr-line"
							className="okp-carrent__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="text"
							placeholder="@lineid"
							value={lineId}
							onChange={(e) => setLineId(e.target.value)}
						/>
					</div>
				</div>

				<div id="okp-carrent-booking-actions" className="okp-carrent__actions flex items-center justify-between gap-3 pt-2">
					<a id="okp-carrent-booking-back" className="okp-carrent__back-btn inline-flex h-[46px] items-center justify-center rounded-full border border-border bg-background px-6 text-xs font-medium text-foreground no-underline hover:bg-secondary" href="/carrent/results">
						← กลับไปผลค้นหา
					</a>
					<button
						id="okp-carrent-booking-next"
						className="okp-carrent__next-btn inline-flex h-[46px] cursor-pointer items-center justify-center rounded-full border-0 bg-primary px-7 text-xs font-medium text-primary-foreground transition hover:brightness-95 disabled:opacity-60"
						type="submit"
						disabled={submitting}
					>
						{submitting ? 'กำลังสร้างใบจอง...' : 'ไปหน้าชำระเงิน →'}
					</button>
				</div>
			</form>

			<aside id="okp-carrent-booking-summary" className="okp-booking-summary flex flex-col gap-5 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8 lg:sticky lg:top-24">
				<div className="font-mono text-xs font-medium text-[var(--primary-text)]">RENTAL SUMMARY</div>
				<h2 className="m-0 text-sm font-medium text-foreground">{selectedPkg?.title || 'แพ็กเกจรถเช่า'}</h2>
				<dl className="m-0 flex flex-col gap-3 border-y border-border py-4 text-xs">
					<div className="flex items-center justify-between gap-4">
						<dt className="text-muted-foreground">เส้นทาง</dt>
						<dd className="m-0 font-medium text-foreground">
							{[selectedPkg?.origin, selectedPkg?.destination].filter(Boolean).join(' → ') || 'รับ-ส่งสนามบิน'}
						</dd>
					</div>
					<div className="flex items-center justify-between gap-4">
						<dt className="text-muted-foreground">ประเภทรถ</dt>
						<dd className="m-0 font-medium text-foreground">{selectedPkg?.carType || 'รถพร้อมคนขับ'}</dd>
					</div>
				</dl>
				<div className="flex items-center justify-between gap-4">
					<span className="text-xs text-muted-foreground">ราคาแพ็กเกจ</span>
					<strong className="text-xl font-semibold text-[var(--primary-text)]">
						{pkgPrice > 0 ? `${pkgPrice.toLocaleString('th-TH')} บาท` : 'สอบถามราคา'}
					</strong>
				</div>
			</aside>
		</div>
	);
}
