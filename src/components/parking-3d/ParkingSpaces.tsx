'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { type ThreeEvent, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { ParkingSpaceItem } from '@/features/booking/parkingMapUtils';
import { SLOT_LENGTH, SLOT_WIDTH } from './parkingCoordinates';
import type { Parking3DLayout, Parking3DSlot } from './parkingTypes';
import type { ParkingThemePalette } from './useParkingTheme';

interface ParkingSpacesProps {
	layout3D: Parking3DLayout;
	occupiedSet: Set<number>;
	assignedCarBySpaceId: Map<number, number>;
	activeCarIndex: number;
	theme: ParkingThemePalette;
	onSelectSpace: (space: ParkingSpaceItem, slot3D: Parking3DSlot) => void;
}

const CLICK_DRAG_THRESHOLD_PX = 6;

export default function ParkingSpaces({
	layout3D,
	occupiedSet,
	assignedCarBySpaceId,
	activeCarIndex,
	theme,
	onSelectSpace,
}: ParkingSpacesProps) {
	const { invalidate } = useThree();
	const meshRef = useRef<THREE.InstancedMesh>(null);
	const borderRef = useRef<THREE.InstancedMesh>(null);
	const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
	const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

	const dummy = useMemo(() => new THREE.Object3D(), []);
	const colorTmp = useMemo(() => new THREE.Color(), []);

	const slotGeometry = useMemo(() => new THREE.BoxGeometry(SLOT_WIDTH, 0.12, SLOT_LENGTH), []);
	const borderGeometry = useMemo(() => new THREE.BoxGeometry(SLOT_WIDTH + 0.16, 0.04, SLOT_LENGTH + 0.16), []);
	const slotMaterial = useMemo(
		() =>
			new THREE.MeshStandardMaterial({
				color: '#ffffff',
				roughness: 0.72,
				metalness: 0.02,
			}),
		[]
	);
	const borderMaterial = useMemo(
		() =>
			new THREE.MeshBasicMaterial({
				color: theme.marking,
			}),
		[]
	);

	useEffect(() => {
		borderMaterial.color.set(theme.marking);
		invalidate();
	}, [theme.marking, borderMaterial, invalidate]);

	useEffect(() => {
		return () => {
			slotGeometry.dispose();
			borderGeometry.dispose();
			slotMaterial.dispose();
		};
	}, [slotGeometry, borderGeometry, slotMaterial]);

	useEffect(() => {
		return () => {
			borderMaterial.dispose();
		};
	}, [borderMaterial]);

	useEffect(() => {
		const mesh = meshRef.current;
		const border = borderRef.current;
		if (!mesh || !border) return;

		layout3D.slots.forEach((slot, i) => {
			dummy.position.set(slot.x, 0.04, slot.z);
			dummy.rotation.set(0, 0, 0);
			dummy.scale.set(1, 1, 1);
			dummy.updateMatrix();
			mesh.setMatrixAt(i, dummy.matrix);

			dummy.position.set(slot.x, 0.01, slot.z);
			dummy.updateMatrix();
			border.setMatrixAt(i, dummy.matrix);

			const isOccupied = occupiedSet.has(slot.postId);
			const assignedIdx = assignedCarBySpaceId.get(slot.postId);
			const isSelectedActive = assignedIdx === activeCarIndex;
			const isSelectedOther = assignedIdx !== undefined && assignedIdx !== activeCarIndex;

			if (isOccupied) {
				colorTmp.set(theme.slotOccupied);
			} else if (isSelectedActive) {
				colorTmp.set(theme.slotSelectedActive);
			} else if (isSelectedOther) {
				colorTmp.set(theme.slotSelectedOther);
			} else if (hoveredIndex === i) {
				colorTmp.set(theme.slotAvailableHover);
			} else {
				colorTmp.set(theme.slotAvailable);
			}
			mesh.setColorAt(i, colorTmp);
		});

		mesh.instanceMatrix.needsUpdate = true;
		if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
		border.instanceMatrix.needsUpdate = true;
		invalidate();
	}, [layout3D.slots, occupiedSet, assignedCarBySpaceId, activeCarIndex, hoveredIndex, theme, dummy, colorTmp, invalidate]);

	useEffect(() => {
		if (hoveredIndex === null) {
			document.body.style.cursor = 'auto';
			return;
		}
		const slot = layout3D.slots[hoveredIndex];
		if (!slot) return;
		const isOccupied = occupiedSet.has(slot.postId);
		const assignedIdx = assignedCarBySpaceId.get(slot.postId);
		const isOther = assignedIdx !== undefined && assignedIdx !== activeCarIndex;
		document.body.style.cursor = isOccupied || isOther ? 'not-allowed' : 'pointer';
		return () => {
			document.body.style.cursor = 'auto';
		};
	}, [hoveredIndex, layout3D.slots, occupiedSet, assignedCarBySpaceId, activeCarIndex]);

	const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
		pointerDownPos.current = { x: e.clientX, y: e.clientY };
	};

	const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
		e.stopPropagation();
		if (e.instanceId === undefined) return;
		const start = pointerDownPos.current;
		pointerDownPos.current = null;
		if (!start) return;
		const dx = e.clientX - start.x;
		const dy = e.clientY - start.y;
		if (Math.hypot(dx, dy) > CLICK_DRAG_THRESHOLD_PX) return;
		const slot = layout3D.slots[e.instanceId];
		if (!slot) return;
		const isOccupied = occupiedSet.has(slot.postId);
		const assignedIdx = assignedCarBySpaceId.get(slot.postId);
		if (isOccupied || (assignedIdx !== undefined && assignedIdx !== activeCarIndex)) {
			return;
		}
		onSelectSpace(slot.space, slot);
	};

	if (layout3D.slots.length === 0) return null;

	return (
		<group name="okp-parking-spaces">
			<instancedMesh
				ref={borderRef}
				args={[borderGeometry, undefined, layout3D.slots.length]}
				material={borderMaterial}
				frustumCulled={false}
			/>
			<instancedMesh
				ref={meshRef}
				args={[slotGeometry, undefined, layout3D.slots.length]}
				material={slotMaterial}
				receiveShadow
				frustumCulled={false}
				onPointerDown={handlePointerDown}
				onPointerUp={handlePointerUp}
				onPointerMove={(e) => {
					e.stopPropagation();
					if (e.instanceId !== undefined && e.instanceId !== hoveredIndex) {
						setHoveredIndex(e.instanceId);
					}
				}}
				onPointerOut={() => setHoveredIndex(null)}
			/>
		</group>
	);
}
