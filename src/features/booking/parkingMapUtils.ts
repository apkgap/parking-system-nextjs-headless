export interface ParkingLocationRef {
	id?: number | string;
	name?: string;
	slug?: string;
}

export interface ParkingSpaceItem {
	id: number;
	title?: string;
	parking_id?: string;
	location?: ParkingLocationRef | null;
	position?: {
		x?: number | string | null;
		y?: number | string | null;
	} | null;
}

export interface SelectedSpaceRef {
	id: number;
	parking_post_id: number;
	parking_id: string;
	title: string;
}

export interface CarSlot {
	carIndex: number;
	assignedVehicleType: string;
	assignedVehicleTypeTitle?: string;
	otherTypeCar: string;
	licensePlate: string;
	space: SelectedSpaceRef | null;
}

export interface ParkingLayoutCell {
	x: number;
	y: number;
	space: ParkingSpaceItem | null;
}

export interface ParkingLayoutRow {
	y: number;
	cells: ParkingLayoutCell[];
	hasSpaces: boolean;
	rowLabel: string | null;
}

export interface ParkingLayout {
	hasCoords: boolean;
	cols: number;
	minX: number;
	maxX: number;
	minY: number;
	maxY: number;
	rows: ParkingLayoutRow[];
	unpositioned: ParkingSpaceItem[];
	sortedSpaces: ParkingSpaceItem[];
	hasConsistentRowLabels: boolean;
}

export interface Step2Validation {
	valid: boolean;
	reason: 'incomplete_cars' | 'missing_space' | 'duplicate_space' | 'occupied_space' | 'missing_plate' | null;
	carIndex?: number;
}

export function getSpaceCode(space: ParkingSpaceItem | null | undefined): string {
	if (!space) return '';
	const title = String(space.title ?? '').trim();
	if (title) return title;
	const parkingId = String(space.parking_id ?? '').trim();
	if (parkingId) return parkingId;
	return `Space #${space.id}`;
}

export function compareSpaceCodes(a: string, b: string): number {
	return String(a || '').localeCompare(String(b || ''), undefined, {
		numeric: true,
		sensitivity: 'base',
	});
}

export function compareSpaces(a: ParkingSpaceItem, b: ParkingSpaceItem): number {
	const cmp = compareSpaceCodes(getSpaceCode(a), getSpaceCode(b));
	if (cmp !== 0) return cmp;
	return Number(a?.id || 0) - Number(b?.id || 0);
}

export function parseCoord(val: unknown): number | null {
	if (val === null || val === undefined || typeof val === 'boolean') return null;
	if (typeof val === 'string') {
		const trimmed = val.trim();
		if (trimmed === '') return null;
		const num = Number(trimmed);
		return Number.isFinite(num) && Number.isInteger(num) && num >= 0 ? num : null;
	}
	if (typeof val === 'number') {
		return Number.isFinite(val) && Number.isInteger(val) && val >= 0 ? val : null;
	}
	return null;
}

