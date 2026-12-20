'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
	ArrowLeft,
	ArrowRight,
	Box,
	Calendar,
	Car,
	Check,
	ChevronDown,
	LayoutGrid,
	List,
	Minus,
	ParkingSquare,
	X,
} from 'lucide-react';
import ParkingLoading from '@/components/parking-3d/ParkingLoading';
import { wpRest } from '../../lib/wp/api';
import { getWpConfig } from '../../lib/wp/config';
import {
	buildParkingLayout,
	filterSpacesByLocation,
	getSpaceCode,
	isValidLicensePlate,
	validateCarSlotsForStep2,
	type CarSlot,
	type ParkingSpaceItem,
	type SelectedSpaceRef,
} from './parkingMapUtils';
import {
	getDefaultCarparkSession,
	loadCarparkSession,
	saveCarparkSession,
	type CarparkSessionState,
} from './carparkSession';
import './CarparkStep2.css';

const Parking3DView = dynamic(() => import('@/components/parking-3d/Parking3DView'), {
	ssr: false,
	loading: () => <ParkingLoading />,
});

interface CarparkStep2Props {
	pageTitle?: string;
	fullNotice?: string;
	nextHref?: string;
	backHref?: string;
}

interface AvailabilityResponse {
	success?: boolean;
	data?: Array<{ id: number | string }>;
	message?: string;
}

interface Step2SelectionDraft {
	carIndex: number;
	previousSpace: SelectedSpaceRef | null;
	candidateSpace: SelectedSpaceRef;
	arrived: boolean;
}

const MOBILE_BREAKPOINT = 1024;

function formatBookingDate(date: string): string {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
	return new Intl.DateTimeFormat('th-TH', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC',
	}).format(new Date(`${date}T00:00:00Z`));
}

