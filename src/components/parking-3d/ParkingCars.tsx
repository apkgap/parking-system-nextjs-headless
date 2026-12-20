'use client';

import { useEffect, useMemo, useRef } from 'react';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { ParkingSpaceItem } from '@/features/booking/parkingMapUtils';
import { buildSlotEntryCurve, FIGMA_COLORS } from './parkingCoordinates';
import {
	createContactShadowTexture,
	createHeadlightConeTexture,
	createLowPolyCarGeometries,
	FRONT_WHEEL_Z,
	REAR_WHEEL_Z,
	WHEEL_RADIUS,
	WHEEL_TRACK_HALF_X,
	type LowPolyCarGeometries,
} from './parkingGeometry';
import ParkingGuidePath from './ParkingGuidePath';
import type { Parking3DLayout, Parking3DSlot, Parking3DSpaceEvent } from './parkingTypes';
import type { ParkingThemePalette } from './useParkingTheme';

interface ParkingCarsProps {
	layout3D: Parking3DLayout;
	occupiedSet: Set<number>;
	assignedCarBySpaceId: Map<number, number>;
	activeCarIndex: number;
	lastMoveRequest?: Parking3DSpaceEvent | null;
	theme: ParkingThemePalette;
	onSelectSpace?: (space: ParkingSpaceItem, slot3D: Parking3DSlot) => void;
	onArrival?: (spaceId: number) => void;
}

const WHEEL_POSITIONS: Array<{ x: number; z: number; isFront: boolean }> = [
	{ x: -WHEEL_TRACK_HALF_X, z: FRONT_WHEEL_Z, isFront: true },
	{ x: WHEEL_TRACK_HALF_X, z: FRONT_WHEEL_Z, isFront: true },
	{ x: -WHEEL_TRACK_HALF_X, z: REAR_WHEEL_Z, isFront: false },
	{ x: WHEEL_TRACK_HALF_X, z: REAR_WHEEL_Z, isFront: false },
];

const ENTRY_DURATION_SEC = 1.45;
const SETTLE_BUFFER_SEC = 0.9;

function wrapAngle(rad: number): number {
	let a = rad;
	while (a > Math.PI) a -= Math.PI * 2;
	while (a < -Math.PI) a += Math.PI * 2;
	return a;
}

const CLICK_DRAG_THRESHOLD_PX = 6;