function normalizeLocationToken(val: string | undefined): string {
	const raw = String(val || '').trim();
	if (!raw) return '';
	if (raw.includes('สุวรรณภูมิ')) return 'suvarnabhumi';
	if (raw.includes('ดอนเมือง')) return 'donmueang';
	return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function filterSpacesByLocation(spaces: ParkingSpaceItem[], location: string): ParkingSpaceItem[] {
	if (!Array.isArray(spaces)) return [];
	if (!String(location || '').trim()) return spaces;

	const rawTarget = String(location).trim();
	const targetNorm = normalizeLocationToken(rawTarget).replace(/airport$/i, '');

	return spaces.filter((space) => {
		const loc = space?.location;
		if (!loc) return false;
		if (loc.id !== undefined && loc.id !== null && String(loc.id) !== '' && String(loc.id) === rawTarget) {
			return true;
		}
		const slugNorm = normalizeLocationToken(loc.slug).replace(/airport$/i, '');
		const nameNorm = normalizeLocationToken(loc.name).replace(/airport$/i, '');
		if (!slugNorm && !nameNorm) return false;
		if (slugNorm && (slugNorm === targetNorm || slugNorm.includes(targetNorm) || targetNorm.includes(slugNorm))) {
			return true;
		}
		if (nameNorm && (nameNorm === targetNorm || nameNorm.includes(targetNorm) || targetNorm.includes(nameNorm))) {
			return true;
		}
		return false;
	});
}

function extractRowPrefix(code: string): string | null {
	const match = String(code || '').trim().match(/^([A-Za-z]+)\d+$/);
	return match ? match[1].toUpperCase() : null;
}

export function buildParkingLayout(filteredSpaces: ParkingSpaceItem[]): ParkingLayout {
	const safeSpaces = Array.isArray(filteredSpaces) ? filteredSpaces : [];
	const sortedSpaces = [...safeSpaces].sort(compareSpaces);

	const validCandidates: Array<{ space: ParkingSpaceItem; x: number; y: number }> = [];
	const invalidSpaces: ParkingSpaceItem[] = [];

	safeSpaces.forEach((space) => {
		const x = parseCoord(space?.position?.x);
		const y = parseCoord(space?.position?.y);
		if (x !== null && y !== null) {
			validCandidates.push({ space, x, y });
		} else {
			invalidSpaces.push(space);
		}
	});

	if (validCandidates.length === 0) {
		return {
			hasCoords: false,
			cols: 0,
			minX: 0,
			maxX: 0,
			minY: 0,
			maxY: 0,
			rows: [],
			unpositioned: [],
			sortedSpaces,
			hasConsistentRowLabels: false,
		};
	}

	const coordBuckets = new Map<string, Array<{ space: ParkingSpaceItem; x: number; y: number }>>();
	validCandidates.forEach((entry) => {
		const key = `${entry.x},${entry.y}`;
		const bucket = coordBuckets.get(key) ?? [];
		bucket.push(entry);
		coordBuckets.set(key, bucket);
	});

	const placed: Array<{ space: ParkingSpaceItem; x: number; y: number }> = [];
	const duplicateSpaces: ParkingSpaceItem[] = [];

	coordBuckets.forEach((entries) => {
		if (entries.length === 1) {
			placed.push(entries[0]);
		} else {
			entries.forEach((e) => duplicateSpaces.push(e.space));
		}
	});

	const unpositioned = [...invalidSpaces, ...duplicateSpaces].sort(compareSpaces);

	if (placed.length === 0) {
		return {
			hasCoords: false,
			cols: 0,
			minX: 0,
			maxX: 0,
			minY: 0,
			maxY: 0,
			rows: [],
			unpositioned,
			sortedSpaces,
			hasConsistentRowLabels: false,
		};
	}

	let minX = placed[0].x;
	let maxX = placed[0].x;
	let minY = placed[0].y;
	let maxY = placed[0].y;

	const coordMap = new Map<string, ParkingSpaceItem>();
	placed.forEach((entry) => {
		if (entry.x < minX) minX = entry.x;
		if (entry.x > maxX) maxX = entry.x;
		if (entry.y < minY) minY = entry.y;
		if (entry.y > maxY) maxY = entry.y;
		coordMap.set(`${entry.x},${entry.y}`, entry.space);
	});

	const rawRows: Array<{ y: number; cells: ParkingLayoutCell[]; hasSpaces: boolean; candidateLabel: string | null }> = [];
	for (let y = minY; y <= maxY; y++) {
		const cells: ParkingLayoutCell[] = [];
		const rowSpaces: ParkingSpaceItem[] = [];
		for (let x = minX; x <= maxX; x++) {
			const space = coordMap.get(`${x},${y}`) || null;
			cells.push({ x, y, space });
			if (space) rowSpaces.push(space);
		}
		let rowPrefix: string | null = null;
		if (rowSpaces.length > 0) {
			const prefixes = new Set(rowSpaces.map((s) => extractRowPrefix(getSpaceCode(s))));
			if (prefixes.size === 1 && !prefixes.has(null)) {
				rowPrefix = [...prefixes][0] ?? null;
			}
		}
		rawRows.push({
			y,
			cells,
			hasSpaces: rowSpaces.length > 0,
			candidateLabel: rowPrefix,
		});
	}

	const nonEmptyRows = rawRows.filter((r) => r.hasSpaces);
	const hasConsistentRowLabels = nonEmptyRows.length > 0 && nonEmptyRows.every((r) => r.candidateLabel !== null);

	const rows: ParkingLayoutRow[] = rawRows.map((r) => ({
		y: r.y,
		cells: r.cells,
		hasSpaces: r.hasSpaces,
		rowLabel: hasConsistentRowLabels ? r.candidateLabel : null,
	}));

	return {
		hasCoords: true,
		cols: maxX - minX + 1,
		minX,
		maxX,
		minY,
		maxY,
		rows,
		unpositioned,
		sortedSpaces,
		hasConsistentRowLabels,
	};
}

export function isValidLicensePlate(value: string): boolean {
	return typeof value === 'string' && value.trim().length > 0;
}

export function validateCarSlotsForStep2(
	carSlots: CarSlot[],
	totalVehicles: number,
	occupiedIds: number[] = []
): Step2Validation {
	if (!Array.isArray(carSlots) || totalVehicles <= 0 || carSlots.length !== totalVehicles) {
		return { valid: false, reason: 'incomplete_cars' };
	}
	const seenPostIds = new Set<number>();
	for (let i = 0; i < carSlots.length; i++) {
		const car = carSlots[i];
		const postId = Number(car?.space?.parking_post_id || 0);
		if (!postId) return { valid: false, reason: 'missing_space', carIndex: i };
		if (seenPostIds.has(postId)) return { valid: false, reason: 'duplicate_space', carIndex: i };
		if (occupiedIds.includes(postId)) return { valid: false, reason: 'occupied_space', carIndex: i };
		seenPostIds.add(postId);
		if (!isValidLicensePlate(car.licensePlate)) {
			return { valid: false, reason: 'missing_plate', carIndex: i };
		}
	}
	return { valid: true, reason: null };
}
