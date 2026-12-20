'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import type { VehicleTypeNode } from '@/graphql/catalog';
import {
	formatVehicleGroupsSummary,
	loadCarparkSession,
	saveCarparkSession,
	syncCarSlotsFromGroups,
	type VehicleGroup,
} from './carparkSession';

interface CarparkStep1FormProps {
	vehicleTypes: VehicleTypeNode[];
	notice24h: string;
}

const MAX_TOTAL_CARS = 20;

export default function CarparkStep1Form({ vehicleTypes, notice24h }: CarparkStep1FormProps) {
	const router = useRouter();
	const defaultType = vehicleTypes[0];
	const [startDate, setStartDate] = useState('');
	const [startTime, setStartTime] = useState('09:00');
	const [endDate, setEndDate] = useState('');
	const [endTime, setEndTime] = useState('18:00');
	const [location, setLocation] = useState('SuvarnabhumiAirport');
	const [groups, setGroups] = useState<VehicleGroup[]>([
		{
			vehicleTypeId: String(defaultType?.databaseId || ''),
			vehicleTypeTitle: defaultType?.title || 'รถยนต์',
			count: 1,
		},
	]);

	useEffect(() => {
		const saved = loadCarparkSession();
		setStartDate(saved.startDate);
		setStartTime(saved.startTime);
		setEndDate(saved.endDate);
		setEndTime(saved.endTime);
		setLocation(saved.location);
		if (Array.isArray(saved.vehicleGroups) && saved.vehicleGroups.length > 0) {
			setGroups(
				saved.vehicleGroups.map((g) => {
					const matched =
						vehicleTypes.find((vt) => String(vt.databaseId) === g.vehicleTypeId) ||
						vehicleTypes[0];
					return {
						vehicleTypeId: g.vehicleTypeId || String(matched?.databaseId || ''),
						vehicleTypeTitle: matched?.title || g.vehicleTypeTitle || 'รถยนต์',
						count: Math.max(1, Math.min(MAX_TOTAL_CARS, Number(g.count) || 1)),
					};
				})
			);
		}
	}, [vehicleTypes]);

	const totalCount = useMemo(
		() => groups.reduce((sum, g) => sum + Math.max(1, Number(g.count) || 1), 0),
		[groups]
	);

	useEffect(() => {
		const locEl = document.getElementById('okp-carpark1-val-location');
		const vehEl = document.getElementById('okp-carpark1-val-vehicle');
		if (locEl) {
			locEl.textContent =
				location === 'DonMueangAirport'
					? 'สนามบินดอนเมือง (DMK)'
					: 'สนามบินสุวรรณภูมิ (BKK)';
		}
		if (vehEl) {
			const summary = formatVehicleGroupsSummary(groups, 'รถยนต์');
			vehEl.textContent = `${summary} (${totalCount} คัน)`;
		}
	}, [location, groups, totalCount]);

	const updateGroupType = (idx: number, nextId: string) => {
		const vt = vehicleTypes.find((v) => String(v.databaseId) === nextId);
		setGroups((prev) =>
			prev.map((g, i) =>
				i === idx
					? {
							...g,
							vehicleTypeId: nextId,
							vehicleTypeTitle: vt?.title || g.vehicleTypeTitle || 'รถยนต์',
						}
					: g
			)
		);
	};

	const updateGroupCount = (idx: number, rawVal: string) => {
		const parsed = Math.max(1, Math.min(MAX_TOTAL_CARS, Math.floor(Number(rawVal) || 1)));
		setGroups((prev) => {
			const otherSum = prev.reduce((s, g, i) => (i === idx ? s : s + g.count), 0);
			const allowed = Math.max(1, Math.min(parsed, MAX_TOTAL_CARS - otherSum));
			return prev.map((g, i) => (i === idx ? { ...g, count: allowed } : g));
		});
	};

	const addGroup = () => {
		if (totalCount >= MAX_TOTAL_CARS) return;
		const usedIds = new Set(groups.map((g) => g.vehicleTypeId));
		const nextType =
			vehicleTypes.find((vt) => !usedIds.has(String(vt.databaseId))) || vehicleTypes[0];
		setGroups((prev) => [
			...prev,
			{
				vehicleTypeId: String(nextType?.databaseId || ''),
				vehicleTypeTitle: nextType?.title || 'รถยนต์',
				count: 1,
			},
		]);
	};

	const removeGroup = (idx: number) => {
		setGroups((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)));
	};

	const persistAndGo = (e: React.FormEvent) => {
		e.preventDefault();
		const existing = loadCarparkSession();
		const safeGroups = groups.map((g) => {
			const vt = vehicleTypes.find((v) => String(v.databaseId) === g.vehicleTypeId);
			return {
				vehicleTypeId: g.vehicleTypeId,
				vehicleTypeTitle: vt?.title || g.vehicleTypeTitle || 'รถยนต์',
				count: Math.max(1, Math.min(MAX_TOTAL_CARS, Number(g.count) || 1)),
			};
		});
		const nextSlots = syncCarSlotsFromGroups(existing.carSlots, safeGroups);
		saveCarparkSession({
			...existing,
			startDate,
			startTime,
			endDate,
			endTime,
			location,
			vehicleTypeId: safeGroups[0]?.vehicleTypeId || '',
			vehicleTypeTitle: formatVehicleGroupsSummary(safeGroups, 'รถยนต์'),
			vehicleCount: nextSlots.length,
			vehicleGroups: safeGroups,
			carSlots: nextSlots,
		});
		router.push('/carpark/spaces');
	};

	return (
		<form
			id="okp-carpark1-card"
			className="okp-carpark__card rounded-[var(--radius-card)] border border-border bg-card p-6 sm:p-8"
			onSubmit={persistAndGo}
		>
			<h2
				id="okp-carpark1-form-title"
				className="okp-carpark__section-title mt-0 mb-5 text-sm font-medium text-foreground"
			>
				วันเวลาและรถ
			</h2>
			<div
				id="okp-carpark1-fields"
				className="okp-carpark__fields grid grid-cols-1 gap-4 sm:grid-cols-2"
			>
				<div className="flex flex-col gap-1.5">
					<label className="text-xs font-medium text-foreground" htmlFor="okp-input-date-in">
						วันและเวลาเข้า
					</label>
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
					<label className="text-xs font-medium text-foreground" htmlFor="okp-input-date-out">
						วันและเวลาออก
					</label>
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
				<div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
					<label className="text-xs font-medium text-foreground" htmlFor="okp-input-airport">
						สนามบิน
					</label>
					<div className="relative w-full min-w-0">
						<select
							id="okp-input-airport"
							className="box-border h-11 w-full min-w-0 appearance-none rounded-xl border border-input bg-background pr-10 pl-3.5 text-xs text-foreground"
							value={location}
							onChange={(e) => setLocation(e.target.value)}
						>
							<option value="SuvarnabhumiAirport">สนามบินสุวรรณภูมิ (BKK)</option>
							<option value="DonMueangAirport">สนามบินดอนเมือง (DMK)</option>
						</select>
						<ChevronDown
							size={16}
							aria-hidden="true"
							className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
						/>
					</div>
				</div>
			</div>

			<div id="okp-carpark1-vehicle-repeater" className="mt-5 flex flex-col gap-3 rounded-2xl border border-border bg-background/60 p-4">
				<div id="okp-carpark1-repeater-head" className="flex flex-wrap items-center justify-between gap-2">
					<span className="text-xs font-medium text-foreground">ประเภทรถและจำนวนรถ</span>
					<span
						id="okp-carpark1-total-badge"
						className="rounded-full bg-accent px-3 py-1 font-mono text-[11px] font-semibold text-[var(--primary-text)]"
					>
						รวมทั้งหมด {totalCount} คัน
					</span>
				</div>

				<div id="okp-carpark1-repeater-list" className="flex flex-col gap-3">
					{groups.map((group, idx) => (
						<div
							id={`okp-carpark1-vehicle-row-${idx}`}
							key={idx}
							className="grid grid-cols-1 items-end gap-3 rounded-xl border border-border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_150px_auto]"
						>
							<div className="flex min-w-0 flex-col gap-1.5">
								<label
									className="text-xs font-medium text-foreground"
									htmlFor={`okp-input-vehicle-type-${idx}`}
								>
									ประเภทรถ
								</label>
								<div className="relative w-full min-w-0">
									<select
										id={`okp-input-vehicle-type-${idx}`}
										className="box-border h-11 w-full min-w-0 appearance-none rounded-xl border border-input bg-background pr-10 pl-3.5 text-xs text-foreground"
										value={group.vehicleTypeId}
										onChange={(e) => updateGroupType(idx, e.target.value)}
									>
										{vehicleTypes.map((vt) => (
											<option key={vt.databaseId} value={vt.databaseId}>
												{vt.title}
											</option>
										))}
									</select>
									<ChevronDown
										size={16}
										aria-hidden="true"
										className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
									/>
								</div>
							</div>
							<div className="flex min-w-0 flex-col gap-1.5">
								<label
									className="text-xs font-medium text-foreground"
									htmlFor={`okp-input-qty-${idx}`}
								>
									จำนวนรถ (คัน)
								</label>
								<input
									id={`okp-input-qty-${idx}`}
									className="box-border h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3.5 text-xs text-foreground"
									type="number"
									min={1}
									max={MAX_TOTAL_CARS}
									value={group.count}
									onChange={(e) => updateGroupCount(idx, e.target.value)}
								/>
							</div>
							{groups.length > 1 && (
								<button
									id={`okp-carpark1-remove-row-${idx}`}
									className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-medium text-muted-foreground transition hover:border-destructive/50 hover:text-destructive sm:w-11 sm:px-0"
									type="button"
									aria-label={`ลบรายการรถแถวที่ ${idx + 1}`}
									onClick={() => removeGroup(idx)}
								>
									<Trash2 size={16} aria-hidden="true" />
									<span className="sm:hidden">ลบ</span>
								</button>
							)}
						</div>
					))}
				</div>

				<button
					id="okp-carpark1-add-vehicle-btn"
					className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-primary/50 bg-transparent px-4 text-xs font-medium text-[var(--primary-text)] transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:self-start"
					type="button"
					disabled={totalCount >= MAX_TOTAL_CARS}
					onClick={addGroup}
				>
					<Plus size={16} aria-hidden="true" />
					เพิ่มประเภทรถ
				</button>
			</div>

			<div
				id="okp-carpark1-notice"
				className="mt-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-normal text-amber-900"
			>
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
