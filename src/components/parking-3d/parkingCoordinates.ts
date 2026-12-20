import * as THREE from 'three';
import { getSpaceCode, type ParkingLayout } from '@/features/booking/parkingMapUtils';
import type {
	Parking3DAisle,
	Parking3DLayout,
	Parking3DRowPairGround,
	Parking3DSlot,
} from './parkingTypes';

export const SLOT_WIDTH = 2.6;
export const SLOT_LENGTH = 5.0;
export const SLOT_STEP_X = 2.85;
export const DRIVE_AISLE_WIDTH = 5.6;
export const PAIR_GAP = 3.2;
export const OUTER_AISLE_WIDTH = 3.2;

export const FIGMA_COLORS = {
	available: '#a6dfad',
	availableHover: '#86efac',
	occupied: '#e2e8f0',
	selectedActive: '#c81032',
	selectedOther: '#fce8ec',
	ground: '#acd69c',
	road: '#b5beca',
	marking: '#f8fafc',
	occupiedCar: '#94a3b8',
	selectedCar: '#c81032',
	otherCar: '#be1230',
} as const;

export function buildParking3DLayout(
	layout: ParkingLayout,
	selectedAreaRowYs: Set<number> | null = null
): Parking3DLayout {
	const rawSlots: Parking3DSlot[] = [];
	const rawAisles: Parking3DAisle[] = [];
	const rawGrounds: Parking3DRowPairGround[] = [];

	if (!layout.hasCoords) {
		const cols = Math.max(6, Math.ceil(Math.sqrt(layout.sortedSpaces.length)));
		layout.sortedSpaces.forEach((space, idx) => {
			const col = idx % cols;
			const row = Math.floor(idx / cols);
			rawSlots.push({
				index: idx,
				postId: Number(space.id),
				code: getSpaceCode(space).toUpperCase(),
				space,
				x: col * SLOT_STEP_X,
				z: row * (SLOT_LENGTH + DRIVE_AISLE_WIDTH * 0.65),
				rowY: row,
				colX: col,
				rowLabel: String(row + 1),
				facingYaw: 0,
				aisleDirection: 1,
			});
		});
		return finalizeLayout(rawSlots, rawAisles, rawGrounds);
	}

	const pairs: Array<typeof layout.rows> = [];
	for (let i = 0; i < layout.rows.length; i += 2) {
		const slice = layout.rows.slice(i, i + 2);
		const visible = selectedAreaRowYs
			? slice.filter((r) => selectedAreaRowYs.has(r.y) && r.hasSpaces)
			: slice.filter((r) => r.hasSpaces);
		if (visible.length > 0) {
			pairs.push(visible);
		}
	}

	let cursorZ = 0;
	let minColX = Infinity;
	let maxColX = -Infinity;

	pairs.forEach((pair) => {
		pair.forEach((row) => {
			row.cells.forEach((cell) => {
				if (cell.x < minColX) minColX = cell.x;
				if (cell.x > maxColX) maxColX = cell.x;
			});
		});
	});

	if (!Number.isFinite(minColX) || !Number.isFinite(maxColX)) {
		return finalizeLayout([], [], []);
	}

	const roadWidth = (maxColX - minColX + 1) * SLOT_STEP_X + 6;
	const roadCenterX = ((maxColX - minColX) * SLOT_STEP_X) / 2;

	pairs.forEach((pair, pairIdx) => {
		const groundZMin = cursorZ - 1.6;
		const label = pair.map((r) => r.rowLabel || String(r.y)).join('–');

		pair.forEach((row, idxInPair) => {
			if (idxInPair > 0) {
				rawAisles.push({
					id: `aisle-${pairIdx}-${row.y}`,
					z: cursorZ + DRIVE_AISLE_WIDTH / 2,
					width: roadWidth,
					length: DRIVE_AISLE_WIDTH,
					outer: false,
				});
				cursorZ += DRIVE_AISLE_WIDTH;
			}

			const aisleDir: 1 | -1 = idxInPair === 0 ? 1 : -1;
			const facingYaw = aisleDir === 1 ? 0 : Math.PI;
			const rowCenterZ = cursorZ + SLOT_LENGTH / 2;

			row.cells.forEach((cell) => {
				if (!cell.space) return;
				rawSlots.push({
					index: rawSlots.length,
					postId: Number(cell.space.id),
					code: getSpaceCode(cell.space).toUpperCase(),
					space: cell.space,
					x: (cell.x - minColX) * SLOT_STEP_X,
					z: rowCenterZ,
					rowY: row.y,
					colX: cell.x,
					rowLabel: row.rowLabel || String(row.y),
					facingYaw,
					aisleDirection: aisleDir,
				});
			});

			cursorZ += SLOT_LENGTH;
		});

		rawAisles.push({
			id: `outer-aisle-${pairIdx}`,
			z: cursorZ + OUTER_AISLE_WIDTH / 2,
			width: roadWidth,
			length: OUTER_AISLE_WIDTH,
			outer: true,
		});
		cursorZ += OUTER_AISLE_WIDTH;

		rawGrounds.push({
			id: `ground-${pairIdx}`,
			label,
			zMin: groundZMin,
			zMax: cursorZ + 1.0,
			xMin: roadCenterX - roadWidth / 2,
			xMax: roadCenterX + roadWidth / 2,
		});

		cursorZ += PAIR_GAP;
	});

	return finalizeLayout(rawSlots, rawAisles, rawGrounds);
}

