import type { CarSlot } from './parkingMapUtils';

export const CARPARK_SESSION_KEY = 'okp_carpark_booking_v1';
export const LAST_ORDER_KEY = 'okp_last_order_v1';
export const CARRENT_SESSION_KEY = 'okp_carrent_booking_v1';

export interface CarparkCustomerProfile {
	fullname: string;
	email: string;
	phone: string;
	lineid: string;
	servicePickup: boolean;
	serviceValet: boolean;
}

export interface VehicleGroup {
	vehicleTypeId: string;
	vehicleTypeTitle: string;
	count: number;
}

export interface CarparkSessionState {
	startDate: string;
	startTime: string;
	endDate: string;
	endTime: string;
	location: string;
	vehicleTypeId: string;
	vehicleTypeTitle: string;
	vehicleCount: number;
	vehicleGroups?: VehicleGroup[];
	carSlots: CarSlot[];
	customer?: CarparkCustomerProfile;
}

export interface LastOrderState {
	type: 'carpark' | 'carrent';
	postId: number;
	orderCode: string;
	qrCodeUrl?: string;
	totalPrice: number;
	summaryTitle: string;
	summarySub: string;
	customerName: string;
	customerEmail: string;
}

function pad2(n: number): string {
	return String(n).padStart(2, '0');
}

function formatIsoDate(d: Date): string {
	return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getDefaultCarparkSession(): CarparkSessionState {
	const start = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
	const end = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000);
	return {
		startDate: formatIsoDate(start),
		startTime: '09:00',
		endDate: formatIsoDate(end),
		endTime: '18:00',
		location: 'SuvarnabhumiAirport',
		vehicleTypeId: '',
		vehicleTypeTitle: 'รถยนต์',
		vehicleCount: 1,
		vehicleGroups: [
			{
				vehicleTypeId: '',
				vehicleTypeTitle: 'รถยนต์',
				count: 1,
			},
		],
		carSlots: [
			{
				carIndex: 0,
				assignedVehicleType: '',
				assignedVehicleTypeTitle: 'รถยนต์',
				otherTypeCar: '',
				licensePlate: '',
				space: null,
			},
		],
		customer: {
			fullname: '',
			email: '',
			phone: '',
			lineid: '',
			servicePickup: false,
			serviceValet: false,
		},
	};
}

export function syncCarSlotsCount(
	existing: CarSlot[],
	count: number,
	vehicleTypeId: string
): CarSlot[] {
	const safeCount = Math.max(1, Math.min(20, Number(count) || 1));
	const next: CarSlot[] = [];
	for (let i = 0; i < safeCount; i++) {
		const prev = existing[i];
		next.push({
			carIndex: i,
			assignedVehicleType: prev?.assignedVehicleType || vehicleTypeId || '',
			otherTypeCar: prev?.otherTypeCar || '',
			licensePlate: prev?.licensePlate || '',
			space: prev?.space || null,
		});
	}
	return next;
}

export function syncCarSlotsFromGroups(
	existing: CarSlot[],
	groups: VehicleGroup[]
): CarSlot[] {
	const safeGroups = (Array.isArray(groups) && groups.length > 0
		? groups
		: [{ vehicleTypeId: '', vehicleTypeTitle: 'รถยนต์', count: 1 }]
	).map((g) => ({
		vehicleTypeId: String(g.vehicleTypeId || ''),
		vehicleTypeTitle: String(g.vehicleTypeTitle || 'รถยนต์').trim() || 'รถยนต์',
		count: Math.max(1, Math.min(20, Math.floor(Number(g.count) || 1))),
	}));

	const remainingByType = new Map<string, CarSlot[]>();
	existing.forEach((slot) => {
		const key = String(slot.assignedVehicleType || '');
		const arr = remainingByType.get(key) || [];
		arr.push(slot);
		remainingByType.set(key, arr);
	});

	const next: CarSlot[] = [];
	for (const group of safeGroups) {
		for (let j = 0; j < group.count && next.length < 20; j++) {
			const bucket = remainingByType.get(group.vehicleTypeId);
			const reused = bucket && bucket.length > 0 ? bucket.shift() : undefined;
			const fallbackIdx = reused ?? existing[next.length];
			const usePrev: CarSlot | undefined =
				reused ?? (fallbackIdx && !fallbackIdx.assignedVehicleType ? fallbackIdx : undefined);
			next.push({
				carIndex: next.length,
				assignedVehicleType: group.vehicleTypeId,
				assignedVehicleTypeTitle: group.vehicleTypeTitle,
				otherTypeCar: usePrev?.otherTypeCar || '',
				licensePlate: usePrev?.licensePlate || '',
				space: usePrev?.space || null,
			});
		}
	}
	return next;
}

