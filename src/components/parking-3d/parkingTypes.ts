import type { ParkingLayout, ParkingSpaceItem } from '@/features/booking/parkingMapUtils';

export type SlotStatus = 'available' | 'occupied' | 'selected-active' | 'selected-other';

export interface Parking3DSlot {
	index: number;
	postId: number;
	code: string;
	space: ParkingSpaceItem;
	x: number;
	z: number;
	rowY: number;
	colX: number;
	rowLabel: string;
	facingYaw: number;
	aisleDirection: 1 | -1;
}

export interface Parking3DAisle {
	id: string;
	z: number;
	width: number;
	length: number;
	outer: boolean;
}

export interface Parking3DRowPairGround {
	id: string;
	label: string;
	zMin: number;
	zMax: number;
	xMin: number;
	xMax: number;
}

export interface Parking3DBounds {
	minX: number;
	maxX: number;
	minZ: number;
	maxZ: number;
	width: number;
	depth: number;
	centerX: number;
	centerZ: number;
}

export interface Parking3DLayout {
	slots: Parking3DSlot[];
	aisles: Parking3DAisle[];
	grounds: Parking3DRowPairGround[];
	bounds: Parking3DBounds;
	slotWidth: number;
	slotLength: number;
}

export interface Parking3DSpaceEvent {
	spaceId: number;
	seq: number;
}

export interface Parking3DViewProps {
	layout: ParkingLayout;
	occupiedSet: Set<number>;
	assignedCarBySpaceId: Map<number, number>;
	activeCarIndex: number;
	selectedAreaRowYs: Set<number> | null;
	focusRequest?: Parking3DSpaceEvent | null;
	lastMoveRequest?: Parking3DSpaceEvent | null;
	rowOverviewRequest?: Parking3DSpaceEvent | null;
	onSelectSpace: (space: ParkingSpaceItem) => void;
	onArrival?: (spaceId: number) => void;
}

export interface Parking3DPerf {
	drawCalls: number;
	triangles: number;
	geometries: number;
	textures: number;
	slotsCount: number;
	occupiedCarsCount: number;
	selectedCarsCount: number;
}
