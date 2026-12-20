'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SLOT_LENGTH, SLOT_WIDTH } from './parkingCoordinates';
import { createBeaconBeamTexture } from './parkingGeometry';
import type { Parking3DSlot } from './parkingTypes';
import type { ParkingThemePalette } from './useParkingTheme';

interface ParkingSelectionBeaconProps {
	slot: Parking3DSlot;
	theme: ParkingThemePalette;
}

const PULSE_DURATION_SEC = 2.8;
const PLANE_PAD = 1.45;

const SDF_VERTEX = `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SDF_FRAGMENT = `
uniform float uTime;
uniform float uSettle;
uniform float uIsDark;
uniform vec2 uPlaneSize;
uniform vec2 uHalfSlot;
uniform float uCornerRadius;
uniform vec3 uColor;

varying vec2 vUv;

float sdRoundBox(vec2 p, vec2 b, float r) {
	vec2 q = abs(p) - b + r;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
	vec2 p = (vUv - 0.5) * uPlaneSize;
	float d = sdRoundBox(p, uHalfSlot, uCornerRadius);

	// Razor-sharp SDF border stroke using screen-space derivatives
	float aa = max(fwidth(d), 0.015);
	float strokeWidth = 0.075;
	float border = 1.0 - smoothstep(strokeWidth - aa, strokeWidth + aa, abs(d));

	// Soft outward glow halo around bay perimeter
	float outerGlow = exp(-max(d, 0.0) * 3.1) * step(-0.08, d) * 0.55;

	// Traveling energy trace orbiting around perimeter (active during pulse window)
	float activeAmt = 1.0 - uSettle;
	float angle = atan(p.y, p.x);
	float trace = pow(max(0.0, cos(angle * 2.0 - uTime * 3.8)), 7.0) * activeAmt;
	float traceRing = (1.0 - smoothstep(0.0, 0.14, abs(d))) * trace;

	// Subtle front-to-back radar scan inside the slot during selection
	float scanPos = sin(uTime * 3.1) * uHalfSlot.y * 0.92;
	float scanLine = exp(-pow((p.y - scanPos) * 5.2, 2.0)) * step(d, 0.0) * activeAmt * 0.42;

	// Breath pulse that gently settles to steady highlight
	float pulse = 1.0 + sin(uTime * 5.2) * 0.14 * activeAmt;
	float floorTint = smoothstep(0.0, -0.25, d) * mix(0.06, 0.18, uIsDark);

	float alpha = (border * 0.95 + outerGlow * mix(0.45, 0.9, uIsDark) + traceRing * 0.95 + scanLine + floorTint) * pulse;
	alpha = clamp(alpha, 0.0, 1.0);
	if (alpha < 0.008) discard;

	vec3 hotWhite = vec3(1.0, 0.78, 0.82);
	vec3 col = mix(uColor, hotWhite, clamp(traceRing * 0.78 + scanLine * 0.55 + border * 0.25, 0.0, 0.9));
	gl_FragColor = vec4(col, alpha);
}
`;

export default function ParkingSelectionBeacon({ slot, theme }: ParkingSelectionBeaconProps) {
	const { invalidate } = useThree();
	const pinRef = useRef<THREE.Mesh>(null);
	const beamMatRef = useRef<THREE.MeshBasicMaterial>(null);
	const elapsedRef = useRef(0);

	const planeW = SLOT_WIDTH + PLANE_PAD;
	const planeL = SLOT_LENGTH + PLANE_PAD;

	const beamTex = useMemo(() => createBeaconBeamTexture('#c81032'), []);
	const sdfMaterial = useMemo(
		() =>
			new THREE.ShaderMaterial({
				vertexShader: SDF_VERTEX,
				fragmentShader: SDF_FRAGMENT,
				transparent: true,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
				uniforms: {
					uTime: { value: 0 },
					uSettle: { value: 0 },
					uIsDark: { value: theme.isDark ? 1 : 0 },
					uPlaneSize: { value: new THREE.Vector2(planeW, planeL) },
					uHalfSlot: { value: new THREE.Vector2(SLOT_WIDTH / 2 + 0.06, SLOT_LENGTH / 2 + 0.06) },
					uCornerRadius: { value: 0.22 },
					uColor: { value: new THREE.Color('#c81032') },
				},
			}),
		[planeW, planeL]
	);

	const reducedMotion = useMemo(
		() =>
			typeof window !== 'undefined' &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches,
		[]
	);

	useEffect(() => {
		sdfMaterial.blending = theme.isDark ? THREE.AdditiveBlending : THREE.NormalBlending;
		sdfMaterial.uniforms.uIsDark.value = theme.isDark ? 1 : 0;
		sdfMaterial.needsUpdate = true;
		invalidate();
	}, [theme.isDark, sdfMaterial, invalidate]);

	useEffect(() => {
		return () => {
			beamTex.dispose();
			sdfMaterial.dispose();
		};
	}, [beamTex, sdfMaterial]);

	useEffect(() => {
		elapsedRef.current = reducedMotion ? PULSE_DURATION_SEC : 0;
		invalidate();
	}, [slot.postId, theme.isDark, reducedMotion, invalidate]);

	useFrame((_, delta) => {
		const pin = pinRef.current;
		const beamMat = beamMatRef.current;
		if (!pin || !beamMat) return;

		if (elapsedRef.current < PULSE_DURATION_SEC) {
			elapsedRef.current += Math.min(delta, 0.05);
			const settle = Math.min(1, elapsedRef.current / PULSE_DURATION_SEC);
			const wave = Math.sin(elapsedRef.current * 4.4) * 0.5 + 0.5;

			sdfMaterial.uniforms.uTime.value = elapsedRef.current;
			sdfMaterial.uniforms.uSettle.value = settle;

			pin.position.y = 4.15 + Math.sin(elapsedRef.current * 3.8) * 0.2 * (1 - settle * 0.6);
			pin.rotation.y += Math.min(delta, 0.05) * 2.4;
			beamMat.opacity = (theme.isDark ? 0.44 : 0.26) * (0.72 + wave * 0.28 * (1 - settle * 0.5));

			invalidate();
		} else {
			sdfMaterial.uniforms.uSettle.value = 1;
			pin.position.y = 4.15;
			beamMat.opacity = theme.isDark ? 0.34 : 0.18;
		}
	});

	return (
		<group name={`okp-selection-beacon-${slot.postId}`} position={[slot.x, 0, slot.z]}>
			<mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3} material={sdfMaterial}>
				<planeGeometry args={[planeW, planeL]} />
			</mesh>

			<mesh position={[0, 2.25, 0]}>
				<cylinderGeometry args={[0.14, 0.58, 4.1, 16, 1, true]} />
				<meshBasicMaterial
					ref={beamMatRef}
					map={beamTex}
					transparent
					depthWrite={false}
					side={THREE.DoubleSide}
					blending={THREE.AdditiveBlending}
					opacity={theme.isDark ? 0.34 : 0.18}
				/>
			</mesh>

			<mesh ref={pinRef} position={[0, 4.15, 0]}>
				<octahedronGeometry args={[0.38, 0]} />
				<meshPhysicalMaterial
					color="#ff2644"
					emissive="#c81032"
					emissiveIntensity={theme.isDark ? 1.15 : 0.5}
					roughness={0.18}
					metalness={0.35}
					clearcoat={1}
					clearcoatRoughness={0.1}
				/>
			</mesh>
		</group>
	);
}
