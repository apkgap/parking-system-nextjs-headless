'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Parking3DLayout } from './parkingTypes';
import type { ParkingThemePalette } from './useParkingTheme';

interface ParkingPropsProps {
	layout3D: Parking3DLayout;
	theme: ParkingThemePalette;
}

function createRowBadgeTexture(label: string): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 160;
	canvas.height = 80;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.fillStyle = '#0f2d52';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.fillStyle = '#c81032';
		ctx.fillRect(0, 0, 14, canvas.height);
		ctx.fillStyle = '#ffffff';
		ctx.font = 'bold 34px Inter, Arial, sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(label, canvas.width / 2 + 6, canvas.height / 2);
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.needsUpdate = true;
	return tex;
}

export default function ParkingProps({ layout3D, theme }: ParkingPropsProps) {
	const wheelStopRef = useRef<THREE.InstancedMesh>(null);
	const trunkRef = useRef<THREE.InstancedMesh>(null);
	const canopyRef = useRef<THREE.InstancedMesh>(null);

	const dummy = useMemo(() => new THREE.Object3D(), []);

	const wheelStopGeom = useMemo(() => new THREE.BoxGeometry(1.55, 0.14, 0.22), []);
	const wheelStopMat = useMemo(
		() => new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 }),
		[]
	);
	const trunkGeom = useMemo(() => new THREE.CylinderGeometry(0.18, 0.24, 1.5, 7), []);
	const trunkMat = useMemo(
		() => new THREE.MeshStandardMaterial({ color: '#6b5040', roughness: 0.95 }),
		[]
	);
	const canopyGeom = useMemo(() => new THREE.IcosahedronGeometry(1.35, 0), []);
	const canopyMat = useMemo(
		() => new THREE.MeshStandardMaterial({ color: '#4f8a57', roughness: 0.88, flatShading: true }),
		[]
	);

	useEffect(() => {
		wheelStopMat.color.set(theme.isDark ? '#334155' : '#475569');
		canopyMat.color.set(theme.isDark ? '#274d35' : '#4f8a57');
	}, [theme.isDark, wheelStopMat, canopyMat]);

	const treePositions = useMemo(() => {
		const pts: Array<{ x: number; z: number; scale: number }> = [];
		const { minX, maxX, minZ, maxZ } = layout3D.bounds;
		const step = 12;
		for (let x = minX - 2; x <= maxX + 2; x += step) {
			pts.push({ x, z: minZ - 4.2, scale: 0.9 + (Math.abs(Math.sin(x)) * 0.35) });
			pts.push({ x: x + 4, z: maxZ + 4.2, scale: 0.85 + (Math.abs(Math.cos(x)) * 0.35) });
		}
		for (let z = minZ; z <= maxZ; z += 11) {
			pts.push({ x: minX - 4.6, z, scale: 0.95 });
			pts.push({ x: maxX + 4.6, z, scale: 1.0 });
		}
		return pts;
	}, [layout3D.bounds]);

	const rowSigns = useMemo(() => {
		return layout3D.grounds.map((g) => ({
			id: g.id,
			x: g.xMin - 0.9,
			z: (g.zMin + g.zMax) / 2,
			texture: createRowBadgeTexture(g.label),
		}));
	}, [layout3D.grounds]);

	useEffect(() => {
		return () => {
			wheelStopGeom.dispose();
			wheelStopMat.dispose();
			trunkGeom.dispose();
			trunkMat.dispose();
			canopyGeom.dispose();
			canopyMat.dispose();
			rowSigns.forEach((s) => s.texture.dispose());
		};
	}, [
		wheelStopGeom,
		wheelStopMat,
		trunkGeom,
		trunkMat,
		canopyGeom,
		canopyMat,
		rowSigns,
	]);

	useEffect(() => {
		if (!wheelStopRef.current) return;
		layout3D.slots.forEach((slot, i) => {
			const backZ = slot.z - slot.aisleDirection * 1.75;
			dummy.position.set(slot.x, 0.14, backZ);
			dummy.rotation.set(0, 0, 0);
			dummy.scale.set(1, 1, 1);
			dummy.updateMatrix();
			wheelStopRef.current?.setMatrixAt(i, dummy.matrix);
		});
		wheelStopRef.current.instanceMatrix.needsUpdate = true;
	}, [layout3D.slots, dummy]);

	useEffect(() => {
		if (!trunkRef.current || !canopyRef.current) return;
		treePositions.forEach((t, i) => {
			dummy.position.set(t.x, 0.65 * t.scale, t.z);
			dummy.rotation.set(0, 0, 0);
			dummy.scale.setScalar(t.scale);
			dummy.updateMatrix();
			trunkRef.current?.setMatrixAt(i, dummy.matrix);

			dummy.position.set(t.x, 2.15 * t.scale, t.z);
			dummy.rotation.set(0, i * 0.7, 0);
			dummy.scale.set(t.scale, t.scale * 1.08, t.scale);
			dummy.updateMatrix();
			canopyRef.current?.setMatrixAt(i, dummy.matrix);
		});
		trunkRef.current.instanceMatrix.needsUpdate = true;
		canopyRef.current.instanceMatrix.needsUpdate = true;
	}, [treePositions, dummy]);

	const gateX = layout3D.bounds.minX - 1.6;
	const gateZ = layout3D.bounds.maxZ - 2.0;

	return (
		<group name="okp-parking-props">
			{layout3D.slots.length > 0 && (
				<instancedMesh
					ref={wheelStopRef}
					args={[wheelStopGeom, undefined, layout3D.slots.length]}
					material={wheelStopMat}
					frustumCulled={false}
				/>
			)}

			{treePositions.length > 0 && (
				<>
					<instancedMesh
						ref={trunkRef}
						args={[trunkGeom, undefined, treePositions.length]}
						material={trunkMat}
						frustumCulled={false}
					/>
					<instancedMesh
						ref={canopyRef}
						args={[canopyGeom, undefined, treePositions.length]}
						material={canopyMat}
						frustumCulled={false}
					/>
				</>
			)}

			{rowSigns.map((sign) => (
				<group key={sign.id} position={[sign.x, 0, sign.z]}>
					<mesh position={[0, 1.45, 0]}>
						<cylinderGeometry args={[0.08, 0.1, 2.9, 8]} />
						<meshStandardMaterial color="#0f2d52" roughness={0.6} />
					</mesh>
					<mesh position={[0, 2.85, 0]}>
						<boxGeometry args={[2.1, 1.05, 0.18]} />
						<meshStandardMaterial map={sign.texture} roughness={0.45} />
					</mesh>
				</group>
			))}

			<group name="okp-entry-booth" position={[gateX, 0, gateZ]}>
				<mesh position={[0, 1.35, 0]}>
					<boxGeometry args={[2.2, 2.7, 2.2]} />
					<meshStandardMaterial color={theme.isDark ? '#cbd5e1' : '#e2e8f0'} roughness={0.68} />
				</mesh>
				<mesh position={[0, 2.85, 0]}>
					<boxGeometry args={[2.65, 0.34, 2.65]} />
					<meshStandardMaterial color="#c81032" roughness={0.45} />
				</mesh>
				<mesh position={[0.0, 1.55, 1.12]}>
					<boxGeometry args={[1.55, 0.85, 0.08]} />
					<meshStandardMaterial color="#334155" roughness={0.25} metalness={0.35} />
				</mesh>
				<mesh position={[1.4, 0.55, 0]}>
					<boxGeometry args={[0.45, 1.1, 0.45]} />
					<meshStandardMaterial color="#0f2d52" roughness={0.5} />
				</mesh>
				<mesh position={[3.2, 0.95, 0]}>
					<boxGeometry args={[3.4, 0.12, 0.14]} />
					<meshStandardMaterial color="#f8fafc" roughness={0.4} />
				</mesh>
				<mesh position={[2.2, 0.95, 0.01]}>
					<boxGeometry args={[0.7, 0.13, 0.15]} />
					<meshBasicMaterial color="#c81032" />
				</mesh>
				<mesh position={[3.7, 0.95, 0.01]}>
					<boxGeometry args={[0.7, 0.13, 0.15]} />
					<meshBasicMaterial color="#c81032" />
				</mesh>
			</group>
		</group>
	);
}
