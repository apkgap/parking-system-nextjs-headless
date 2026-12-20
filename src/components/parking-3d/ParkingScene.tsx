'use client';

import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import type { ParkingSpaceItem } from '@/features/booking/parkingMapUtils';
import ParkingCamera, { type CameraAction } from './ParkingCamera';
import ParkingCars from './ParkingCars';
import ParkingGround from './ParkingGround';
import ParkingLabels from './ParkingLabels';
import ParkingProps from './ParkingProps';
import ParkingSelectionBeacon from './ParkingSelectionBeacon';
import ParkingSpaces from './ParkingSpaces';
import type { Parking3DLayout, Parking3DPerf, Parking3DSlot } from './parkingTypes';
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
	cameraAction: CameraAction | null;
	onSelectSpace: (space: ParkingSpaceItem, slot3D: Parking3DSlot) => void;
	onContextLost: () => void;
	onSceneReady?: (scene: THREE.Scene) => void;
}

export default function ParkingScene({
	layout3D,
	occupiedSet,
	assignedCarBySpaceId,
	activeCarIndex,
	cameraAction,
	onSelectSpace,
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
			<hemisphereLight args={[theme.isDark ? '#8ba4d0' : '#ffffff', theme.isDark ? '#1a1d24' : '#b8cbb3', theme.hemiIntensity]} />
			<ambientLight intensity={theme.ambientIntensity} />
			<directionalLight position={[22, 42, 26]} intensity={theme.keyLightIntensity} />
			<directionalLight position={[-18, 22, -16]} intensity={theme.fillLightIntensity} />

			<ParkingGround layout3D={layout3D} theme={theme} />
			<ParkingProps layout3D={layout3D} />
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
				theme={theme}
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