function AnimatedUserCar({
	slot,
	bounds,
	color,
	isActive,
	lastMoveRequest,
	geoms,
	coneTex,
	shadowTex,
	theme,
	onSelectSpace,
	onArrival,
}: {
	slot: Parking3DSlot;
	bounds: Parking3DLayout['bounds'];
	color: string;
	isActive: boolean;
	lastMoveRequest?: Parking3DSpaceEvent | null;
	geoms: LowPolyCarGeometries;
	coneTex: THREE.CanvasTexture;
	shadowTex: THREE.CanvasTexture;
	theme: ParkingThemePalette;
	onSelectSpace?: (space: ParkingSpaceItem, slot3D: Parking3DSlot) => void;
	onArrival?: (spaceId: number) => void;
}) {
	const { invalidate } = useThree();
	const groupRef = useRef<THREE.Group>(null);
	const chassisRef = useRef<THREE.Group>(null);
	const frontPivotRefs = useRef<Array<THREE.Group | null>>([]);
	const wheelSpinRefs = useRef<Array<THREE.Group | null>>([]);
	const coneMatRef = useRef<THREE.MeshBasicMaterial>(null);
	const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
	const handledMoveSeqRef = useRef<number>(-1);
	const firedArrivalRef = useRef<boolean>(true);

	const elapsedRef = useRef(ENTRY_DURATION_SEC + SETTLE_BUFFER_SEC);
	const steerRef = useRef(0);
	const rollRef = useRef(0);
	const rollVelRef = useRef(0);
	const pitchRef = useRef(0);
	const pitchVelRef = useRef(0);

	const headlightMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#fefce8' }), []);
	const taillightMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff2a3c' }), []);
	const bodyMat = useMemo(
		() =>
			new THREE.MeshPhysicalMaterial({
				color,
				roughness: 0.24,
				metalness: 0.42,
				clearcoat: 0.92,
				clearcoatRoughness: 0.14,
				envMapIntensity: theme.isDark ? 1.25 : 0.9,
			}),
		[color, theme.isDark]
	);
	const glassMat = useMemo(
		() =>
			new THREE.MeshPhysicalMaterial({
				color: '#0f172a',
				roughness: 0.08,
				metalness: 0.22,
				clearcoat: 1,
				clearcoatRoughness: 0.06,
				envMapIntensity: theme.isDark ? 1.45 : 1.05,
			}),
		[theme.isDark]
	);
	const trimMat = useMemo(
		() => new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.82, metalness: 0.08 }),
		[]
	);
	const rimMat = useMemo(
		() =>
			new THREE.MeshStandardMaterial({
				color: '#cbd5e1',
				roughness: 0.25,
				metalness: 0.82,
				envMapIntensity: 1.1,
			}),
		[]
	);

	useEffect(() => {
		return () => {
			headlightMat.dispose();
			taillightMat.dispose();
			bodyMat.dispose();
			glassMat.dispose();
			trimMat.dispose();
			rimMat.dispose();
		};
	}, [headlightMat, taillightMat, bodyMat, glassMat, trimMat, rimMat]);

	const tmpPos = useMemo(() => new THREE.Vector3(), []);
	const tmpTan = useMemo(() => new THREE.Vector3(), []);
	const tmpTanPrev = useMemo(() => new THREE.Vector3(), []);
	const tmpTanNext = useMemo(() => new THREE.Vector3(), []);

	const { curve, length, forwardCurve, forwardLength } = useMemo(
		() => buildSlotEntryCurve(slot, bounds),
		[slot.postId, slot.x, slot.z, slot.aisleDirection, bounds.minX, bounds.maxX]
	);

	const reducedMotion = useMemo(
		() =>
			typeof window !== 'undefined' &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches,
		[]
	);

	const isRecentlyMoved = Boolean(
		lastMoveRequest && lastMoveRequest.spaceId === slot.postId
	);

	useEffect(() => {
		const isFreshMove = Boolean(
			lastMoveRequest &&
				lastMoveRequest.spaceId === slot.postId &&
				lastMoveRequest.seq !== handledMoveSeqRef.current
		);
		if (isFreshMove && !reducedMotion && lastMoveRequest) {
			handledMoveSeqRef.current = lastMoveRequest.seq;
			firedArrivalRef.current = false;
			elapsedRef.current = 0;
		} else {
			elapsedRef.current = ENTRY_DURATION_SEC + SETTLE_BUFFER_SEC;
			if (isFreshMove && reducedMotion && lastMoveRequest) {
				handledMoveSeqRef.current = lastMoveRequest.seq;
				firedArrivalRef.current = true;
				onArrival?.(slot.postId);
			}
		}
		steerRef.current = 0;
		rollRef.current = 0;
		rollVelRef.current = 0;
		pitchRef.current = 0;
		pitchVelRef.current = 0;
		invalidate();
	}, [slot.postId, lastMoveRequest?.seq, lastMoveRequest?.spaceId, reducedMotion, invalidate]);

	const handleCarPointerDown = (e: ThreeEvent<PointerEvent>) => {
		pointerDownPos.current = { x: e.clientX, y: e.clientY };
	};

	const handleCarPointerUp = (e: ThreeEvent<PointerEvent>) => {
		e.stopPropagation();
		const start = pointerDownPos.current;
		pointerDownPos.current = null;
		if (!start || !onSelectSpace) return;
		if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > CLICK_DRAG_THRESHOLD_PX) return;
		onSelectSpace(slot.space, slot);
	};

	useFrame((_, rawDelta) => {
		const grp = groupRef.current;
		const chassis = chassisRef.current;
		if (!grp || !chassis) return;

		const dt = Math.min(rawDelta, 0.05);
		const totalDur = ENTRY_DURATION_SEC + SETTLE_BUFFER_SEC;
		const isAnimating = elapsedRef.current < totalDur;

		if (isAnimating) {
			elapsedRef.current = Math.min(totalDur, elapsedRef.current + dt);
		}

		const raw = Math.min(1, elapsedRef.current / ENTRY_DURATION_SEC);
		const isMoving = raw < 1;
		const PHASE_SPLIT = 0.42;
		const isReversing = raw >= PHASE_SPLIT;
		let speedFactor = 0;
		let wheelTravel = 0;
		let targetSteer = 0;
		let headingYaw = slot.facingYaw;

		if (!isReversing) {
			// Phase 1: drive forward past the bay along the aisle centerline
			const phaseRaw = raw / PHASE_SPLIT;
			const easedU = phaseRaw < 0.5 ? 2 * phaseRaw * phaseRaw : 1 - Math.pow(-2 * phaseRaw + 2, 2) / 2;
			speedFactor = Math.sin(Math.PI * phaseRaw);
			wheelTravel = forwardLength * easedU;

			forwardCurve.getPointAt(easedU, tmpPos);
			forwardCurve.getTangentAt(Math.min(0.998, Math.max(0.002, easedU)), tmpTan);
			headingYaw = Math.atan2(tmpTan.x, tmpTan.z);
		} else {
			// Phase 2: shift to reverse and back cleanly into the bay (nose facing aisle!)
			const phaseRaw = Math.min(1, (raw - PHASE_SPLIT) / (1 - PHASE_SPLIT));
			const easedU = 1 - Math.pow(1 - phaseRaw, 3);
			speedFactor = isMoving ? Math.sin(Math.PI * phaseRaw) : 0;
			wheelTravel = forwardLength - length * easedU;

			curve.getPointAt(easedU, tmpPos);
			curve.getTangentAt(Math.min(0.998, Math.max(0.002, easedU)), tmpTan);
			headingYaw = isMoving ? Math.atan2(-tmpTan.x, -tmpTan.z) : slot.facingYaw;

			if (isMoving && phaseRaw > 0.02 && phaseRaw < 0.94) {
				const u0 = Math.max(0.001, easedU - 0.032);
				const u1 = Math.min(0.999, easedU + 0.032);
				curve.getTangentAt(u0, tmpTanPrev);
				curve.getTangentAt(u1, tmpTanNext);
				const yawDelta = wrapAngle(
					Math.atan2(-tmpTanNext.x, -tmpTanNext.z) - Math.atan2(-tmpTanPrev.x, -tmpTanPrev.z)
				);
				targetSteer = THREE.MathUtils.clamp(-yawDelta * 1.65, -0.52, 0.52);
			}
		}

		grp.position.set(tmpPos.x, 0.1, tmpPos.z);
		grp.rotation.y = headingYaw;

		const steerLerp = 1 - Math.exp(-10 * dt);
		steerRef.current = THREE.MathUtils.lerp(steerRef.current, targetSteer, steerLerp);

		// Damped spring body roll and brake pitch (nose dips when stopping forward, tail dips when stopping reverse)
		const targetRoll = THREE.MathUtils.clamp(steerRef.current * speedFactor * 0.12, -0.068, 0.068);
		const stopAtEnd =
			raw > 0.72 && raw < 0.98 ? Math.sin(((raw - 0.72) / 0.26) * Math.PI) : 0;
		const pauseAtSplit =
			raw > PHASE_SPLIT - 0.06 && raw < PHASE_SPLIT + 0.06
				? Math.sin(((raw - (PHASE_SPLIT - 0.06)) / 0.12) * Math.PI)
				: 0;
		const targetPitch = pauseAtSplit * 0.042 - stopAtEnd * 0.042;

		const stiffness = 120;
		const damping = 14;
		const rollAccel = (targetRoll - rollRef.current) * stiffness - rollVelRef.current * damping;
		rollVelRef.current += rollAccel * dt;
		rollRef.current += rollVelRef.current * dt;

		const pitchAccel = (targetPitch - pitchRef.current) * stiffness - pitchVelRef.current * damping;
		pitchVelRef.current += pitchAccel * dt;
		pitchRef.current += pitchVelRef.current * dt;

		chassis.rotation.z = rollRef.current;
		chassis.rotation.x = pitchRef.current;

		// Wheel rolling + front wheel pivot steering
		const wheelAngle = wheelTravel / WHEEL_RADIUS;
		for (let i = 0; i < WHEEL_POSITIONS.length; i++) {
			const spin = wheelSpinRefs.current[i];
			if (spin) spin.rotation.x = wheelAngle;
		}
		for (let i = 0; i < frontPivotRefs.current.length; i++) {
			const pivot = frontPivotRefs.current[i];
			if (pivot) pivot.rotation.y = steerRef.current;
		}

		// Lights: headlights ON pointing out to aisle; taillights bright when braking/reversing/parked
		const isBrakingOrParked = pauseAtSplit > 0.2 || raw >= 0.76;
		headlightMat.color.set(isMoving || theme.isDark ? '#fefce8' : '#e2e8f0');
		taillightMat.color.set(isBrakingOrParked ? '#ff2438' : isReversing ? '#fb7185' : '#991b1b');
		if (coneMatRef.current) {
			coneMatRef.current.opacity = isMoving
				? theme.isDark
					? 0.56
					: 0.22
				: theme.isDark
					? 0.26
					: 0;
		}

		if (raw >= 1 && !firedArrivalRef.current) {
			firedArrivalRef.current = true;
			onArrival?.(slot.postId);
		}

		if (isAnimating) {
			invalidate();
		}
	});

	return (
		<>
			{isActive && isRecentlyMoved && (
				<ParkingGuidePath
					curve={curve}
					entryDurationSec={ENTRY_DURATION_SEC}
					isDark={theme.isDark}
					slotKey={slot.postId}
				/>
			)}
			<group
				ref={groupRef}
				position={[slot.x, 0.1, slot.z]}
				rotation={[0, slot.facingYaw, 0]}
				onPointerDown={handleCarPointerDown}
				onPointerUp={handleCarPointerUp}
				onPointerOver={(e) => {
					e.stopPropagation();
					document.body.style.cursor = 'pointer';
				}}
				onPointerOut={() => {
					document.body.style.cursor = 'auto';
				}}
			>
				<mesh geometry={geoms.shadow} position={[0, 0.015, 0]}>
					<meshBasicMaterial
						map={shadowTex}
						transparent
						opacity={theme.isDark ? 0.58 : 0.34}
						depthWrite={false}
					/>
				</mesh>

				<mesh geometry={geoms.headlightCone} position={[0, 0.038, 4.35]}>
					<meshBasicMaterial
						ref={coneMatRef}
						map={coneTex}
						transparent
						depthWrite={false}
						blending={THREE.AdditiveBlending}
						opacity={theme.isDark ? 0.24 : 0}
					/>
				</mesh>

				{/* Wheels stay planted on ground outside pitching/rolling chassis */}
				{WHEEL_POSITIONS.map((wp, idx) => (
					<group
						key={idx}
						position={[wp.x, WHEEL_RADIUS, wp.z]}
						ref={(el) => {
							if (wp.isFront) {
								frontPivotRefs.current[idx] = el;
							}
						}}
					>
						<group
							ref={(el) => {
								wheelSpinRefs.current[idx] = el;
							}}
						>
							<mesh geometry={geoms.tire} material={trimMat} />
							<mesh geometry={geoms.rim} material={rimMat} />
						</group>
					</group>
				))}

				{/* Chassis group receives dynamic body roll and brake dive */}
				<group ref={chassisRef}>
					<mesh geometry={geoms.underbody} material={trimMat} position={[0, 0.26, 0]} />
					<mesh geometry={geoms.body} material={bodyMat} />
					<mesh geometry={geoms.glass} material={glassMat} />
					<mesh geometry={geoms.roof} material={bodyMat} />
					<mesh geometry={geoms.mirror} material={bodyMat} position={[-0.88, 0.87, 0.68]} />
					<mesh geometry={geoms.mirror} material={bodyMat} position={[0.88, 0.87, 0.68]} />
					<mesh geometry={geoms.headlightBar} material={headlightMat} position={[0, 0.56, 2.05]} />
					<mesh geometry={geoms.taillightBar} material={taillightMat} position={[0, 0.66, -2.05]} />
				</group>
			</group>
		</>
	);
}

