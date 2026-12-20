'use client';

import { useEffect, useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import type { ParkingSpaceItem } from '@/features/booking/parkingMapUtils';
import ParkingArchitecture from './ParkingArchitecture';
import ParkingCamera, { type CameraAction } from './ParkingCamera';
import ParkingCars from './ParkingCars';
import ParkingGround from './ParkingGround';
import ParkingLabels from './ParkingLabels';
import ParkingProps from './ParkingProps';
import ParkingSelectionBeacon from './ParkingSelectionBeacon';
import ParkingSpaces from './ParkingSpaces';
import type { Parking3DLayout, Parking3DPerf, Parking3DSlot, Parking3DSpaceEvent } from './parkingTypes';
import { useParkingTheme } from './useParkingTheme';

declare global {
	interface Window {
		__okp3dPerf?: Parking3DPerf;
	}
}

interface ParkingSceneProps {
	layout3D: Parking3DLayout;
	occupiedSet: Set<number>;
	assignedCarBySpaceId: Map<number, number>;
	activeCarIndex: number;
	lastMoveRequest?: Parking3DSpaceEvent | null;
	cameraAction: CameraAction | null;
	onSelectSpace: (space: ParkingSpaceItem, slot3D: Parking3DSlot) => void;
	onArrival?: (spaceId: number) => void;
	onContextLost: () => void;
	onSceneReady?: (scene: THREE.Scene) => void;
}

export default function ParkingScene({
	layout3D,
	occupiedSet,
	assignedCarBySpaceId,
	activeCarIndex,
	lastMoveRequest,
	cameraAction,
	onSelectSpace,
	onArrival,
	onContextLost,
	onSceneReady,
}: ParkingSceneProps) {
	const { gl, scene, invalidate } = useThree();
	const theme = useParkingTheme();

	useEffect(() => {
		onSceneReady?.(scene);
	}, [scene, onSceneReady]);

	useEffect(() => {
		invalidate();
	}, [theme.isDark, invalidate]);

	useEffect(() => {
		const canvas = gl.domElement;
		const handleLost = (e: Event) => {
			e.preventDefault();
			onContextLost();
		};
		canvas.addEventListener('webglcontextlost', handleLost, false);
		return () => canvas.removeEventListener('webglcontextlost', handleLost);
	}, [gl, onContextLost]);

	const activeSelectedSlots = useMemo(
		() =>
			layout3D.slots.filter(
				(s) => assignedCarBySpaceId.get(s.postId) === activeCarIndex && !occupiedSet.has(s.postId)
			),
		[layout3D.slots, assignedCarBySpaceId, activeCarIndex, occupiedSet]
	);

	const fogRange = useMemo<[number, number]>(() => {
		const maxDim = Math.max(layout3D.bounds.width, layout3D.bounds.depth, 36);
		return [maxDim * 1.15, maxDim * 2.55];
	}, [layout3D.bounds.width, layout3D.bounds.depth]);

	useEffect(() => {
		const info = gl.info;
		const occupiedCount = layout3D.slots.filter((s) => occupiedSet.has(s.postId)).length;
		const selectedCount = layout3D.slots.filter((s) => assignedCarBySpaceId.has(s.postId)).length;
		window.__okp3dPerf = {
			drawCalls: info.render.calls,
			triangles: info.render.triangles,
			geometries: info.memory.geometries,
			textures: info.memory.textures,
			slotsCount: layout3D.slots.length,
			occupiedCarsCount: occupiedCount,
			selectedCarsCount: selectedCount,
		};
	});

	return (
		<>
			<color attach="background" args={[theme.bg]} />
			<fog attach="fog" args={[theme.fog, fogRange[0], fogRange[1]]} />

			{/* Baked once per theme via frames={1} for showroom automotive reflections without HDR assets */}
			<Environment key={theme.isDark ? 'env-dark' : 'env-light'} resolution={128} frames={1}>
				<Lightformer
					form="rect"
					intensity={theme.isDark ? 2.4 : 1.15}
					position={[0, 12, 0]}
					rotation={[Math.PI / 2, 0, 0]}
					scale={[26, 8, 1]}
					color={theme.isDark ? '#e2e8f0' : '#f1f5f9'}
				/>
				<Lightformer
					form="rect"
					intensity={theme.isDark ? 1.8 : 0.78}
					position={[12, 5, 8]}
					rotation={[0, -Math.PI / 3, 0]}
					scale={[14, 3.5, 1]}
					color={theme.isDark ? '#ffffff' : '#e2e8f0'}
				/>
				<Lightformer
					form="rect"
					intensity={theme.isDark ? 1.35 : 0.62}
					position={[-12, 4, -8]}
					rotation={[0, Math.PI / 3, 0]}
					scale={[14, 3, 1]}
					color={theme.isDark ? '#93c5fd' : '#cbd5e1'}
				/>
				<Lightformer
					form="ring"
					intensity={theme.isDark ? 1.1 : 0.22}
					position={[0, 2, -14]}
					scale={[10, 10, 1]}
					color="#c81032"
				/>
			</Environment>

			<hemisphereLight
				args={[
					theme.isDark ? '#9ab0d9' : '#ffffff',
					theme.isDark ? '#1a1d24' : '#b8cbb3',
					theme.hemiIntensity,
				]}
			/>
			<ambientLight intensity={theme.ambientIntensity} />
			<directionalLight position={[22, 42, 26]} intensity={theme.keyLightIntensity} />
			<directionalLight position={[-18, 22, -16]} intensity={theme.fillLightIntensity} />

			<ParkingGround layout3D={layout3D} theme={theme} />
			<ParkingArchitecture layout3D={layout3D} theme={theme} />
			<ParkingProps layout3D={layout3D} theme={theme} />
			<ParkingSpaces
				layout3D={layout3D}
				occupiedSet={occupiedSet}
				assignedCarBySpaceId={assignedCarBySpaceId}
				activeCarIndex={activeCarIndex}
				theme={theme}
				onSelectSpace={onSelectSpace}
			/>
			<ParkingCars
				layout3D={layout3D}
				occupiedSet={occupiedSet}
				assignedCarBySpaceId={assignedCarBySpaceId}
				activeCarIndex={activeCarIndex}
				lastMoveRequest={lastMoveRequest}
				theme={theme}
				onSelectSpace={onSelectSpace}
				onArrival={onArrival}
			/>
			<ParkingLabels
				layout3D={layout3D}
				assignedCarBySpaceId={assignedCarBySpaceId}
				activeCarIndex={activeCarIndex}
				theme={theme}
			/>
			{activeSelectedSlots.map((slot) => (
				<ParkingSelectionBeacon key={slot.postId} slot={slot} theme={theme} />
			))}
			<ParkingCamera layout3D={layout3D} action={cameraAction} />
		</>
	);
}
