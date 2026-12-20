'use client';

import { useEffect, useMemo, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getOverviewCamera, getSlotFocusCamera } from './parkingCoordinates';
import type { Parking3DLayout, Parking3DSlot } from './parkingTypes';

export interface CameraAction {
	type: 'overview' | 'zoom-in' | 'zoom-out' | 'focus';
	slot?: Parking3DSlot;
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
		startPos: THREE.Vector3;
		endPos: THREE.Vector3;
		startTarget: THREE.Vector3;
		endTarget: THREE.Vector3;
	}>({
		active: false,
		elapsed: 0,
		duration: 0.9,
		startPos: new THREE.Vector3(),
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

	const startFlyTo = (pos: [number, number, number], target: [number, number, number], duration = 0.9) => {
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
		a.startPos.copy(camera.position);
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
			animRef.current.active = false;
			camera.position.set(...overview.position);
			controls.target.set(...overview.target);
			controls.update();
			invalidate();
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
		} else if (action.type === 'focus' && action.slot) {
			const focus = getSlotFocusCamera(action.slot);
			startFlyTo(focus.position, focus.target, 0.95);
		} else if (action.type === 'zoom-in' || action.type === 'zoom-out') {
			tmpDir.subVectors(camera.position, controls.target);
			const factor = action.type === 'zoom-in' ? 0.78 : 1.28;
			const nextLen = THREE.MathUtils.clamp(tmpDir.length() * factor, 8, Math.max(layout3D.bounds.width, layout3D.bounds.depth) * 1.6 + 20);
			tmpDir.normalize().multiplyScalar(nextLen).add(controls.target);
			startFlyTo([tmpDir.x, Math.max(3, tmpDir.y), tmpDir.z], [controls.target.x, controls.target.y, controls.target.z], 0.35);
		}
	}, [action?.seq]);

	useFrame((_, delta) => {
		const a = animRef.current;
		const controls = controlsRef.current;
		if (!a.active || !controls) return;
		a.elapsed += Math.min(delta, 0.05);
		const rawT = Math.min(1, a.elapsed / a.duration);
		const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
		camera.position.lerpVectors(a.startPos, a.endPos, t);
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
