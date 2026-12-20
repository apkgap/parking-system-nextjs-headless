'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { buildSlotEntryCurve, FIGMA_COLORS } from './parkingCoordinates';
import {
	createHeadlightConeTexture,
	createLowPolyCarGeometries,
	WHEEL_RADIUS,
	type LowPolyCarGeometries,
} from './parkingGeometry';
import type { Parking3DLayout, Parking3DSlot } from './parkingTypes';
import type { ParkingThemePalette } from './useParkingTheme';

interface ParkingCarsProps {
	layout3D: Parking3DLayout;
	occupiedSet: Set<number>;
	assignedCarBySpaceId: Map<number, number>;
	activeCarIndex: number;
	theme: ParkingThemePalette;
}

const WHEEL_OFFSETS: Array<[number, number, number]> = [
	[-0.84, 0.34, 1.18],
	[0.84, 0.34, 1.18],
	[-0.84, 0.34, -1.18],
	[0.84, 0.34, -1.18],
];

const ENTRY_DURATION_SEC = 1.45;

function AnimatedUserCar({
	slot,
	bounds,
	color,
	geoms,
	coneTex,
	theme,
}: {
	slot: Parking3DSlot;
	bounds: Parking3DLayout['bounds'];
	color: string;
	geoms: LowPolyCarGeometries;
	coneTex: THREE.CanvasTexture;
	theme: ParkingThemePalette;
}) {
	const { invalidate } = useThree();
	const groupRef = useRef<THREE.Group>(null);
	const wheelRefs = useRef<Array<THREE.Mesh | null>>([]);
	const headlightMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
	const taillightMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
	const coneMatRef = useRef<THREE.MeshBasicMaterial>(null);
	const progressRef = useRef(0);

	const headlightMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#fef9c3' }), []);
	const taillightMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff2a3c' }), []);
	headlightMatRef.current = headlightMat;
	taillightMatRef.current = taillightMat;

	useEffect(() => {
		return () => {
			headlightMat.dispose();
			taillightMat.dispose();
		};
	}, [headlightMat, taillightMat]);

	const tmpPos = useMemo(() => new THREE.Vector3(), []);
	const tmpTan = useMemo(() => new THREE.Vector3(), []);

	const { curve, length } = useMemo(
		() => buildSlotEntryCurve(slot, bounds),
		[slot.postId, slot.x, slot.z, slot.aisleDirection, bounds.minX, bounds.maxX]
	);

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

		const isMoving = progressRef.current < 1;
		if (isMoving) {
			progressRef.current = Math.min(1, progressRef.current + Math.min(delta, 0.05) / ENTRY_DURATION_SEC);
		}

		const raw = progressRef.current;
		const easedU = 1 - Math.pow(1 - raw, 3);
		const isBrakingOrParked = raw >= 0.72;

		curve.getPointAt(easedU, tmpPos);
		curve.getTangentAt(Math.min(0.999, Math.max(0.001, easedU)), tmpTan);

		grp.position.set(tmpPos.x, 0.1, tmpPos.z);
		grp.rotation.y = Math.atan2(tmpTan.x, tmpTan.z);

		const wheelAngle = (length * easedU) / WHEEL_RADIUS;
		for (let i = 0; i < wheelRefs.current.length; i++) {
			const w = wheelRefs.current[i];
			if (w) w.rotation.x = wheelAngle;
		}

		if (headlightMatRef.current) {
			headlightMatRef.current.color.set(isMoving || theme.isDark ? '#fef9c3' : '#e2e8f0');
		}
		if (taillightMatRef.current) {
			taillightMatRef.current.color.set(isBrakingOrParked ? '#ff2a3c' : '#991b1b');
		}
		if (coneMatRef.current) {
			coneMatRef.current.opacity = isMoving
				? theme.isDark
					? 0.52
					: 0.24
				: theme.isDark
					? 0.22
					: 0.0;
		}

		if (isMoving) {
			invalidate();
		}
	});

	return (
		<group ref={groupRef} position={[slot.x, 0.1, slot.z]} rotation={[0, slot.facingYaw, 0]}>
			<mesh geometry={geoms.shadow} position={[0, 0.02, 0]}>
				<meshBasicMaterial color="#0f172a" transparent opacity={theme.isDark ? 0.42 : 0.22} depthWrite={false} />
			</mesh>
			<mesh geometry={geoms.headlightCone} position={[0, 0.045, 4.15]}>
				<meshBasicMaterial
					ref={coneMatRef}
					map={coneTex}
					transparent
					depthWrite={false}
					blending={THREE.AdditiveBlending}
					opacity={theme.isDark ? 0.22 : 0}
				/>
			</mesh>
			<mesh geometry={geoms.body} position={[0, 0.56, 0]}>
				<meshStandardMaterial color={color} roughness={0.38} metalness={0.22} />
			</mesh>
			<mesh geometry={geoms.cabin} position={[0, 1.02, -0.18]}>
				<meshStandardMaterial color={color} roughness={0.42} metalness={0.18} />
			</mesh>
			<mesh geometry={geoms.windshield} position={[0, 1.02, -0.18]}>
				<meshStandardMaterial color="#1e293b" roughness={0.18} metalness={0.45} />
			</mesh>
			{WHEEL_OFFSETS.map(([wx, wy, wz], idx) => (
				<mesh
					key={idx}
					ref={(el) => {
						wheelRefs.current[idx] = el;
					}}
					geometry={geoms.wheel}
					position={[wx, wy, wz]}
				>
					<meshStandardMaterial color="#111827" roughness={0.85} />
				</mesh>
			))}
			<mesh geometry={geoms.headlight} material={headlightMat} position={[-0.56, 0.56, 1.94]} />
			<mesh geometry={geoms.headlight} material={headlightMat} position={[0.56, 0.56, 1.94]} />
			<mesh geometry={geoms.taillight} material={taillightMat} position={[-0.56, 0.56, -1.94]} />
			<mesh geometry={geoms.taillight} material={taillightMat} position={[0.56, 0.56, -1.94]} />
		</group>
	);
}

export default function ParkingCars({
	layout3D,
	occupiedSet,
	assignedCarBySpaceId,
	activeCarIndex,
	theme,
}: ParkingCarsProps) {
	const { invalidate } = useThree();
	const geoms = useMemo(() => createLowPolyCarGeometries(), []);
	const coneTex = useMemo(() => createHeadlightConeTexture(), []);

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
		() => new THREE.MeshStandardMaterial({ color: theme.occupiedCar, roughness: 0.58, metalness: 0.1 }),
		[theme.occupiedCar]
	);
	const glassMat = useMemo(
		() => new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.25, metalness: 0.35 }),
		[]
	);
	const shadowMat = useMemo(
		() => new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: theme.isDark ? 0.38 : 0.18, depthWrite: false }),
		[theme.isDark]
	);

	useEffect(() => {
		return () => {
			geoms.dispose();
			coneTex.dispose();
		};
	}, [geoms, coneTex]);

	useEffect(() => {
		return () => {
			bodyMat.dispose();
			glassMat.dispose();
			shadowMat.dispose();
		};
	}, [bodyMat, glassMat, shadowMat]);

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
					bounds={layout3D.bounds}
					color={isActive ? FIGMA_COLORS.selectedCar : FIGMA_COLORS.otherCar}
					geoms={geoms}
					coneTex={coneTex}
					theme={theme}
				/>
			))}
		</group>
	);
}
