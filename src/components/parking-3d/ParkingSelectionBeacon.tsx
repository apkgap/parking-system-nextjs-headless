'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SLOT_LENGTH, SLOT_WIDTH } from './parkingCoordinates';
import { createBeaconBeamTexture, createGlowBorderTexture } from './parkingGeometry';
import type { Parking3DSlot } from './parkingTypes';
import type { ParkingThemePalette } from './useParkingTheme';

interface ParkingSelectionBeaconProps {
	slot: Parking3DSlot;
	theme: ParkingThemePalette;
}

const PULSE_DURATION_SEC = 2.8;

export default function ParkingSelectionBeacon({ slot, theme }: ParkingSelectionBeaconProps) {
	const { invalidate } = useThree();
	const borderMatRef = useRef<THREE.MeshBasicMaterial>(null);
	const borderMeshRef = useRef<THREE.Mesh>(null);
	const pinRef = useRef<THREE.Mesh>(null);
	const beamMatRef = useRef<THREE.MeshBasicMaterial>(null);
	const elapsedRef = useRef(0);

	const borderTex = useMemo(() => createGlowBorderTexture('#c81032'), []);
	const beamTex = useMemo(() => createBeaconBeamTexture('#c81032'), []);
	const reducedMotion = useMemo(
		() =>
			typeof window !== 'undefined' &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches,
		[]
	);

	useEffect(() => {
		return () => {
			borderTex.dispose();
			beamTex.dispose();
		};
	}, [borderTex, beamTex]);

	useEffect(() => {
		elapsedRef.current = reducedMotion ? PULSE_DURATION_SEC : 0;
		invalidate();
	}, [slot.postId, theme.isDark, reducedMotion, invalidate]);

	useFrame((_, delta) => {
		const bMat = borderMatRef.current;
		const bMesh = borderMeshRef.current;
		const pin = pinRef.current;
		const beamMat = beamMatRef.current;
		if (!bMat || !bMesh || !pin || !beamMat) return;

		if (elapsedRef.current < PULSE_DURATION_SEC) {
			elapsedRef.current += Math.min(delta, 0.05);
			const wave = Math.sin(elapsedRef.current * 5.2) * 0.5 + 0.5;
			const fadeOut = elapsedRef.current / PULSE_DURATION_SEC;
			const intensity = 0.65 + wave * 0.35 * (1 - fadeOut * 0.35);

			bMat.opacity = Math.min(1, theme.beaconOpacity * intensity);
			const s = 1 + wave * 0.045 * (1 - fadeOut);
			bMesh.scale.set(s, s, 1);

			pin.position.y = 3.25 + Math.sin(elapsedRef.current * 4.0) * 0.22;
			pin.rotation.y += Math.min(delta, 0.05) * 2.2;
			beamMat.opacity = (theme.isDark ? 0.42 : 0.26) * (0.75 + wave * 0.25);

			invalidate();
		} else {
			bMat.opacity = theme.beaconOpacity * 0.85;
			bMesh.scale.set(1, 1, 1);
			pin.position.y = 3.25;
			beamMat.opacity = theme.isDark ? 0.34 : 0.2;
		}
	});

	return (
		<group name={`okp-selection-beacon-${slot.postId}`} position={[slot.x, 0, slot.z]}>
			<mesh ref={borderMeshRef} position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
				<planeGeometry args={[SLOT_WIDTH + 0.72, SLOT_LENGTH + 0.72]} />
				<meshBasicMaterial
					ref={borderMatRef}
					map={borderTex}
					transparent
					depthWrite={false}
					blending={THREE.AdditiveBlending}
					opacity={theme.beaconOpacity}
				/>
			</mesh>

			<mesh position={[0, 1.85, 0]}>
				<cylinderGeometry args={[0.16, 0.62, 3.3, 14, 1, true]} />
				<meshBasicMaterial
					ref={beamMatRef}
					map={beamTex}
					transparent
					depthWrite={false}
					side={THREE.DoubleSide}
					blending={THREE.AdditiveBlending}
					opacity={theme.isDark ? 0.34 : 0.2}
				/>
			</mesh>

			<mesh ref={pinRef} position={[0, 3.25, 0]}>
				<octahedronGeometry args={[0.42, 0]} />
				<meshStandardMaterial
					color="#ff2e4c"
					emissive="#c81032"
					emissiveIntensity={theme.isDark ? 1.1 : 0.55}
					roughness={0.25}
					metalness={0.2}
				/>
			</mesh>
		</group>
	);
}
