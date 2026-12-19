'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FIGMA_COLORS } from './parkingCoordinates';
import { createLowPolyCarGeometries, type LowPolyCarGeometries } from './parkingGeometry';
import type { Parking3DLayout, Parking3DSlot } from './parkingTypes';

interface ParkingCarsProps {
	layout3D: Parking3DLayout;
	occupiedSet: Set<number>;
	assignedCarBySpaceId: Map<number, number>;
	activeCarIndex: number;
}

const WHEEL_OFFSETS: Array<[number, number, number]> = [
	[-0.84, 0.34, 1.18],
	[0.84, 0.34, 1.18],
	[-0.84, 0.34, -1.18],
	[0.84, 0.34, -1.18],
];

function AnimatedUserCar({
	slot,
	color,
	geoms,
}: {
	slot: Parking3DSlot;
	color: string;
	geoms: LowPolyCarGeometries;
}) {
	const { invalidate } = useThree();
	const groupRef = useRef<THREE.Group>(null);
	const progressRef = useRef(0);
	const reducedMotion = useMemo(
		() =>
			typeof window !== 'undefined' &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches,
		[]
	);

	useEffect(() => {
		progressRef.current = reducedMotion ? 1 : 0;
		invalidate();
	}, [slot.postId, reducedMotion, invalidate]);

	useFrame((_, delta) => {
		const grp = groupRef.current;
		if (!grp) return;
		if (progressRef.current < 1) {
			progressRef.current = Math.min(1, progressRef.current + Math.min(delta, 0.05) * 1.35);
			const t = 1 - Math.pow(1 - progressRef.current, 3);
			const startOffset = slot.aisleDirection * 4.2;
			grp.position.set(slot.x, 0.1, slot.z + startOffset * (1 - t));
			grp.scale.setScalar(0.92 + 0.08 * t);
			invalidate();
		} else {
			grp.position.set(slot.x, 0.1, slot.z);
			grp.scale.setScalar(1);
		}
	});

	return (
		<group ref={groupRef} position={[slot.x, 0.1, slot.z]} rotation={[0, slot.facingYaw, 0]}>
			<mesh geometry={geoms.shadow} position={[0, 0.02, 0]}>
				<meshBasicMaterial color="#0f172a" transparent opacity={0.22} />
			</mesh>
			<mesh geometry={geoms.body} position={[0, 0.56, 0]} castShadow>
				<meshStandardMaterial color={color} roughness={0.42} metalness={0.18} />
			</mesh>
			<mesh geometry={geoms.cabin} position={[0, 1.02, -0.18]}>
				<meshStandardMaterial color={color} roughness={0.45} metalness={0.15} />
			</mesh>
			<mesh geometry={geoms.windshield} position={[0, 1.02, -0.18]}>
				<meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.4} />
			</mesh>
			{WHEEL_OFFSETS.map(([wx, wy, wz], idx) => (
				<mesh key={idx} geometry={geoms.wheel} position={[wx, wy, wz]}>
					<meshStandardMaterial color="#111827" roughness={0.85} />
				</mesh>
			))}
			<mesh geometry={geoms.headlight} position={[-0.56, 0.56, 1.94]}>
				<meshBasicMaterial color="#fef9c3" />
			</mesh>
			<mesh geometry={geoms.headlight} position={[0.56, 0.56, 1.94]}>
				<meshBasicMaterial color="#fef9c3" />
			</mesh>
			<mesh geometry={geoms.taillight} position={[-0.56, 0.56, -1.94]}>
				<meshBasicMaterial color="#ef4444" />
			</mesh>
			<mesh geometry={geoms.taillight} position={[0.56, 0.56, -1.94]}>
				<meshBasicMaterial color="#ef4444" />
			</mesh>
		</group>
	);
}

