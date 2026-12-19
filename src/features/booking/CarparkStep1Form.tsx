'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { VehicleTypeNode } from '@/graphql/catalog';
import { loadCarparkSession, saveCarparkSession, syncCarSlotsCount } from './carparkSession';

interface CarparkStep1FormProps {
	vehicleTypes: VehicleTypeNode[];
	notice24h: string;
}

export default function CarparkStep1Form({ vehicleTypes, notice24h }: CarparkStep1FormProps) {
	const router = useRouter();
	const [startDate, setStartDate] = useState('');
	const [startTime, setStartTime] = useState('09:00');
	const [endDate, setEndDate] = useState('');
	const [endTime, setEndTime] = useState('18:00');
	const [location, setLocation] = useState('SuvarnabhumiAirport');
	const [vehicleTypeId, setVehicleTypeId] = useState(String(vehicleTypes[0]?.databaseId || ''));
	const [vehicleCount, setVehicleCount] = useState(1);

	useEffect(() => {
		const saved = loadCarparkSession();
		setStartDate(saved.startDate);
		setStartTime(saved.startTime);
		setEndDate(saved.endDate);
		setEndTime(saved.endTime);
		setLocation(saved.location);
		if (saved.vehicleTypeId) setVehicleTypeId(saved.vehicleTypeId);
		setVehicleCount(saved.vehicleCount);
	}, []);

	const persistAndGo = (e: React.FormEvent) => {
		e.preventDefault();
		const existing = loadCarparkSession();
		const vt = vehicleTypes.find((v) => String(v.databaseId) === vehicleTypeId);
		saveCarparkSession({
			...existing,
			startDate,
			startTime,
			endDate,
			endTime,
			location,
			vehicleTypeId,
			vehicleTypeTitle: vt?.title || 'รถยนต์',
			vehicleCount,
			carSlots: syncCarSlotsCount(existing.carSlots, vehicleCount, vehicleTypeId),
		});
		router.push('/carpark/spaces');
	};

	return (
		<form
			id="okp-carpark1-card"
			className="okp-carpark__card rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8"
			onSubmit={persistAndGo}
		>
			<h2 id="okp-carpark1-form-title" className="okp-carpark__section-title mt-0 mb-5 text-sm font-medium text-foreground">
				วันเวลาและรถ
			</h2>
			<div id="okp-carpark1-fields" className="okp-carpark__fields grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div className="flex flex-col gap-1.5">
					<label className="text-xs font-medium text-foreground" htmlFor="okp-input-date-in">วันและเวลาเข้า</label>
					<input
						id="okp-input-date-in"
						className="h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
						type="datetime-local"
						value={startDate ? `${startDate}T${startTime}` : ''}
						onChange={(e) => {
							const [d, t] = e.target.value.split('T');
							if (d) setStartDate(d);
							if (t) setStartTime(t.slice(0, 5));
						}}
						required
					/>
				</div>
				<div className="flex flex-col gap-1.5">
					<label className="text-xs font-medium text-foreground" htmlFor="okp-input-date-out">วันและเวลาออก</label>
					<input
						id="okp-input-date-out"
						className="h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
						type="datetime-local"
						value={endDate ? `${endDate}T${endTime}` : ''}
						onChange={(e) => {
							const [d, t] = e.target.value.split('T');
							if (d) setEndDate(d);
							if (t) setEndTime(t.slice(0, 5));
						}}
						required
					/>
				</div>
				<div className="flex flex-col gap-1.5">
					<label className="text-xs font-medium text-foreground" htmlFor="okp-input-airport">สนามบิน</label>
					<select
						id="okp-input-airport"
						className="h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
						value={location}
						onChange={(e) => setLocation(e.target.value)}
					>
						<option value="SuvarnabhumiAirport">สนามบินสุวรรณภูมิ (BKK)</option>
						<option value="DonMueangAirport">สนามบินดอนเมือง (DMK)</option>
					</select>
				</div>
				<div className="flex flex-col gap-1.5">
					<label className="text-xs font-medium text-foreground" htmlFor="okp-input-vehicle-type">ประเภทรถ</label>
					<select
						id="okp-input-vehicle-type"
						className="h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
						value={vehicleTypeId}
						onChange={(e) => setVehicleTypeId(e.target.value)}
					>
						{vehicleTypes.map((vt) => (
							<option key={vt.databaseId} value={vt.databaseId}>
								{vt.title}
							</option>
						))}
					</select>
				</div>
				<div className="flex flex-col gap-1.5 sm:col-span-2">
					<label className="text-xs font-medium text-foreground" htmlFor="okp-input-qty">จำนวนรถ (คัน)</label>
					<input
						id="okp-input-qty"
						className="h-11 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
						type="number"
						min={1}
						max={20}
						value={vehicleCount}
						onChange={(e) => setVehicleCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
					/>
				</div>
			</div>

			<div id="okp-carpark1-notice" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-normal text-amber-900">
				{notice24h}
			</div>

			<div id="okp-carpark1-actions" className="mt-6 flex justify-end">
				<button
					id="okp-carpark1-next-btn"
					className="inline-flex h-[46px] cursor-pointer items-center justify-center rounded-full border-0 bg-primary px-7 text-xs font-medium text-primary-foreground transition hover:brightness-95"
					type="submit"
				>
					เลือกช่องจอด →
				</button>
			</div>
		</form>
	);
}