export function formatVehicleGroupsSummary(
	groups: VehicleGroup[] | undefined,
	fallbackTitle: string
): string {
	if (!Array.isArray(groups) || groups.length === 0) return fallbackTitle || 'รถยนต์';
	const valid = groups.filter((g) => g.count > 0);
	if (valid.length === 0) return fallbackTitle || 'รถยนต์';
	return valid.map((g) => `${g.vehicleTypeTitle || 'รถยนต์'} ×${g.count}`).join(', ');
}

export function loadCarparkSession(): CarparkSessionState {
	const fallback = getDefaultCarparkSession();
	if (typeof window === 'undefined') return fallback;
	try {
		const raw = window.sessionStorage.getItem(CARPARK_SESSION_KEY);
		if (!raw) return fallback;
		const parsed = JSON.parse(raw) as Partial<CarparkSessionState>;
		const legacyCount = Math.max(1, Math.min(20, Number(parsed.vehicleCount) || 1));
		const legacyTypeId = String(parsed.vehicleTypeId || '');
		const legacyTypeTitle = String(parsed.vehicleTypeTitle || fallback.vehicleTypeTitle);

		const groups: VehicleGroup[] =
			Array.isArray(parsed.vehicleGroups) && parsed.vehicleGroups.length > 0
				? parsed.vehicleGroups.map((g) => ({
						vehicleTypeId: String(g?.vehicleTypeId || ''),
						vehicleTypeTitle: String(g?.vehicleTypeTitle || legacyTypeTitle || 'รถยนต์'),
						count: Math.max(1, Math.min(20, Math.floor(Number(g?.count) || 1))),
					}))
				: [
						{
							vehicleTypeId: legacyTypeId,
							vehicleTypeTitle: legacyTypeTitle,
							count: legacyCount,
						},
					];

		const slots = syncCarSlotsFromGroups(
			Array.isArray(parsed.carSlots) ? parsed.carSlots : [],
			groups
		);
		const totalCount = slots.length;
		const firstGroup = groups[0];
		return {
			startDate: parsed.startDate || fallback.startDate,
			startTime: parsed.startTime || fallback.startTime,
			endDate: parsed.endDate || fallback.endDate,
			endTime: parsed.endTime || fallback.endTime,
			location: parsed.location || fallback.location,
			vehicleTypeId: firstGroup?.vehicleTypeId ?? legacyTypeId,
			vehicleTypeTitle: formatVehicleGroupsSummary(groups, legacyTypeTitle),
			vehicleCount: totalCount,
			vehicleGroups: groups,
			carSlots: slots,
			customer: {
				fullname: parsed.customer?.fullname || '',
				email: parsed.customer?.email || '',
				phone: parsed.customer?.phone || '',
				lineid: parsed.customer?.lineid || '',
				servicePickup: Boolean(parsed.customer?.servicePickup),
				serviceValet: Boolean(parsed.customer?.serviceValet),
			},
		};
	} catch {
		return fallback;
	}
}

export function saveCarparkSession(state: CarparkSessionState): void {
	if (typeof window === 'undefined') return;
	try {
		window.sessionStorage.setItem(CARPARK_SESSION_KEY, JSON.stringify(state));
	} catch {
		return;
	}
}

export function saveLastOrder(order: LastOrderState): void {
	if (typeof window === 'undefined') return;
	try {
		window.sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
	} catch {
		return;
	}
}

export function loadLastOrder(): LastOrderState | null {
	if (typeof window === 'undefined') return null;
	try {
		const raw = window.sessionStorage.getItem(LAST_ORDER_KEY);
		return raw ? (JSON.parse(raw) as LastOrderState) : null;
	} catch {
		return null;
	}
}
