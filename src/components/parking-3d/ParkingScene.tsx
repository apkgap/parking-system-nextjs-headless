'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import type { ParkingSpaceItem } from '@/features/booking/parkingMapUtils';
import ParkingCamera, { type CameraAction } from './ParkingCamera';
import ParkingCars from './ParkingCars';
import ParkingGround from './ParkingGround';
import ParkingLabels from './ParkingLabels';
import ParkingProps from './ParkingProps';
import ParkingSpaces from './ParkingSpaces';
import type { Parking3DLayout, Parking3DPerf, Parking3DSlot } from './parkingTypes';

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
	const { gl, scene } = useThree();

	useEffect(() => {
		onSceneReady?.(scene);
	}, [scene, onSceneReady]);

	useEffect(() => {
		const canvas = gl.domElement;
		const handleLost = (e: Event) => {
			e.preventDefault();
			onContextLost();
		};
		canvas.addEventListener('webglcontextlost', handleLost, false);
		return () => canvas.removeEventListener('webglcontextlost', handleLost);
	}, [gl, onContextLost]);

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
			<color attach="background" args={['#e6edf5']} />
			<hemisphereLight args={['#ffffff', '#b8cbb3', 0.65]} />
			<ambientLight intensity={0.4} />
			<directionalLight position={[22, 42, 26]} intensity={1.15} />
			<directionalLight position={[-18, 22, -16]} intensity={0.38} />

			<ParkingGround layout3D={layout3D} />
			<ParkingProps layout3D={layout3D} />
			<ParkingSpaces
				layout3D={layout3D}
				occupiedSet={occupiedSet}
				assignedCarBySpaceId={assignedCarBySpaceId}
				activeCarIndex={activeCarIndex}
				onSelectSpace={onSelectSpace}
			/>
			<ParkingCars
				layout3D={layout3D}
				occupiedSet={occupiedSet}
				assignedCarBySpaceId={assignedCarBySpaceId}
				activeCarIndex={activeCarIndex}
			/>
			<ParkingLabels
				layout3D={layout3D}
				assignedCarBySpaceId={assignedCarBySpaceId}
				activeCarIndex={activeCarIndex}
			/>
			<ParkingCamera layout3D={layout3D} action={cameraAction} />
		</>
	);
}