function finalizeLayout(
	slots: Parking3DSlot[],
	aisles: Parking3DAisle[],
	grounds: Parking3DRowPairGround[]
): Parking3DLayout {
	if (slots.length === 0) {
		return {
			slots: [],
			aisles: [],
			grounds: [],
			bounds: {
				minX: -10,
				maxX: 10,
				minZ: -10,
				maxZ: 10,
				width: 20,
				depth: 20,
				centerX: 0,
				centerZ: 0,
			},
			slotWidth: SLOT_WIDTH,
			slotLength: SLOT_LENGTH,
		};
	}

	let minX = Infinity;
	let maxX = -Infinity;
	let minZ = Infinity;
	let maxZ = -Infinity;

	slots.forEach((s) => {
		if (s.x - SLOT_WIDTH / 2 < minX) minX = s.x - SLOT_WIDTH / 2;
		if (s.x + SLOT_WIDTH / 2 > maxX) maxX = s.x + SLOT_WIDTH / 2;
		if (s.z - SLOT_LENGTH / 2 < minZ) minZ = s.z - SLOT_LENGTH / 2;
		if (s.z + SLOT_LENGTH / 2 > maxZ) maxZ = s.z + SLOT_LENGTH / 2;
	});

	grounds.forEach((g) => {
		if (g.xMin < minX) minX = g.xMin;
		if (g.xMax > maxX) maxX = g.xMax;
		if (g.zMin < minZ) minZ = g.zMin;
		if (g.zMax > maxZ) maxZ = g.zMax;
	});

	const centerX = (minX + maxX) / 2;
	const centerZ = (minZ + maxZ) / 2;

	const centeredSlots = slots.map((s) => ({ ...s, x: s.x - centerX, z: s.z - centerZ }));
	const centeredAisles = aisles.map((a) => ({ ...a, z: a.z - centerZ }));
	const centeredGrounds = grounds.map((g) => ({
		...g,
		xMin: g.xMin - centerX,
		xMax: g.xMax - centerX,
		zMin: g.zMin - centerZ,
		zMax: g.zMax - centerZ,
	}));

	return {
		slots: centeredSlots,
		aisles: centeredAisles,
		grounds: centeredGrounds,
		bounds: {
			minX: minX - centerX,
			maxX: maxX - centerX,
			minZ: minZ - centerZ,
			maxZ: maxZ - centerZ,
			width: maxX - minX,
			depth: maxZ - minZ,
			centerX: 0,
			centerZ: 0,
		},
		slotWidth: SLOT_WIDTH,
		slotLength: SLOT_LENGTH,
	};
}

export function getOverviewCamera(bounds: Parking3DLayout['bounds'], aspect: number): {
	position: [number, number, number];
	target: [number, number, number];
} {
	const maxDim = Math.max(bounds.width / Math.max(aspect, 0.8), bounds.depth, 16);
	const dist = maxDim * 0.72;
	return {
		position: [0, dist * 0.88, dist * 0.62],
		target: [0, 0, 0],
	};
}

export function getSlotFocusCamera(slot: Parking3DSlot, approachSign: 1 | -1 = 1): {
	position: [number, number, number];
	target: [number, number, number];
} {
	const forwardZ = slot.aisleDirection;
	const sideX = approachSign === -1 ? 4.8 : -4.8;
	return {
		position: [slot.x + sideX, 4.9, slot.z + forwardZ * 7.6],
		target: [slot.x, 0.65, slot.z],
	};
}

export function buildSlotEntryCurve(
	slot: Parking3DSlot,
	bounds: Parking3DLayout['bounds']
): {
	curve: THREE.CatmullRomCurve3;
	length: number;
	forwardCurve: THREE.CatmullRomCurve3;
	forwardLength: number;
	approachSign: 1 | -1;
} {
	const aisleZ = slot.z + slot.aisleDirection * (SLOT_LENGTH / 2 + DRIVE_AISLE_WIDTH / 2);
	const slotMouthZ = slot.z + slot.aisleDirection * (SLOT_LENGTH / 2 + 0.55);
	const roomLeft = slot.x - bounds.minX;
	const approachSign: 1 | -1 = roomLeft >= 8 ? -1 : 1;
	const runDistance = Math.min(10.5, Math.max(5.5, approachSign < 0 ? roomLeft - 1.5 : bounds.maxX - slot.x - 1.5));
	const startX = slot.x + approachSign * runDistance;
	const pullPastX = THREE.MathUtils.clamp(
		slot.x - approachSign * 2.6,
		bounds.minX + 1.4,
		bounds.maxX - 1.4
	);

	// Phase 1: drive forward past the bay along the aisle centerline
	const forwardPoints = [
		new THREE.Vector3(startX, 0.12, aisleZ),
		new THREE.Vector3((startX + pullPastX) / 2, 0.12, aisleZ),
		new THREE.Vector3(pullPastX, 0.12, aisleZ),
	];
	const forwardCurve = new THREE.CatmullRomCurve3(forwardPoints, false, 'catmullrom', 0.45);

	// Phase 2: reverse cleanly into the bay so nose faces OUT toward the drive aisle (matching all occupied cars)
	const reversePoints = [
		new THREE.Vector3(pullPastX, 0.12, aisleZ),
		new THREE.Vector3(slot.x - approachSign * 0.9, 0.12, (aisleZ + slotMouthZ) / 2),
		new THREE.Vector3(slot.x, 0.12, slotMouthZ),
		new THREE.Vector3(slot.x, 0.12, slot.z),
	];
	const curve = new THREE.CatmullRomCurve3(reversePoints, false, 'catmullrom', 0.45);

	return {
		curve,
		length: curve.getLength(),
		forwardCurve,
		forwardLength: forwardCurve.getLength(),
		approachSign,
	};
}
