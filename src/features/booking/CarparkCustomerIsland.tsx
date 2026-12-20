'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { wpRest } from '../../lib/wp/api';
import { getWpConfig } from '../../lib/wp/config';
import {
	loadCarparkSession,
	saveCarparkSession,
	type CarparkCustomerProfile,
	type CarparkSessionState,
} from './carparkSession';

interface AuthMeResponse {
	data?: {
		loggedIn?: boolean;
		displayName?: string;
		email?: string;
		phone?: string;
	};
}

export default function CarparkCustomerIsland() {
	const router = useRouter();
	const config = getWpConfig();
	const [session, setSession] = useState<CarparkSessionState>(() => loadCarparkSession());
	const [profile, setProfile] = useState<CarparkCustomerProfile>(() => ({
		fullname: session.customer?.fullname || '',
		email: session.customer?.email || '',
		phone: session.customer?.phone || '',
		lineid: session.customer?.lineid || '',
		servicePickup: Boolean(session.customer?.servicePickup),
		serviceValet: Boolean(session.customer?.serviceValet),
	}));
	const [errorMsg, setErrorMsg] = useState('');

	useEffect(() => {
		const saved = loadCarparkSession();
		const step2Done =
			saved.carSlots.length > 0 &&
			saved.carSlots.every((c) => Boolean(c.space?.parking_post_id) && Boolean(c.licensePlate?.trim()));
		if (!step2Done) {
			router.replace('/carpark/spaces');
		}
	}, [router]);

	useEffect(() => {
		wpRest<AuthMeResponse>(`${config.customRestUrl}auth/me`)
			.then((res) => {
				const u = res?.data;
				if (!u?.loggedIn) return;
				setProfile((prev) => ({
					...prev,
					fullname: prev.fullname || u.displayName || '',
					email: prev.email || u.email || '',
					phone: prev.phone || u.phone || '',
				}));
			})
			.catch(() => {});
	}, [config.customRestUrl]);

	useEffect(() => {
		const next: CarparkSessionState = { ...session, customer: profile };
		setSession(next);
		saveCarparkSession(next);
	}, [profile]);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (!profile.fullname.trim() || !profile.phone.trim() || !profile.email.trim()) {
			setErrorMsg('กรุณากรอกชื่อ-นามสกุล เบอร์โทรศัพท์ และอีเมลให้ครบถ้วน');
			return;
		}
		saveCarparkSession({ ...session, customer: profile });
		router.push('/carpark/review');
	};

	const slotText =
		session.carSlots
			.map((c) => c.space?.title?.toUpperCase())
			.filter(Boolean)
			.join(', ') || 'ยังไม่ระบุช่อง';

	const locationLabel =
		session.location === 'DonMueangAirport' ? 'สนามบินดอนเมือง (DMK)' : 'สนามบินสุวรรณภูมิ (BKK)';

	return (
		<div id="okp-carpark3-layout" className="okp-carpark__layout grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
			<form
				id="okp-carpark3-card"
				className="okp-carpark__card flex flex-col gap-5 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8"
				onSubmit={handleSubmit}
			>
				<h2 id="okp-carpark3-form-title" className="okp-carpark__section-title m-0 text-sm font-medium text-foreground">
					ข้อมูลติดต่อและบริการเสริม
				</h2>

				{errorMsg && (
					<div id="okp-carpark3-error" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700" role="alert">
						{errorMsg}
					</div>
				)}

				<div id="okp-carpark3-fields" className="okp-carpark__fields grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div id="okp-carpark3-field-name" className="okp-carpark__field flex flex-col gap-1.5 sm:col-span-2">
						<label id="okp-carpark3-label-name" className="okp-carpark__label text-xs font-medium text-foreground" htmlFor="okp-cust-name">
							ชื่อ-นามสกุล *
						</label>
						<input
							id="okp-cust-name"
							className="okp-carpark__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="text"
							placeholder="กรอกชื่อ-นามสกุล"
							value={profile.fullname}
							onChange={(e) => setProfile((p) => ({ ...p, fullname: e.target.value }))}
							required
						/>
					</div>

					<div id="okp-carpark3-field-phone" className="okp-carpark__field flex flex-col gap-1.5">
						<label id="okp-carpark3-label-phone" className="okp-carpark__label text-xs font-medium text-foreground" htmlFor="okp-cust-phone">
							เบอร์โทรศัพท์ *
						</label>
						<input
							id="okp-cust-phone"
							className="okp-carpark__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="tel"
							placeholder="08x-xxx-xxxx"
							value={profile.phone}
							onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
							required
						/>
					</div>

					<div id="okp-carpark3-field-email" className="okp-carpark__field flex flex-col gap-1.5">
						<label id="okp-carpark3-label-email" className="okp-carpark__label text-xs font-medium text-foreground" htmlFor="okp-cust-email">
							อีเมล *
						</label>
						<input
							id="okp-cust-email"
							className="okp-carpark__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="email"
							placeholder="name@example.com"
							value={profile.email}
							onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
							required
						/>
					</div>

					<div id="okp-carpark3-field-line" className="okp-carpark__field flex flex-col gap-1.5 sm:col-span-2">
						<label id="okp-carpark3-label-line" className="okp-carpark__label text-xs font-medium text-foreground" htmlFor="okp-cust-line">
							LINE ID
						</label>
						<input
							id="okp-cust-line"
							className="okp-carpark__input h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
							type="text"
							placeholder="@lineid"
							value={profile.lineid}
							onChange={(e) => setProfile((p) => ({ ...p, lineid: e.target.value }))}
						/>
					</div>
				</div>

				<div id="okp-carpark3-addons" className="okp-carpark__addons flex flex-col gap-3 border-t border-border pt-5">
					<h3 id="okp-carpark3-addons-title" className="m-0 text-xs font-semibold text-foreground">
						บริการเสริม (Add-ons)
					</h3>
					<label id="okp-addon-shuttle-label" className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-xs text-foreground">
						<input
							id="okp-addon-shuttle"
							type="checkbox"
							checked={profile.servicePickup}
							onChange={(e) => setProfile((p) => ({ ...p, servicePickup: e.target.checked }))}
						/>
						<span>บริการรถรับส่งสนามบิน (Shuttle)</span>
					</label>
					<label id="okp-addon-valet-label" className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-xs text-foreground">
						<input
							id="okp-addon-valet"
							type="checkbox"
							checked={profile.serviceValet}
							onChange={(e) => setProfile((p) => ({ ...p, serviceValet: e.target.checked }))}
						/>
						<span>บริการรับ-ส่งรถหน้าอาคารผู้โดยสาร (Valet)</span>
					</label>
				</div>

				<div id="okp-carpark3-actions" className="okp-carpark__actions flex items-center justify-between gap-3 pt-2">
					<a
						id="okp-carpark3-back"
						className="okp-carpark__back-btn inline-flex h-[46px] items-center justify-center rounded-full border border-border bg-background px-6 text-xs font-medium text-foreground no-underline hover:bg-secondary"
						href="/carpark/spaces"
					>
						← ย้อนกลับ
					</a>
					<button
						id="okp-carpark3-next"
						className="okp-carpark__next-btn inline-flex h-[46px] cursor-pointer items-center justify-center rounded-full border-0 bg-primary px-7 text-xs font-medium text-primary-foreground transition hover:brightness-95"
						type="submit"
					>
						ตรวจสอบรายการ →
					</button>
				</div>
			</form>

			<aside id="okp-carpark3-summary" className="okp-booking-summary flex flex-col gap-5 rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8 lg:sticky lg:top-24">
				<div className="okp-booking-summary__eyebrow font-mono text-xs font-medium text-[var(--primary-text)]">
					BOOKING SUMMARY
				</div>
				<h2 className="m-0 text-sm font-medium text-foreground">สรุปรายการจอง</h2>
				<dl className="m-0 flex flex-col gap-3 border-y border-border py-4 text-xs">
					<div className="flex items-center justify-between gap-4">
						<dt className="text-muted-foreground">สถานที่</dt>
						<dd className="m-0 font-medium text-foreground">{locationLabel}</dd>
					</div>
					<div className="flex items-center justify-between gap-4">
						<dt className="text-muted-foreground">เข้า - ออก</dt>
						<dd className="m-0 font-medium text-foreground">
							{session.startDate} {session.startTime} – {session.endDate} {session.endTime}
						</dd>
					</div>
					<div className="flex items-center justify-between gap-4">
						<dt className="text-muted-foreground">ช่องจอด</dt>
						<dd className="m-0 font-medium text-foreground">{slotText}</dd>
					</div>
				</dl>
			</aside>
		</div>
	);
}