export default function ParkingCars({
	layout3D,
	occupiedSet,
	assignedCarBySpaceId,
	activeCarIndex,
	lastMoveRequest,
	theme,
	onSelectSpace,
	onArrival,
}: ParkingCarsProps) {
	const { invalidate } = useThree();
	const geoms = useMemo(() => createLowPolyCarGeometries(), []);
	const coneTex = useMemo(() => createHeadlightConeTexture(), []);
	const shadowTex = useMemo(() => createContactShadowTexture(), []);

	const bodyRef = useRef<THREE.InstancedMesh>(null);
	const glassRef = useRef<THREE.InstancedMesh>(null);
	const roofRef = useRef<THREE.InstancedMesh>(null);
	const underbodyRef = useRef<THREE.InstancedMesh>(null);
	const tireRef = useRef<THREE.InstancedMesh>(null);
	const rimRef = useRef<THREE.InstancedMesh>(null);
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
		() =>
			new THREE.MeshStandardMaterial({
				color: theme.occupiedCar,
				roughness: 0.42,
				metalness: 0.34,
				envMapIntensity: theme.isDark ? 0.95 : 0.65,
			}),
		[]
	);
	const glassMat = useMemo(
		() =>
			new THREE.MeshStandardMaterial({
				color: '#1e293b',
				roughness: 0.14,
				metalness: 0.42,
				envMapIntensity: theme.isDark ? 1.0 : 0.75,
			}),
		[]
	);
	const shadowMat = useMemo(
		() =>
			new THREE.MeshBasicMaterial({
				map: shadowTex,
				transparent: true,
				opacity: theme.isDark ? 0.48 : 0.28,
				depthWrite: false,
			}),
		[shadowTex]
	);
	const trimMat = useMemo(
		() => new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85, metalness: 0.08 }),
		[]
	);
	const rimMat = useMemo(
		() =>
			new THREE.MeshStandardMaterial({
				color: '#cbd5e1',
				roughness: 0.28,
				metalness: 0.78,
				envMapIntensity: 1.0,
			}),
		[]
	);

	useEffect(() => {
		bodyMat.color.set(theme.occupiedCar);
		bodyMat.envMapIntensity = theme.isDark ? 0.95 : 0.65;
		glassMat.envMapIntensity = theme.isDark ? 1.0 : 0.75;
		shadowMat.opacity = theme.isDark ? 0.48 : 0.28;
		rimMat.envMapIntensity = theme.isDark ? 1.15 : 0.8;
		invalidate();
	}, [theme.occupiedCar, theme.isDark, bodyMat, glassMat, shadowMat, rimMat, invalidate]);

	useEffect(() => {
		return () => {
			geoms.dispose();
			coneTex.dispose();
			shadowTex.dispose();
		};
	}, [geoms, coneTex, shadowTex]);

	useEffect(() => {
		return () => {
			bodyMat.dispose();
			glassMat.dispose();
			shadowMat.dispose();
			trimMat.dispose();
			rimMat.dispose();
		};
	}, [bodyMat, glassMat, shadowMat, trimMat, rimMat]);

	useEffect(() => {
		if (
			!bodyRef.current ||
			!glassRef.current ||
			!roofRef.current ||
			!underbodyRef.current ||
			!tireRef.current ||
			!rimRef.current ||
			!shadowRef.current
		) {
			return;
		}
		occupiedSlots.forEach((slot, i) => {
			const cosY = Math.cos(slot.facingYaw);
			const sinY = Math.sin(slot.facingYaw);

			dummy.position.set(slot.x, 0.115, slot.z);
			dummy.rotation.set(0, slot.facingYaw, 0);
			dummy.scale.set(1, 1, 1);
			dummy.updateMatrix();
			shadowRef.current?.setMatrixAt(i, dummy.matrix);

			dummy.position.set(slot.x, 0.1, slot.z);
			dummy.updateMatrix();
			bodyRef.current?.setMatrixAt(i, dummy.matrix);
			glassRef.current?.setMatrixAt(i, dummy.matrix);
			roofRef.current?.setMatrixAt(i, dummy.matrix);

			dummy.position.set(slot.x, 0.36, slot.z);
			dummy.updateMatrix();
			underbodyRef.current?.setMatrixAt(i, dummy.matrix);

			WHEEL_POSITIONS.forEach((wp, wIdx) => {
				const wx = slot.x + wp.x * cosY + wp.z * sinY;
				const wz = slot.z - wp.x * sinY + wp.z * cosY;
				dummy.position.set(wx, 0.1 + WHEEL_RADIUS, wz);
				dummy.rotation.set(0, slot.facingYaw, 0);
				dummy.updateMatrix();
				const instIdx = i * 4 + wIdx;
				tireRef.current?.setMatrixAt(instIdx, dummy.matrix);
				rimRef.current?.setMatrixAt(instIdx, dummy.matrix);
			});
		});
		shadowRef.current.instanceMatrix.needsUpdate = true;
		bodyRef.current.instanceMatrix.needsUpdate = true;
		glassRef.current.instanceMatrix.needsUpdate = true;
		roofRef.current.instanceMatrix.needsUpdate = true;
		underbodyRef.current.instanceMatrix.needsUpdate = true;
		tireRef.current.instanceMatrix.needsUpdate = true;
		rimRef.current.instanceMatrix.needsUpdate = true;
		invalidate();
	}, [occupiedSlots, dummy, invalidate]);

	return (
		<group name="okp-parking-cars">
			{occupiedSlots.length > 0 && (
				<>
					<instancedMesh ref={shadowRef} args={[geoms.shadow, undefined, occupiedSlots.length]} material={shadowMat} frustumCulled={false} />
					<instancedMesh ref={underbodyRef} args={[geoms.underbody, undefined, occupiedSlots.length]} material={trimMat} frustumCulled={false} />
					<instancedMesh ref={bodyRef} args={[geoms.body, undefined, occupiedSlots.length]} material={bodyMat} frustumCulled={false} />
					<instancedMesh ref={glassRef} args={[geoms.glass, undefined, occupiedSlots.length]} material={glassMat} frustumCulled={false} />
					<instancedMesh ref={roofRef} args={[geoms.roof, undefined, occupiedSlots.length]} material={bodyMat} frustumCulled={false} />
					<instancedMesh ref={tireRef} args={[geoms.tire, undefined, occupiedSlots.length * 4]} material={trimMat} frustumCulled={false} />
					<instancedMesh ref={rimRef} args={[geoms.rim, undefined, occupiedSlots.length * 4]} material={rimMat} frustumCulled={false} />
				</>
			)}
			{selectedSlots.map(({ slot, isActive }) => (
				<AnimatedUserCar
					key={slot.postId}
					slot={slot}
					bounds={layout3D.bounds}
					color={isActive ? FIGMA_COLORS.selectedCar : FIGMA_COLORS.otherCar}
					isActive={isActive}
					lastMoveRequest={lastMoveRequest}
					geoms={geoms}
					coneTex={coneTex}
					shadowTex={shadowTex}
					theme={theme}
					onSelectSpace={onSelectSpace}
					onArrival={onArrival}
				/>
			))}
		</group>
	);
}
