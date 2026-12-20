'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface ParkingGuidePathProps {
	curve: THREE.CatmullRomCurve3;
	entryDurationSec: number;
	isDark: boolean;
	slotKey: number;
}

const RIBBON_HALF_WIDTH = 0.72;
const RIBBON_SEGMENTS = 48;
const RIBBON_END_T = 0.84;
const RIBBON_Y = 0.038;
const FADE_AFTER_SEC = 0.85;

function buildRibbonGeometry(curve: THREE.CatmullRomCurve3, lengthScale = 1): THREE.BufferGeometry {
	const count = RIBBON_SEGMENTS + 1;
	const positions = new Float32Array(count * 2 * 3);
	const uvs = new Float32Array(count * 2 * 2);
	const indices: number[] = [];

	const p = new THREE.Vector3();
	const tan = new THREE.Vector3();
	const right = new THREE.Vector3();
	const up = new THREE.Vector3(0, 1, 0);

	for (let i = 0; i < count; i++) {
		const frac = i / RIBBON_SEGMENTS;
		const t = frac * RIBBON_END_T;
		curve.getPointAt(t, p);
		curve.getTangentAt(Math.min(0.999, Math.max(0.001, t)), tan);
		tan.y = 0;
		tan.normalize();
		right.crossVectors(up, tan).normalize();

		const vIdx = i * 2 * 3;
		positions[vIdx] = p.x - right.x * RIBBON_HALF_WIDTH;
		positions[vIdx + 1] = RIBBON_Y;
		positions[vIdx + 2] = p.z - right.z * RIBBON_HALF_WIDTH;

		positions[vIdx + 3] = p.x + right.x * RIBBON_HALF_WIDTH;
		positions[vIdx + 4] = RIBBON_Y;
		positions[vIdx + 5] = p.z + right.z * RIBBON_HALF_WIDTH;

		const uvIdx = i * 2 * 2;
		uvs[uvIdx] = frac * lengthScale;
		uvs[uvIdx + 1] = 0;
		uvs[uvIdx + 2] = frac * lengthScale;
		uvs[uvIdx + 3] = 1;

		if (i < RIBBON_SEGMENTS) {
			const a = i * 2;
			const b = a + 1;
			const c = a + 2;
			const d = a + 3;
			indices.push(a, c, b, b, c, d);
		}
	}

	const geom = new THREE.BufferGeometry();
	geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
	geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
	geom.setIndex(indices);
	return geom;
}

const VERTEX_SHADER = `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAGMENT_SHADER = `
uniform float uTime;
uniform float uProgress;
uniform float uFade;
uniform float uIsDark;
uniform vec3 uColor;
uniform float uLengthUv;

varying vec2 vUv;

void main() {
	float along = vUv.x / max(uLengthUv, 0.001);
	float side = abs(vUv.y - 0.5) * 2.0;

	// Soft ribbon body and edge rails
	float edgeMask = 1.0 - smoothstep(0.68, 1.0, side);
	float rails = smoothstep(0.56, 0.72, side) * (1.0 - smoothstep(0.76, 0.94, side));

	// Directional scrolling chevron arrows pointing toward the slot
	float chevronCoord = fract(vUv.x * 1.45 - uTime * 2.6 + side * 0.42);
	float chevron = smoothstep(0.18, 0.34, chevronCoord) * (1.0 - smoothstep(0.46, 0.62, chevronCoord));
	chevron *= (1.0 - smoothstep(0.48, 0.84, side));

	// Fade behind head progress and at ribbon ends
	float endFade = smoothstep(0.0, 0.09, along) * (1.0 - smoothstep(0.86, 1.0, along));
	float leadGlow = exp(-pow((along - uProgress) * 6.5, 2.0)) * 0.9;

	float baseFill = 0.24 * edgeMask;
	float intensity = baseFill + rails * 0.82 + chevron * 0.95 + leadGlow * edgeMask;
	float alpha = intensity * endFade * uFade * mix(0.68, 0.92, uIsDark);

	if (alpha < 0.008) discard;

	vec3 hotTint = vec3(1.0, 0.72, 0.78);
	vec3 col = mix(uColor, hotTint, clamp(chevron * 0.65 + leadGlow * 0.5 + rails * 0.2, 0.0, 0.85));
	gl_FragColor = vec4(col, alpha);
}
`;

export default function ParkingGuidePath({
	curve,
	entryDurationSec,
	isDark,
	slotKey,
}: ParkingGuidePathProps) {
	const { invalidate } = useThree();
	const elapsedRef = useRef(0);

	const curveLength = useMemo(() => curve.getLength(), [curve]);
	const lengthUv = useMemo(() => Math.max(2, curveLength * 0.42), [curveLength]);

	const geometry = useMemo(() => buildRibbonGeometry(curve, lengthUv), [curve, lengthUv]);

	const material = useMemo(
		() =>
			new THREE.ShaderMaterial({
				vertexShader: VERTEX_SHADER,
				fragmentShader: FRAGMENT_SHADER,
				transparent: true,
				depthWrite: false,
				side: THREE.DoubleSide,
				blending: THREE.AdditiveBlending,
				uniforms: {
					uTime: { value: 0 },
					uProgress: { value: 0 },
					uFade: { value: 1 },
					uIsDark: { value: isDark ? 1 : 0 },
					uColor: { value: new THREE.Color('#c81032') },
					uLengthUv: { value: lengthUv },
				},
			}),
		[lengthUv]
	);

	const reducedMotion = useMemo(
		() =>
			typeof window !== 'undefined' &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches,
		[]
	);

	useEffect(() => {
		material.blending = isDark ? THREE.AdditiveBlending : THREE.NormalBlending;
		material.uniforms.uIsDark.value = isDark ? 1 : 0;
		material.needsUpdate = true;
		invalidate();
	}, [isDark, material, invalidate]);

	useEffect(() => {
		return () => {
			geometry.dispose();
			material.dispose();
		};
	}, [geometry, material]);

	useEffect(() => {
		elapsedRef.current = reducedMotion ? entryDurationSec + FADE_AFTER_SEC : 0;
		invalidate();
	}, [slotKey, reducedMotion, entryDurationSec, invalidate]);

	useFrame((_, delta) => {
		const totalDur = entryDurationSec + FADE_AFTER_SEC;
		if (elapsedRef.current >= totalDur) {
			material.uniforms.uFade.value = 0;
			return;
		}
		elapsedRef.current += Math.min(delta, 0.05);
		const t = elapsedRef.current;
		const moveRaw = Math.min(1, t / entryDurationSec);
		const eased = 1 - Math.pow(1 - moveRaw, 3);
		const fade = t <= entryDurationSec ? 1 : Math.max(0, 1 - (t - entryDurationSec) / FADE_AFTER_SEC);

		material.uniforms.uTime.value = t;
		material.uniforms.uProgress.value = eased;
		material.uniforms.uFade.value = fade * fade;

		if (fade > 0.004) {
			invalidate();
		}
	});

	if (reducedMotion) return null;

	return <mesh name={`okp-guide-path-${slotKey}`} geometry={geometry} material={material} renderOrder={2} />;
}