export default function ParkingCars({
	layout3D,
	occupiedSet,
	assignedCarBySpaceId,
	activeCarIndex,
}: ParkingCarsProps) {
	const { invalidate } = useThree();
	const geoms = useMemo(() => createLowPolyCarGeometries(), []);

	const bodyRef = useRef<THREE.InstancedMesh>(null);
	const cabinRef = useRef<THREE.InstancedMesh>(null);
	const glassRef = useRef<THREE.InstancedMesh>(null);
	const shadowRef = useRef<THREE.InstancedMesh>(null);

	const dummy = useMemo(() => new THREE.Object3D(), []);
	const occupiedSlots = useMemo(
		() => layout3D.slots.filter((s) => occupiedSet.has(s.postId)),
		[layout3D.slots, occupiedSet]
	);
	const selectedSlots = useMemo(
		() =>
			layout3D.slots
				.filter((s) => assignedCarBySpaceId.has(s.postId) && !occupiedSet.has(s.postId))
				.map((slot) => ({
					slot,
					isActive: assignedCarBySpaceId.get(slot.postId) === activeCarIndex,
				})),
		[layout3D.slots, assignedCarBySpaceId, occupiedSet, activeCarIndex]
	);

	const bodyMat = useMemo(
		() => new THREE.MeshStandardMaterial({ color: FIGMA_COLORS.occupiedCar, roughness: 0.58, metalness: 0.1 }),
		[]
	);
	const glassMat = useMemo(
		() => new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.25, metalness: 0.35 }),
		[]
	);
	const shadowMat = useMemo(
		() => new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.18 }),
		[]
	);

	useEffect(() => {
		return () => {
			geoms.dispose();
			bodyMat.dispose();
			glassMat.dispose();
			shadowMat.dispose();
		};
	}, [geoms, bodyMat, glassMat, shadowMat]);

	useEffect(() => {
		if (!bodyRef.current || !cabinRef.current || !glassRef.current || !shadowRef.current) return;
		occupiedSlots.forEach((slot, i) => {
			dummy.position.set(slot.x, 0.12, slot.z);
			dummy.rotation.set(0, slot.facingYaw, 0);
			dummy.scale.set(1, 1, 1);
			dummy.updateMatrix();
			shadowRef.current?.setMatrixAt(i, dummy.matrix);

			dummy.position.set(slot.x, 0.62, slot.z);
			dummy.updateMatrix();
			bodyRef.current?.setMatrixAt(i, dummy.matrix);

			const cabinOffsetZ = slot.facingYaw === 0 ? -0.18 : 0.18;
			dummy.position.set(slot.x, 1.06, slot.z + cabinOffsetZ);
			dummy.updateMatrix();
			cabinRef.current?.setMatrixAt(i, dummy.matrix);
			glassRef.current?.setMatrixAt(i, dummy.matrix);
		});
		shadowRef.current.instanceMatrix.needsUpdate = true;
		bodyRef.current.instanceMatrix.needsUpdate = true;
		cabinRef.current.instanceMatrix.needsUpdate = true;
		glassRef.current.instanceMatrix.needsUpdate = true;
		invalidate();
	}, [occupiedSlots, dummy, invalidate]);

	return (
		<group name="okp-parking-cars">
			{occupiedSlots.length > 0 && (
				<>
					<instancedMesh ref={shadowRef} args={[geoms.shadow, shadowMat, occupiedSlots.length]} frustumCulled={false} />
					<instancedMesh ref={bodyRef} args={[geoms.body, bodyMat, occupiedSlots.length]} frustumCulled={false} />
					<instancedMesh ref={cabinRef} args={[geoms.cabin, bodyMat, occupiedSlots.length]} frustumCulled={false} />
					<instancedMesh ref={glassRef} args={[geoms.windshield, glassMat, occupiedSlots.length]} frustumCulled={false} />
				</>
			)}
			{selectedSlots.map(({ slot, isActive }) => (
				<AnimatedUserCar
					key={slot.postId}
					slot={slot}
					color={isActive ? FIGMA_COLORS.selectedCar : FIGMA_COLORS.otherCar}
					geoms={geoms}
				/>
			))}
		</group>
	);
}