export default function CarparkStep2Island({
	pageTitle = 'เลือกช่องจอดรถ',
	fullNotice = 'ช่องจอดเต็มทั้งหมดในช่วงเวลาที่เลือก',
	nextHref = '/carpark/customer',
	backHref = '/carpark',
}: CarparkStep2Props) {
	const router = useRouter();
	const config = getWpConfig();
	const [session, setSession] = useState<CarparkSessionState>(() => getDefaultCarparkSession());
	const [hydrated, setHydrated] = useState(false);
	const [spaces, setSpaces] = useState<ParkingSpaceItem[]>([]);
	const [occupiedIds, setOccupiedIds] = useState<number[]>([]);
	const [activeCarIndex, setActiveCarIndex] = useState(0);
	const [expandedCarIndex, setExpandedCarIndex] = useState<number | null>(0);
	const [sheetCarIndex, setSheetCarIndex] = useState<number | null>(null);
	const [movingCarIndex, setMovingCarIndex] = useState<number | null>(null);
	const [draft, setDraft] = useState<Step2SelectionDraft | null>(null);
	const [focusRequest, setFocusRequest] = useState<{ spaceId: number; seq: number } | null>(null);
	const [lastMoveRequest, setLastMoveRequest] = useState<{ spaceId: number; seq: number } | null>(null);
	const [rowOverviewRequest, setRowOverviewRequest] = useState<{ spaceId: number; seq: number } | null>(null);
	const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
	const [isMobile, setIsMobile] = useState(false);
	const [displayMode, setDisplayMode] = useState<'map' | 'list' | '3d'>('3d');
	const [checking, setChecking] = useState(true);
	const [hasChecked, setHasChecked] = useState(false);
	const [loadError, setLoadError] = useState<string | null>(null);

	const sheetRef = useRef<HTMLDialogElement | null>(null);
	const viewRef = useRef<HTMLDivElement | null>(null);
	const mapRef = useRef<HTMLDivElement | null>(null);
	const eventSeqRef = useRef(0);

	useEffect(() => {
		const handleResize = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
		handleResize();
		window.addEventListener('resize', handleResize);
		return () => window.removeEventListener('resize', handleResize);
	}, []);

	useEffect(() => {
		setSession(loadCarparkSession());
		setHydrated(true);
	}, []);

	useEffect(() => {
		if (!hydrated) return;
		saveCarparkSession(session);
	}, [session, hydrated]);

	const loadAvailability = useCallback(async () => {
		setChecking(true);
		setLoadError(null);
		try {
			const params = new URLSearchParams({
				startDateTime: `${session.startDate} ${session.startTime}`,
				endDateTime: `${session.endDate} ${session.endTime}`,
				locationChoose: session.location,
			});
			const [spacesRes, availRes] = await Promise.all([
				wpRest<ParkingSpaceItem[]>(`${config.customRestUrl}parking_space`),
				wpRest<AvailabilityResponse>(
					`${config.customRestUrl}parking_availability?${params.toString()}`
				),
			]);
			const freshSpaces = Array.isArray(spacesRes) ? spacesRes : [];
			const freshOccupied = Array.isArray(availRes?.data)
				? availRes.data.map((item) => Number(item.id)).filter((id) => id > 0)
				: [];

			setSpaces(freshSpaces);
			setOccupiedIds(freshOccupied);
			setHasChecked(true);

			const locSpaces = filterSpacesByLocation(freshSpaces, session.location);
			const locMap = new Map(locSpaces.map((s) => [Number(s.id), s]));
			setSession((prev) => ({
				...prev,
				carSlots: prev.carSlots.map((car) => {
					if (!car.space) return car;
					const postId = Number(car.space.parking_post_id);
					const fresh = locMap.get(postId);
					if (!fresh || freshOccupied.includes(postId)) {
						return { ...car, space: null };
					}
					return {
						...car,
						space: {
							id: fresh.id,
							parking_post_id: fresh.id,
							parking_id: fresh.parking_id || fresh.title || '',
							title: getSpaceCode(fresh),
						},
					};
				}),
			}));
		} catch (err) {
			setLoadError(
				err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลช่องจอดได้ กรุณาลองอีกครั้ง'
			);
			setHasChecked(false);
		} finally {
			setChecking(false);
		}
	}, [config.customRestUrl, session.startDate, session.startTime, session.endDate, session.endTime, session.location]);

	useEffect(() => {
		if (!hydrated) return;
		loadAvailability();
	}, [hydrated, loadAvailability]);

	const filteredSpaces = useMemo(
		() => filterSpacesByLocation(spaces, session.location),
		[spaces, session.location]
	);
	const layout = useMemo(() => buildParkingLayout(filteredSpaces), [filteredSpaces]);

	const rowPairs = useMemo(() => {
		const pairs: Array<{ rows: typeof layout.rows; id: string; label: string }> = [];
		for (let i = 0; i < layout.rows.length; i += 2) {
			const rows = layout.rows.slice(i, i + 2);
			if (rows.some((r) => r.hasSpaces)) {
				pairs.push({
					rows,
					id: `okp-parking-area-${rows[0].y}`,
					label: rows
						.filter((r) => r.hasSpaces)
						.map((r) => r.rowLabel || String(r.y))
						.join('–'),
				});
			}
		}
		return pairs;
	}, [layout.rows]);

	const occupiedSet = useMemo(() => new Set(occupiedIds.map(Number)), [occupiedIds]);

	const displayedCarSlots = useMemo(() => {
		if (!draft) return session.carSlots;
		return session.carSlots.map((c, idx) =>
			idx === draft.carIndex ? { ...c, space: draft.candidateSpace } : c
		);
	}, [session.carSlots, draft]);

	const assignedCarBySpaceId = useMemo(() => {
		const map = new Map<number, number>();
		displayedCarSlots.forEach((car) => {
			if (car.space?.parking_post_id) {
				map.set(Number(car.space.parking_post_id), car.carIndex);
			}
		});
		return map;
	}, [displayedCarSlots]);

	const stats = useMemo(() => {
		const total = filteredSpaces.length;
		const occupied = filteredSpaces.filter((s) => occupiedSet.has(Number(s.id))).length;
		const available = Math.max(0, total - occupied);
		return { total, available, occupied };
	}, [filteredSpaces, occupiedSet]);

	const totalVehicles = session.carSlots.length;
	const selectedCount = useMemo(
		() => session.carSlots.filter((c) => Boolean(c.space)).length,
		[session.carSlots]
	);
	const step2Validation = useMemo(
		() => validateCarSlotsForStep2(session.carSlots, totalVehicles, occupiedIds),
		[session.carSlots, totalVehicles, occupiedIds]
	);

	const selectedArea = rowPairs.find((a) => a.id === selectedAreaId) || null;
	const visibleAreas = selectedArea ? [selectedArea] : rowPairs;
	const areaSpaceIds = selectedArea
		? new Set(selectedArea.rows.flatMap((r) => r.cells.map((c) => c.space?.id)))
		: null;
	const listSpaces = layout.sortedSpaces.filter(
		(s) => (!areaSpaceIds || areaSpaceIds.has(s.id)) && !occupiedSet.has(Number(s.id))
	);

	const locationLabel =
		session.location === 'DonMueangAirport' ? 'สนามบินดอนเมือง' : 'สนามบินสุวรรณภูมิ';
	const progress = `เลือกแล้ว ${selectedCount} จาก ${totalVehicles} คัน`;
	const progressHint =
		selectedCount < totalVehicles
			? `เลือกช่องให้รถอีก ${totalVehicles - selectedCount} คัน`
			: step2Validation.reason === 'missing_plate' && step2Validation.carIndex !== undefined
				? `กรอกทะเบียนรถคันที่ ${step2Validation.carIndex + 1}`
				: '';

	const activateCar = (carIdx: number, shouldFocusCamera = true) => {
		setDraft(null);
		setActiveCarIndex(carIdx);
		setExpandedCarIndex(carIdx);
		if (shouldFocusCamera) {
			const postId = Number(session.carSlots[carIdx]?.space?.parking_post_id || 0);
			if (postId > 0) {
				eventSeqRef.current += 1;
				setFocusRequest({ spaceId: postId, seq: eventSeqRef.current });
			}
		}
	};

	const findNextUnassignedIndex = (slots: CarSlot[], fromIdx: number): number => {
		for (let offset = 1; offset <= slots.length; offset++) {
			const idx = (fromIdx + offset) % slots.length;
			if (!slots[idx].space) return idx;
		}
		return -1;
	};

	const confirmDraft = useCallback(() => {
		if (!draft) return;
		const confirmedIdx = draft.carIndex;
		const confirmedSpace = draft.candidateSpace;
		const wasMovingExisting = Boolean(draft.previousSpace);
		const nextSlotsSnapshot: CarSlot[] = session.carSlots.map((c, idx) =>
			idx === confirmedIdx ? { ...c, space: confirmedSpace } : c
		);
		setSession((prev) => ({ ...prev, carSlots: nextSlotsSnapshot }));
		setDraft(null);
		setMovingCarIndex(null);

		const nextUnassigned = findNextUnassignedIndex(nextSlotsSnapshot, confirmedIdx);
		if (nextUnassigned !== -1) {
			setActiveCarIndex(nextUnassigned);
			setExpandedCarIndex(nextUnassigned);
			eventSeqRef.current += 1;
			setRowOverviewRequest({ spaceId: Number(confirmedSpace.parking_post_id), seq: eventSeqRef.current });
		} else if (wasMovingExisting) {
			setActiveCarIndex(confirmedIdx);
			setExpandedCarIndex(confirmedIdx);
		} else {
			const firstMissingPlate = nextSlotsSnapshot.find((c) => !isValidLicensePlate(c.licensePlate));
			const focusCar = firstMissingPlate?.carIndex ?? confirmedIdx;
			setActiveCarIndex(focusCar);
			setExpandedCarIndex(focusCar);
			if (isMobile && firstMissingPlate) {
				setSheetCarIndex(focusCar);
			}
		}
	}, [draft, session.carSlots, isMobile]);

	const cancelDraft = useCallback(() => {
		if (!draft) return;
		const prevIdx = draft.carIndex;
		setDraft(null);
		setActiveCarIndex(prevIdx);
		setExpandedCarIndex(prevIdx);
		const prevPostId = Number(draft.previousSpace?.parking_post_id || 0);
		if (prevPostId > 0) {
			eventSeqRef.current += 1;
			setFocusRequest({ spaceId: prevPostId, seq: eventSeqRef.current });
		}
	}, [draft]);

	const handleArrival = useCallback((spaceId: number) => {
		setDraft((prev) =>
			prev && Number(prev.candidateSpace.parking_post_id) === spaceId
				? { ...prev, arrived: true }
				: prev
		);
	}, []);

	useEffect(() => {
		if (!draft) return;
		const onKeyDown = (e: KeyboardEvent) => {
			const tag = (e.target as HTMLElement | null)?.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
			if (e.key === 'Escape') {
				e.preventDefault();
				cancelDraft();
			} else if (e.key === 'Enter' && tag !== 'BUTTON') {
				e.preventDefault();
				confirmDraft();
			}
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [draft, cancelDraft, confirmDraft]);

	const handleSelectSpace = (space: ParkingSpaceItem) => {
		const postId = Number(space.id);
		if (occupiedSet.has(postId)) return;

		const existingCarIdx = assignedCarBySpaceId.get(postId);
		if (existingCarIdx !== undefined) {
			if (draft && draft.carIndex === existingCarIdx) return;
			// Clicking/tapping any own car switches to it on Desktop, or opens its action Bottom Sheet on Mobile
			setMovingCarIndex(null);
			activateCar(existingCarIdx, !isMobile);
			if (isMobile) {
				setSheetCarIndex(existingCarIdx);
			}
			return;
		}

		const targetCarIdx = draft?.carIndex ?? movingCarIndex ?? activeCarIndex;
		const code = getSpaceCode(space);
		const candidateSpace: SelectedSpaceRef = {
			id: space.id,
			parking_post_id: space.id,
			parking_id: space.parking_id || space.title || '',
			title: code,
		};
		const previousSpace =
			draft?.carIndex === targetCarIdx
				? draft.previousSpace
				: session.carSlots[targetCarIdx]?.space || null;

		setDraft({
			carIndex: targetCarIdx,
			previousSpace,
			candidateSpace,
			arrived: displayMode !== '3d',
		});
		setActiveCarIndex(targetCarIdx);
		setExpandedCarIndex(targetCarIdx);
		setMovingCarIndex(null);

		eventSeqRef.current += 1;
		setLastMoveRequest({ spaceId: postId, seq: eventSeqRef.current });
	};

	const updateLicensePlate = (carIdx: number, plate: string) => {
		setSession((prev) => ({
			...prev,
			carSlots: prev.carSlots.map((c, idx) =>
				idx === carIdx ? { ...c, licensePlate: plate } : c
			),
		}));
	};

	const removeSpace = (carIdx: number) => {
		setSession((prev) => ({
			...prev,
			carSlots: prev.carSlots.map((c, idx) =>
				idx === carIdx ? { ...c, space: null } : c
			),
		}));
		setDraft(null);
		setMovingCarIndex(null);
		setSheetCarIndex(null);
		setActiveCarIndex(carIdx);
		setExpandedCarIndex(carIdx);
	};

	const handleChangeSlotForCar = (carIdx: number) => {
		setDraft(null);
		setActiveCarIndex(carIdx);
		setExpandedCarIndex(carIdx);
		setMovingCarIndex(carIdx);
		setSheetCarIndex(null);
		viewRef.current?.focus({ preventScroll: true });
		viewRef.current?.scrollIntoView({ block: 'nearest' });
	};

	const handleNext = () => {
		if (draft || !step2Validation.valid) return;
		saveCarparkSession(session);
		router.push(nextHref);
	};

	const handleBack = () => {
		saveCarparkSession(session);
		router.push(backHref);
	};

	useEffect(() => {
		const dialog = sheetRef.current;
		if (!dialog) return;
		if (isMobile && sheetCarIndex !== null) {
			if (!dialog.open) dialog.showModal();
		} else if (dialog.open) {
			dialog.close();
		}
	}, [isMobile, sheetCarIndex]);

	const renderSlotButton = (space: ParkingSpaceItem) => {
		const postId = Number(space.id);
		const code = getSpaceCode(space).toUpperCase();
		const isOccupied = occupiedSet.has(postId);
		const assignedIdx = assignedCarBySpaceId.get(postId);
		const isSelectedForActive = assignedIdx === activeCarIndex;
		const isSelectedForOther = assignedIdx !== undefined && assignedIdx !== activeCarIndex;

		let stateClass = 'is-available';
		let ariaLabel = `ช่อง ${code} ว่าง กดเพื่อเลือกให้รถคันที่ ${activeCarIndex + 1}`;
		if (isOccupied) {
			stateClass = 'is-occupied';
			ariaLabel = `ช่อง ${code} ไม่ว่าง`;
		} else if (isSelectedForActive) {
			stateClass = 'is-selected-active';
			ariaLabel = `ช่อง ${code} เลือกไว้ให้รถคันที่ ${activeCarIndex + 1}`;
		} else if (isSelectedForOther) {
			stateClass = 'is-selected-other';
			ariaLabel = `ช่อง ${code} เลือกไว้ให้รถคันที่ ${assignedIdx + 1} กดเพื่อสลับมาแก้ไข`;
		}

		return (
			<button
				id={`okp-space-${postId}`}
				className={`okp-step2__slot ${stateClass}`}
				key={postId}
				type="button"
				disabled={isOccupied}
				aria-pressed={isSelectedForActive}
				aria-label={ariaLabel}
				title={ariaLabel}
				onClick={() => handleSelectSpace(space)}
			>
				<span className="okp-step2__slot-code">{code}</span>
				{isOccupied && <Minus size={14} aria-hidden="true" />}
				{!isOccupied && assignedIdx !== undefined && (
					<span className="okp-step2__slot-car-tag" aria-hidden="true">
						{assignedIdx + 1}
					</span>
				)}
			</button>
		);
	};

	const renderPlateInput = (car: CarSlot, prefix: string) => {
		const hasPlate = isValidLicensePlate(car.licensePlate);
		return (
			<div id={`${prefix}-plate-wrap-${car.carIndex}`} className="okp-step2__plate-wrap">
				<label
					id={`${prefix}-plate-label-${car.carIndex}`}
					className="okp-step2__plate-label"
					htmlFor={`${prefix}-plate-${car.carIndex}`}
				>
					ทะเบียนรถ *
				</label>
				<input
					id={`${prefix}-plate-${car.carIndex}`}
					className={`okp-step2__plate-input ${!hasPlate && car.space ? 'is-missing' : ''}`}
					type="text"
					placeholder="เช่น กข 1234"
					value={car.licensePlate}
					onChange={(e) => updateLicensePlate(car.carIndex, e.target.value)}
				/>
				{!hasPlate && car.space && (
					<p id={`${prefix}-plate-hint-${car.carIndex}`} className="okp-step2__plate-hint">
						กรุณากรอกทะเบียนรถก่อนดำเนินการต่อ
					</p>
				)}
			</div>
		);
	};

	const isFullLot = hasChecked && !checking && !loadError && stats.total > 0 && stats.available === 0;
	const activeSheetCar = sheetCarIndex !== null ? session.carSlots[sheetCarIndex] : null;
	const activeCar = session.carSlots[activeCarIndex];

	return (
		<div id="okp-step2-root" className="okp-step2">
			<header id="okp-step2-header" className="okp-step2__header">
				<div id="okp-step2-header-top" className="okp-step2__header-top">
					<button
						id="okp-step2-header-back"
						className="okp-step2__header-back"
						type="button"
						aria-label="ย้อนกลับ"
						onClick={handleBack}
					>
						<ArrowLeft size={22} aria-hidden="true" />
					</button>
					<h2 id="okp-step2-title" className="okp-step2__title">
						{pageTitle}
					</h2>
				</div>

				<div id="okp-step2-context-bar" className="okp-step2__context-bar">
					<div id="okp-step2-schedule" className="okp-step2__schedule">
						<Calendar className="okp-step2__calendar" size={22} aria-hidden="true" />
						<div id="okp-step2-schedule-info" className="okp-step2__schedule-info">
							<div id="okp-step2-dates" className="okp-step2__dates">
								<span id="okp-step2-date-in">
									วันที่จอด: {hydrated ? `${formatBookingDate(session.startDate)} ${session.startTime}` : 'กำลังโหลด...'}
								</span>
								<span id="okp-step2-date-out">
									วันที่รับรถ: {hydrated ? `${formatBookingDate(session.endDate)} ${session.endTime}` : 'กำลังโหลด...'}
								</span>
							</div>
							<div id="okp-step2-airport" className="okp-step2__airport">
								{locationLabel} · {session.vehicleTypeTitle}
							</div>
						</div>
					</div>
					<strong id="okp-step2-progress-text" className="okp-step2__progress" aria-live="polite">
						{progress}
					</strong>
				</div>

				<div id="okp-step2-mobile-progress" className="okp-step2__mobile-progress">
					<strong aria-live="polite">{progress}</strong>
					{activeCar && (
						<small>
							กำลังเลือกให้รถคันที่ {activeCarIndex + 1} · {session.vehicleTypeTitle}
						</small>
					)}
				</div>
			</header>

			<div id="okp-step2-layout" className="okp-step2__layout">
				<section id="okp-parking-map-card" className="okp-step2__main-card">
					<div id="okp-step2-toolbar" className="okp-step2__toolbar" tabIndex={-1} ref={viewRef}>
						<div id="okp-step2-lot-heading" className="okp-step2__lot-heading">
							<h2>ช่องจอดทั้งหมด</h2>
							{hasChecked && !checking && (
								<p>
									ว่าง {stats.available} จาก {stats.total} ช่อง
								</p>
							)}
						</div>
						<div
							id="okp-step2-view-switch"
							className="okp-step2__view-switch"
							role="group"
							aria-label="มุมมองช่องจอด"
						>
							<button
								id="okp-step2-view-3d"
								className="okp-step2__view-btn"
								type="button"
								aria-pressed={displayMode === '3d'}
								onClick={() => setDisplayMode('3d')}
							>
								<Box size={17} aria-hidden="true" />
								3D
							</button>
							<button
								id="okp-step2-view-map"
								className="okp-step2__view-btn"
								type="button"
								aria-pressed={displayMode === 'map'}
								onClick={() => setDisplayMode('map')}
							>
								<LayoutGrid size={17} aria-hidden="true" />
								ผัง
							</button>
							<button
								id="okp-step2-view-list"
								className="okp-step2__view-btn"
								type="button"
								aria-pressed={displayMode === 'list'}
								onClick={() => setDisplayMode('list')}
							>
								<List size={17} aria-hidden="true" />
								รายการ
							</button>
						</div>
					</div>

					{layout.hasCoords && (
						<div id="okp-step2-area-links" className="okp-step2__area-links" role="group" aria-label="แถวช่องจอด">
							<button
								id="okp-area-all"
								className="okp-step2__area-tab"
								type="button"
								aria-pressed={!selectedArea}
								onClick={() => {
									setSelectedAreaId(null);
									mapRef.current?.scrollTo({ top: 0, left: 0 });
								}}
							>
								ทุกแถว
							</button>
							{rowPairs.map(({ id, label }) => (
								<button
									id={`${id}-tab`}
									className="okp-step2__area-tab"
									key={id}
									type="button"
									aria-pressed={id === selectedArea?.id}
									onClick={() => {
										setSelectedAreaId(id);
										mapRef.current?.scrollTo({ top: 0, left: 0 });
									}}
								>
									แถว {label}
								</button>
							))}
						</div>
					)}

					{isFullLot && (
						<div id="okp-step2-full-lot" className="okp-step2__empty-state" role="status">
							<p className="text-base font-semibold text-foreground">{fullNotice}</p>
							<p className="mt-1 text-xs text-[#64748B]">
								{locationLabel} ({session.startDate} {session.startTime} – {session.endDate}{' '}
								{session.endTime})
							</p>
							<button
								id="okp-step2-full-back"
								className="okp-step2__next mt-4"
								type="button"
								onClick={handleBack}
							>
								<ArrowLeft size={16} aria-hidden="true" />
								กลับไปแก้วันเวลา
							</button>
						</div>
					)}

					{draft && (() => {
						const afterSlots = displayedCarSlots;
						const nextUnassignedIdx = findNextUnassignedIndex(afterSlots, draft.carIndex);
						const isMovingExisting = Boolean(draft.previousSpace);
						const confirmLabel =
							nextUnassignedIdx !== -1
								? `ยืนยันช่อง ${draft.candidateSpace.title.toUpperCase()} → คันที่ ${nextUnassignedIdx + 1}`
								: isMovingExisting
									? `ยืนยันย้ายไป ${draft.candidateSpace.title.toUpperCase()}`
									: `ยืนยันช่อง ${draft.candidateSpace.title.toUpperCase()} (ครบ ${totalVehicles}/${totalVehicles})`;
						return (
							<div
								id="okp-step2-confirm-bar"
								className="mb-3 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-primary/50 bg-card px-4 py-3 text-xs shadow-sm"
								role="status"
								aria-live="polite"
							>
								<div className="flex flex-wrap items-center gap-2">
									<strong className="font-semibold text-foreground">
										รถคันที่ {draft.carIndex + 1} · {draft.candidateSpace.title.toUpperCase()}
									</strong>
									<span
										id="okp-step2-confirm-status"
										className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
											draft.arrived
												? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
												: 'bg-accent text-[var(--primary-text)]'
										}`}
									>
										{draft.arrived ? '✓ จอดเข้าซองแล้ว' : 'กำลังถอยเข้าซอง…'}
									</span>
								</div>
								<div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
									<button
										id="okp-step2-confirm-cancel"
										className="h-9 flex-1 cursor-pointer rounded-lg border border-border bg-secondary px-3.5 text-xs font-medium text-foreground hover:bg-accent sm:flex-none"
										type="button"
										onClick={cancelDraft}
									>
										{isMovingExisting ? 'ยกเลิก' : 'เลือกช่องใหม่'}
									</button>
									<button
										id="okp-step2-confirm-ok"
										className="h-9 flex-1 cursor-pointer rounded-lg border-0 bg-primary px-4 text-xs font-semibold text-primary-foreground hover:brightness-95 sm:flex-none"
										type="button"
										onClick={confirmDraft}
									>
										{confirmLabel}
									</button>
								</div>
							</div>
						);
					})()}

					{!draft && movingCarIndex !== null && session.carSlots[movingCarIndex] && (
						<div
							id="okp-step2-move-banner"
							className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/40 bg-accent px-4 py-2.5 text-xs font-medium text-foreground"
							role="status"
							aria-live="polite"
						>
							<span>
								กำลังย้ายรถคันที่ {movingCarIndex + 1}
								{session.carSlots[movingCarIndex].space
									? ` (${session.carSlots[movingCarIndex].space?.title.toUpperCase()})`
									: ''}{' '}
								— แตะช่องว่างใหม่
							</span>
							<button
								id="okp-step2-cancel-move"
								className="cursor-pointer rounded-lg border border-border bg-card px-3 py-1 text-xs font-medium text-foreground hover:bg-secondary"
								type="button"
								onClick={() => setMovingCarIndex(null)}
							>
								ยกเลิก
							</button>
						</div>
					)}

					{checking ? (
						<div id="okp-step2-loading" className="okp-step2__empty-state" role="status" aria-live="polite">
							<p className="text-sm font-semibold text-foreground">กำลังตรวจสอบช่องว่าง...</p>
						</div>
					) : loadError ? (
						<div id="okp-step2-error" className="okp-step2__empty-state" role="alert">
							<p className="text-sm font-semibold text-red-700">ไม่สามารถโหลดข้อมูลช่องจอดได้</p>
							<p className="mt-1 text-xs text-red-600">{loadError}</p>
							<button
								id="okp-step2-retry-btn"
								className="okp-step2__next mt-4"
								type="button"
								onClick={loadAvailability}
							>
								ลองอีกครั้ง
							</button>
						</div>
					) : stats.total === 0 ? (
						<div id="okp-step2-no-spaces" className="okp-step2__empty-state">
							<p className="text-sm font-semibold text-foreground">ไม่พบช่องจอดในสถานที่นี้</p>
							<button
								id="okp-step2-empty-back"
								className="okp-step2__text-button mt-3"
								type="button"
								onClick={handleBack}
							>
								<ArrowLeft size={16} aria-hidden="true" />
								กลับไปเปลี่ยนสถานที่
							</button>
						</div>
					) : displayMode === '3d' ? (
						<Parking3DView
							layout={layout}
							occupiedSet={occupiedSet}
							assignedCarBySpaceId={assignedCarBySpaceId}
							activeCarIndex={activeCarIndex}
							selectedAreaRowYs={
								selectedArea ? new Set(selectedArea.rows.map((r) => r.y)) : null
							}
							focusRequest={focusRequest}
							lastMoveRequest={lastMoveRequest}
							rowOverviewRequest={rowOverviewRequest}
							onSelectSpace={handleSelectSpace}
							onArrival={handleArrival}
						/>
					) : displayMode === 'map' ? (
						<div id="okp-step2-map-view" className="okp-step2__map-frame">
							{layout.hasCoords && (
								<p id="okp-step2-map-hint" className="okp-step2__map-hint">
									เลื่อนผังซ้าย–ขวาเพื่อดูช่องเพิ่มเติม
								</p>
							)}
							<div
								id="okp-step2-map-scroll"
								className="okp-step2__map-scroll"
								ref={mapRef}
								role="region"
								tabIndex={0}
								aria-label="ผังช่องจอดทุกแถว"
							>
								{layout.hasCoords ? (
									<div
										id="okp-parking-grid-container"
										className="okp-step2__map-rows"
										style={{ '--okp-step2-columns': layout.cols } as React.CSSProperties}
									>
										{visibleAreas.map(({ rows, id, label }) => (
											<section key={id} id={id} className="okp-step2__parking-area" aria-labelledby={`${id}-h`}>
												<h3 id={`${id}-h`} className="okp-step2__area-heading" tabIndex={-1}>
													แถว {label}
												</h3>
												<div className="okp-step2__lot-ground">
													<div className="okp-step2__lot-road">
														{rows.map((row, index) => {
															const rowLabel = row.rowLabel || String(row.y);
															return (
																<div key={row.y}>
																	{index > 0 && <div className="okp-step2__drive-aisle" aria-hidden="true" />}
																	{row.hasSpaces ? (
																		<div
																			className="okp-step2__row-cells"
																			role="group"
																			aria-label={`แถว ${rowLabel}`}
																		>
																			<span className="okp-step2__row-label" aria-hidden="true">
																				{rowLabel}
																			</span>
																			{row.cells.map((cell) =>
																				cell.space ? (
																					renderSlotButton(cell.space)
																				) : (
																					<span key={cell.x} className="okp-step2__slot-gap" aria-hidden="true" />
																				)
																			)}
																		</div>
																	) : (
																		<div className="okp-step2__empty-row" aria-hidden="true" />
																	)}
																</div>
															);
														})}
														<div
															className="okp-step2__drive-aisle okp-step2__drive-aisle--outer"
															aria-hidden="true"
														/>
													</div>
												</div>
											</section>
										))}
									</div>
								) : (
									<div id="okp-step2-code-grid" className="okp-step2__code-grid">
										{layout.sortedSpaces.map(renderSlotButton)}
									</div>
								)}
							</div>

							{!selectedArea && layout.hasCoords && layout.unpositioned.length > 0 && (
								<div id="okp-step2-unpositioned" className="okp-step2__unpositioned">
									<h3 className="mb-2 text-sm font-semibold text-foreground">ช่องจอดที่ยังไม่ได้จัดตำแหน่ง</h3>
									<div className="okp-step2__code-grid">{layout.unpositioned.map(renderSlotButton)}</div>
								</div>
							)}

							<div id="okp-step2-legend" className="okp-step2__legend">
								<strong>สถานะช่องจอด:</strong>
								<span>
									<i className="okp-step2__legend-swatch is-available" />
									ว่าง (เลือกได้)
								</span>
								<span>
									<i className="okp-step2__legend-swatch is-occupied" />
									ไม่ว่าง
								</span>
								<span>
									<span className="okp-step2__legend-swatch is-selected-active">
										<Check size={14} aria-hidden="true" />
									</span>
									เลือกแล้ว
								</span>
								{totalVehicles > 1 && (
									<span>
										<i className="okp-step2__legend-swatch is-selected-other" />
										รถคันอื่น
									</span>
								)}
							</div>
						</div>
					) : (
						<div id="okp-step2-list-view" className="okp-step2__list-view">
							<h2 id="okp-step2-list-title" className="okp-step2__list-title">
								{selectedArea ? `ช่องว่างแถว ${selectedArea.label}` : 'ช่องว่างทุกแถว'}
							</h2>
							{listSpaces.length === 0 ? (
								<p className="okp-step2__empty-state">ไม่มีช่องว่างสำหรับรถคันนี้</p>
							) : (
								<div id="okp-step2-list-items" className="okp-step2__list-items">
									{listSpaces.map((space) => {
										const postId = Number(space.id);
										const assignedCar = assignedCarBySpaceId.get(postId);
										const selected = assignedCar !== undefined;
										const selectedForOther = selected && assignedCar !== activeCarIndex;
										return (
											<button
												id={`okp-list-space-${postId}`}
												className={`okp-step2__list-row ${
													selected
														? selectedForOther
															? 'is-selected-other'
															: 'is-selected-active'
														: 'is-available'
												}`}
												key={postId}
												type="button"
												aria-pressed={selected && !selectedForOther}
												onClick={() => handleSelectSpace(space)}
											>
												<span className="okp-step2__list-icon">
													<ParkingSquare size={20} aria-hidden="true" />
												</span>
												<strong className="okp-step2__list-code">
													{getSpaceCode(space).toUpperCase()}
												</strong>
												<span className="okp-step2__list-status">
													{selected ? 'เลือกแล้ว' : 'ว่าง (เลือกได้)'}
												</span>
												<span className="okp-step2__list-indicator" aria-hidden="true">
													{selected && <Check size={16} />}
												</span>
											</button>
										);
									})}
								</div>
							)}
						</div>
					)}
				</section>

				<aside id="okp-step2-vehicles-panel" className="okp-step2__vehicles-panel">
					<details
						id="okp-step2-vehicles-card"
						className="okp-step2__vehicles-card"
						key={isMobile ? 'mobile' : 'desktop'}
						open={!isMobile}
					>
						<summary
							id="okp-step2-vehicles-heading"
							className="okp-step2__vehicles-heading"
							tabIndex={isMobile ? undefined : -1}
							onClick={(e) => {
								if (!isMobile) e.preventDefault();
							}}
						>
							รถของคุณ
						</summary>

						<div id="okp-step2-car-list" className="okp-step2__car-list">
							{displayedCarSlots.map((car) => {
								const isActive = car.carIndex === activeCarIndex;
								const isDrafting = draft?.carIndex === car.carIndex;
								const carNum = car.carIndex + 1;
								const isExpanded = expandedCarIndex === car.carIndex;
								const panelId = `okp-step2-car-details-${car.carIndex}`;
								return (
									<div
										id={`okp-step2-car-card-${car.carIndex}`}
										className={`okp-step2__car-card ${isActive ? 'is-active' : ''}`}
										key={car.carIndex}
									>
										<h3 className="okp-step2__car-heading">
											<button
												id={`okp-step2-car-toggle-${car.carIndex}`}
												className="okp-step2__car-toggle"
												type="button"
												aria-expanded={isExpanded}
												aria-controls={panelId}
												onClick={() => {
													if (isExpanded) {
														setExpandedCarIndex(null);
													} else {
														activateCar(car.carIndex, true);
													}
												}}
											>
												<span>
													<Car size={17} aria-hidden="true" />
													รถคันที่ {carNum}
													{isDrafting && (
														<em className="ml-1 rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold not-italic text-[var(--primary-text)]">
															รอยืนยัน
														</em>
													)}
												</span>
												{car.space && <strong>{car.space.title.toUpperCase()}</strong>}
												<ChevronDown className="okp-step2__car-chevron" size={20} aria-hidden="true" />
											</button>
										</h3>
										<div id={panelId} className="okp-step2__car-details" hidden={!isExpanded}>
											<p id={`okp-step2-car-type-${car.carIndex}`} className="okp-step2__car-type">
												ประเภท: {car.assignedVehicleTypeTitle || session.vehicleTypeTitle}
											</p>
											{car.space ? (
												<>
													{isMobile ? (
														<button
															id={`okp-step2-mobile-plate-btn-${car.carIndex}`}
															className="okp-step2__text-button"
															type="button"
															onClick={() => setSheetCarIndex(car.carIndex)}
														>
															{car.licensePlate.trim()
																? `แก้ทะเบียน ${car.licensePlate}`
																: 'กรอกทะเบียนรถ'}
														</button>
													) : (
														renderPlateInput(car, 'desktop')
													)}
													<div className="okp-step2__car-actions">
														<button
															id={`okp-step2-change-slot-${car.carIndex}`}
															className="okp-step2__text-button"
															type="button"
															onClick={() => handleChangeSlotForCar(car.carIndex)}
														>
															เปลี่ยนช่อง
														</button>
														<button
															id={`okp-step2-remove-slot-${car.carIndex}`}
															className="okp-step2__text-button"
															type="button"
															onClick={() => removeSpace(car.carIndex)}
														>
															ยกเลิกช่อง
														</button>
													</div>
												</>
											) : (
												<button
													id={`okp-step2-unassigned-${car.carIndex}`}
													className="okp-step2__unassigned"
													type="button"
													aria-pressed={isActive}
													onClick={() => handleChangeSlotForCar(car.carIndex)}
												>
													ยังไม่เลือกช่องจอด
													<small>{isActive ? 'เลือกช่องก่อนกรอกทะเบียน' : 'เลือกช่องจอด'}</small>
												</button>
											)}
										</div>
									</div>
								);
							})}
						</div>

						<div id="okp-step2-desktop-actions" className="okp-step2__desktop-actions">
							<button
								id="okp-step2-back-btn"
								className="okp-step2__text-button"
								type="button"
								onClick={handleBack}
							>
								<ArrowLeft size={16} aria-hidden="true" /> ย้อนกลับ
							</button>
							<button
								id="okp-step2-next-btn"
								className="okp-step2__next"
								type="button"
								disabled={checking || Boolean(loadError) || Boolean(draft) || !step2Validation.valid}
								onClick={handleNext}
							>
								{checking ? 'กำลังตรวจสอบ…' : 'ถัดไป'}
								{!checking && <ArrowRight size={20} aria-hidden="true" />}
							</button>
						</div>
					</details>
				</aside>
			</div>

			{isMobile && activeSheetCar && (
				<dialog
					id="okp-step2-mobile-sheet"
					className="okp-step2__sheet"
					ref={sheetRef}
					aria-labelledby="okp-step2-sheet-title"
					onClose={() => setSheetCarIndex(null)}
				>
					<div className="flex items-center justify-between gap-3">
						<div>
							<h2 id="okp-step2-sheet-title">
								รถคันที่ {activeSheetCar.carIndex + 1} · {activeSheetCar.space?.title.toUpperCase()}
							</h2>
							<p className="mt-0.5 text-xs text-muted-foreground">
								ประเภท: {activeSheetCar.assignedVehicleTypeTitle || session.vehicleTypeTitle}
							</p>
						</div>
						<button
							id="okp-step2-sheet-close"
							className="okp-step2__sheet-close"
							type="button"
							aria-label="ปิดหน้าต่าง"
							onClick={() => setSheetCarIndex(null)}
						>
							<X size={20} aria-hidden="true" />
						</button>
					</div>
					{renderPlateInput(activeSheetCar, 'mobile-sheet')}
					<div id="okp-step2-sheet-actions" className="mt-3 flex flex-wrap items-center gap-2">
						<button
							id="okp-step2-sheet-change-slot"
							className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center rounded-xl border border-border bg-secondary px-4 text-xs font-medium text-foreground"
							type="button"
							onClick={() => handleChangeSlotForCar(activeSheetCar.carIndex)}
						>
							เปลี่ยนช่อง
						</button>
						<button
							id="okp-step2-sheet-remove-slot"
							className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center rounded-xl border border-destructive/40 bg-background px-4 text-xs font-medium text-destructive"
							type="button"
							onClick={() => removeSpace(activeSheetCar.carIndex)}
						>
							ยกเลิกช่อง
						</button>
					</div>
					<button
						id="okp-step2-sheet-save"
						className="okp-step2__next mt-3 w-full"
						type="button"
						disabled={!isValidLicensePlate(activeSheetCar.licensePlate)}
						onClick={() => {
							const nextMissing = session.carSlots.find(
								(c) => c.space && !isValidLicensePlate(c.licensePlate)
							);
							setSheetCarIndex(nextMissing?.carIndex ?? null);
						}}
					>
						บันทึกทะเบียน
					</button>
				</dialog>
			)}

			<div id="okp-step2-mobile-bar" className="okp-step2__mobile-bar">
				<div>
					<strong>{progress}</strong>
					{progressHint && <small>{progressHint}</small>}
				</div>
				<button
					id="okp-step2-mobile-next"
					className="okp-step2__next"
					type="button"
					disabled={checking || Boolean(loadError) || Boolean(draft) || !step2Validation.valid}
					onClick={handleNext}
				>
					{checking ? 'กำลังตรวจ…' : 'ถัดไป'}
					{!checking && <ArrowRight size={18} aria-hidden="true" />}
				</button>
			</div>
		</div>
	);
}
