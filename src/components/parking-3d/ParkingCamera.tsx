'use client';

import { useEffect, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getOverviewCamera, getSlotFocusCamera } from './parkingCoordinates';
import type { Parking3DLayout, Parking3DSlot } from './parkingTypes';

export interface CameraAction {
	type: 'overview' | 'row-overview' | 'zoom-in' | 'zoom-out' | 'focus';
	slot?: Parking3DSlot;
	approachSign?: 1 | -1;
	seq: number;
}

interface ParkingCameraProps {
	layout3D: Parking3DLayout;
	action: CameraAction | null;
}

export default function ParkingCamera({ layout3D, action }: ParkingCameraProps) {
	const controlsRef = useRef<OrbitControlsImpl | null>(null);
	const { camera, size, invalidate } = useThree();

	const animRef = useRef<{
		active: boolean;
		elapsed: number;
		duration: number;
		mode: 'fly' | 'follow';
		startPos: THREE.Vector3;
		midPos: THREE.Vector3;
		endPos: THREE.Vector3;
		startTarget: THREE.Vector3;
		endTarget: THREE.Vector3;
	}>({
		active: false,
		elapsed: 0,
		duration: 0.9,
		mode: 'fly',
		startPos: new THREE.Vector3(),
		midPos: new THREE.Vector3(),
		endPos: new THREE.Vector3(),
		startTarget: new THREE.Vector3(),
		endTarget: new THREE.Vector3(),
	});

	const tmpDir = useMemo(() => new THREE.Vector3(), []);
	const didMountRef = useRef(false);
	const reducedMotion = useMemo(
		() =>
			typeof window !== 'undefined' &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches,
		[]
	);

	const aspect = size.width / Math.max(size.height, 1);

	const startFlyTo = (
		pos: [number, number, number],
		target: [number, number, number],
		duration = 0.9,
		midPos?: [number, number, number]
	) => {
		const controls = controlsRef.current;
		if (!controls) return;
		if (reducedMotion) {
			camera.position.set(...pos);
			controls.target.set(...target);
			controls.update();
			invalidate();
			return;
		}
		const a = animRef.current;
		a.active = true;
		a.elapsed = 0;
		a.duration = duration;
		a.mode = midPos ? 'follow' : 'fly';
		a.startPos.copy(camera.position);
		if (midPos) {
			a.midPos.set(...midPos);
		} else {
			a.midPos.lerpVectors(a.startPos, a.endPos.set(...pos), 0.5);
		}
		a.endPos.set(...pos);
		a.startTarget.copy(controls.target);
		a.endTarget.set(...target);
		invalidate();
	};

	useEffect(() => {
		const overview = getOverviewCamera(layout3D.bounds, aspect);
		const controls = controlsRef.current;
		if (!controls) return;
		if (!didMountRef.current) {
			didMountRef.current = true;
			if (reducedMotion) {
				camera.position.set(...overview.position);
				controls.target.set(...overview.target);
				controls.update();
				invalidate();
				return;
			}
			// Hero intro sweep: start slightly higher, wider, and angled
			const [ox, oy, oz] = overview.position;
			camera.position.set(ox + oz * 0.42, oy * 1.18, oz * 1.24);
			controls.target.set(overview.target[0], overview.target[1], overview.target[2]);
			controls.update();
			startFlyTo(overview.position, overview.target, 0.95);
			return;
		}
		startFlyTo(overview.position, overview.target, 0.85);
	}, [layout3D.bounds.width, layout3D.bounds.depth]);

	useEffect(() => {
		if (!action || !controlsRef.current) return;
		const controls = controlsRef.current;
		if (action.type === 'overview') {
			const overview = getOverviewCamera(layout3D.bounds, aspect);
			startFlyTo(overview.position, overview.target, 0.85);
		} else if (action.type === 'row-overview' && action.slot) {
			const targetGround = layout3D.grounds.find(
				(g) => action.slot!.z >= g.zMin - 2 && action.slot!.z <= g.zMax + 2
			);
			if (targetGround) {
				const w = Math.min(targetGround.xMax - targetGround.xMin, 32);
				const d = targetGround.zMax - targetGround.zMin + 6;
				const rowCenterZ = (targetGround.zMin + targetGround.zMax) / 2;
				const rowBounds = {
					minX: action.slot.x - w / 2,
					maxX: action.slot.x + w / 2,
					minZ: rowCenterZ - d / 2,
					maxZ: rowCenterZ + d / 2,
					width: w,
					depth: d,
					centerX: action.slot.x,
					centerZ: rowCenterZ,
				};
				const rowCam = getOverviewCamera(rowBounds, aspect);
				const clampedCenterX = THREE.MathUtils.clamp(
					action.slot.x,
					layout3D.bounds.minX + w * 0.35,
					layout3D.bounds.maxX - w * 0.35
				);
				startFlyTo(
					[clampedCenterX, rowCam.position[1] * 0.88, rowCenterZ + rowCam.position[2] * 0.82],
					[clampedCenterX, 0, rowCenterZ],
					0.82
				);
			} else {
				const overview = getOverviewCamera(layout3D.bounds, aspect);
				startFlyTo(overview.position, overview.target, 0.85);
			}
		} else if (action.type === 'focus' && action.slot) {
			const sign: 1 | -1 = action.approachSign ?? 1;
			const focus = getSlotFocusCamera(action.slot, sign);
			// Gentle follow arc biased toward the entry approach lane before settling at 3/4 view
			const mid: [number, number, number] = [
				action.slot.x + sign * 5.6,
				8.2,
				action.slot.z + action.slot.aisleDirection * 11.4,
			];
			startFlyTo(focus.position, focus.target, 1.22, mid);
		} else if (action.type === 'zoom-in' || action.type === 'zoom-out') {
			tmpDir.subVectors(camera.position, controls.target);
			const factor = action.type === 'zoom-in' ? 0.78 : 1.28;
			const nextLen = THREE.MathUtils.clamp(
				tmpDir.length() * factor,
				8,
				Math.max(layout3D.bounds.width, layout3D.bounds.depth) * 1.6 + 20
			);
			tmpDir.normalize().multiplyScalar(nextLen).add(controls.target);
			startFlyTo(
				[tmpDir.x, Math.max(3, tmpDir.y), tmpDir.z],
				[controls.target.x, controls.target.y, controls.target.z],
				0.35
			);
		}
	}, [action?.seq]);

	useFrame((_, delta) => {
		const a = animRef.current;
		const controls = controlsRef.current;
		if (!a.active || !controls) return;
		a.elapsed += Math.min(delta, 0.05);
		const rawT = Math.min(1, a.elapsed / a.duration);
		const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

		if (a.mode === 'follow') {
			// Quadratic Bezier follow arc for smooth automotive camera sweep
			const omt = 1 - t;
			camera.position.set(
				omt * omt * a.startPos.x + 2 * omt * t * a.midPos.x + t * t * a.endPos.x,
				omt * omt * a.startPos.y + 2 * omt * t * a.midPos.y + t * t * a.endPos.y,
				omt * omt * a.startPos.z + 2 * omt * t * a.midPos.z + t * t * a.endPos.z
			);
		} else {
			camera.position.lerpVectors(a.startPos, a.endPos, t);
		}
		controls.target.lerpVectors(a.startTarget, a.endTarget, t);
		controls.update();

		if (rawT >= 1) {
			a.active = false;
		} else {
			invalidate();
		}
	});

	const maxDistance = Math.max(layout3D.bounds.width, layout3D.bounds.depth) * 1.6 + 24;

	return (
		<OrbitControls
			ref={controlsRef}
			makeDefault
			enableDamping
			dampingFactor={0.08}
			minDistance={8}
			maxDistance={maxDistance}
			maxPolarAngle={Math.PI / 2 - 0.14}
			minPolarAngle={0.22}
			onStart={() => {
				animRef.current.active = false;
			}}
			onChange={() => invalidate()}
		/>
	);
}
