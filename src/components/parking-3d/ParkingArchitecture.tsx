'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SLOT_LENGTH, SLOT_WIDTH } from './parkingCoordinates';
import type { Parking3DLayout, Parking3DSlot } from './parkingTypes';
import type { ParkingThemePalette } from './useParkingTheme';

interface ParkingArchitectureProps {
	layout3D: Parking3DLayout;
	theme: ParkingThemePalette;
}

const NOOP_RAYCAST = () => null;

function createLightPoolTexture(): THREE.CanvasTexture {
	const size = 128;
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.clearRect(0, 0, size, size);
		const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
		grad.addColorStop(0, 'rgba(254, 243, 199, 0.72)');
		grad.addColorStop(0.38, 'rgba(254, 243, 199, 0.32)');
		grad.addColorStop(0.72, 'rgba(254, 243, 199, 0.08)');
		grad.addColorStop(1, 'rgba(254, 243, 199, 0)');
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, size, size);
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.needsUpdate = true;
	return tex;
}

interface CanopySegment {
	centerX: number;
	centerZ: number;
	width: number;
	depth: number;
	tiltX: number;
	aisleDir: 1 | -1;
	columnXs: number[];
	backZ: number;
}

interface LightPolePlacement {
	x: number;
	z: number;
	yaw: number;
	poolX: number;
	poolZ: number;
}

interface FenceSegment {
	x: number;
	z: number;
	length: number;
	rotY: number;
}

export default function ParkingArchitecture({ layout3D, theme }: ParkingArchitectureProps) {
	const { invalidate } = useThree();
	const dummy = useMemo(() => new THREE.Object3D(), []);

	// Shared InstancedMesh refs
	const canopyColRef = useRef<THREE.InstancedMesh>(null);
	const canopyArmRef = useRef<THREE.InstancedMesh>(null);
	const canopyPanelRef = useRef<THREE.InstancedMesh>(null);
	const canopyRailRef = useRef<THREE.InstancedMesh>(null);

	const poleMastRef = useRef<THREE.InstancedMesh>(null);
	const poleArmRef = useRef<THREE.InstancedMesh>(null);
	const poleHeadRef = useRef<THREE.InstancedMesh>(null);
	const polePoolRef = useRef<THREE.InstancedMesh>(null);

	const fencePlinthRef = useRef<THREE.InstancedMesh>(null);
	const fenceRailRef = useRef<THREE.InstancedMesh>(null);
	const fencePostRef = useRef<THREE.InstancedMesh>(null);

	// Shared geometries (unit boxes/planes scaled per instance)
	const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
	const cylPole = useMemo(() => new THREE.CylinderGeometry(0.065, 0.095, 1, 8), []);
	const poolPlane = useMemo(() => {
		const g = new THREE.PlaneGeometry(1, 1);
		g.rotateX(-Math.PI / 2);
		return g;
	}, []);

	const poolTex = useMemo(() => createLightPoolTexture(), []);

	// Stable materials mutated via useEffect on theme changes (prevents InstancedMesh matrix reset!)
	const steelMat = useMemo(
		() => new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55, metalness: 0.52 }),
		[]
	);
	const canopyPanelMat = useMemo(
		() =>
			new THREE.MeshPhysicalMaterial({
				color: '#334155',
				transparent: true,
				opacity: 0.24,
				roughness: 0.25,
				metalness: 0.35,
				depthWrite: false,
				side: THREE.DoubleSide,
			}),
		[]
	);
	const railMat = useMemo(
		() => new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45, metalness: 0.62 }),
		[]
	);
	const lampHeadMat = useMemo(
		() =>
			new THREE.MeshBasicMaterial({
				color: '#cbd5e1',
			}),
		[]
	);
	const lightPoolMat = useMemo(
		() =>
			new THREE.MeshBasicMaterial({
				map: poolTex,
				transparent: true,
				opacity: 0,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
			}),
		[poolTex]
	);
	const plinthMat = useMemo(
		() => new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.9, metalness: 0.02 }),
		[]
	);

	useEffect(() => {
		steelMat.color.set(theme.isDark ? '#1e293b' : '#3b4a5e');
		canopyPanelMat.color.set(theme.isDark ? '#1e3a5f' : '#334155');
		canopyPanelMat.opacity = theme.isDark ? 0.2 : 0.22;
		railMat.color.set(theme.isDark ? '#475569' : '#64748b');
		lampHeadMat.color.set(theme.isDark ? '#fef3c7' : '#cbd5e1');
		lightPoolMat.opacity = theme.isDark ? 0.42 : 0;
		plinthMat.color.set(theme.isDark ? '#334155' : '#8b98a8');
		invalidate();
	}, [theme.isDark, steelMat, canopyPanelMat, railMat, lampHeadMat, lightPoolMat, plinthMat, invalidate]);

	useEffect(() => {
		return () => {
			unitBox.dispose();
			cylPole.dispose();
			poolPlane.dispose();
			poolTex.dispose();
			steelMat.dispose();
			canopyPanelMat.dispose();
			railMat.dispose();
			lampHeadMat.dispose();
			lightPoolMat.dispose();
			plinthMat.dispose();
		};
	}, [unitBox, cylPole, poolPlane, poolTex, steelMat, canopyPanelMat, railMat, lampHeadMat, lightPoolMat, plinthMat]);

	// 1. Compute translucent solar-louver canopy segments strictly per real row (never blocks aisles)
	const canopies = useMemo<CanopySegment[]>(() => {
		const byRow = new Map<number, Parking3DSlot[]>();
		layout3D.slots.forEach((s) => {
			const arr = byRow.get(s.rowY) || [];
			arr.push(s);
			byRow.set(s.rowY, arr);
		});

		const list: CanopySegment[] = [];
		byRow.forEach((slots) => {
			if (slots.length === 0) return;
			const minX = Math.min(...slots.map((s) => s.x));
			const maxX = Math.max(...slots.map((s) => s.x));
			const rowZ = slots[0].z;
			const aisleDir = slots[0].aisleDirection;
			const width = maxX - minX + SLOT_WIDTH + 0.5;
			// Covers back 72% of bay so slot code labels near aisle stay completely unobstructed
			const depth = 3.95;
			const backZ = rowZ - aisleDir * (SLOT_LENGTH / 2 + 0.24);
			const centerZ = backZ + aisleDir * (depth / 2 - 0.14);
			const tiltX = aisleDir * -0.07;

			const columnXs: number[] = [];
			const stepCount = Math.max(2, Math.round(width / 11));
			for (let i = 0; i <= stepCount; i++) {
				columnXs.push(minX - SLOT_WIDTH / 2 + ((maxX - minX + SLOT_WIDTH) * i) / stepCount);
			}

			list.push({
				centerX: (minX + maxX) / 2,
				centerZ,
				width,
				depth,
				tiltX,
				aisleDir,
				columnXs,
				backZ,
			});
		});
		return list;
	}, [layout3D.slots]);

	const totalCanopyCols = useMemo(
		() => canopies.reduce((sum, c) => sum + c.columnXs.length, 0),
		[canopies]
	);

	// 2. Compute smart LED light pole positions on road shoulders & perimeter curbs (never in aisles/bays/signs)
	const poles = useMemo<LightPolePlacement[]>(() => {
		const pts: LightPolePlacement[] = [];
		layout3D.grounds.forEach((g) => {
			const midZ = (g.zMin + g.zMax) / 2;
			const topZ = g.zMin + 0.35;
			const botZ = g.zMax - 0.35;
			const leftX = g.xMin + 0.72;
			const rightX = g.xMax - 0.72;

			// Flanking curb poles angled inward onto outer lanes (spaced clear of row badge at xMin - 0.9)
			const zLeft = g.zMin + (g.zMax - g.zMin) * 0.28;
			const zRight = g.zMax - (g.zMax - g.zMin) * 0.28;
			pts.push({ x: leftX, z: zLeft, yaw: Math.PI / 2, poolX: leftX + 2.4, poolZ: zLeft });
			pts.push({ x: rightX, z: zRight, yaw: -Math.PI / 2, poolX: rightX - 2.4, poolZ: zRight });

			// Perimeter edge poles along top & bottom curbs pointing inward
			const span = g.xMax - g.xMin - 4;
			const count = Math.max(2, Math.floor(span / 16));
			for (let i = 0; i <= count; i++) {
				const px = g.xMin + 2 + (span * i) / count;
				pts.push({ x: px, z: topZ, yaw: 0, poolX: px, poolZ: topZ + 2.4 });
				if (Math.abs(botZ - midZ) > 2) {
					pts.push({ x: px, z: botZ, yaw: Math.PI, poolX: px, poolZ: botZ - 2.4 });
				}
			}
		});
		return pts;
	}, [layout3D.grounds]);

	// 3. Compute perimeter fence segments with clean opening around okp-entry-booth
	const { fenceSegments, fencePosts } = useMemo(() => {
		const { minX, maxX, minZ, maxZ } = layout3D.bounds;
		const fxMin = minX - 2.35;
		const fxMax = maxX + 2.35;
		const fzMin = minZ - 2.35;
		const fzMax = maxZ + 2.35;

		const gateZ = maxZ - 2.0;
		const gateGapMin = gateZ - 4.2;
		const gateGapMax = gateZ + 2.8;

		const segs: FenceSegment[] = [];
		const posts: Array<{ x: number; z: number }> = [];

		const addRun = (x1: number, z1: number, x2: number, z2: number) => {
			const dx = x2 - x1;
			const dz = z2 - z1;
			const len = Math.hypot(dx, dz);
			if (len < 1.2) return;
			const rotY = Math.atan2(dx, dz);
			segs.push({ x: (x1 + x2) / 2, z: (z1 + z2) / 2, length: len, rotY });

			const count = Math.max(1, Math.round(len / 5.5));
			for (let i = 0; i <= count; i++) {
				const t = i / count;
				posts.push({ x: x1 + dx * t, z: z1 + dz * t });
			}
		};

		// North, East, South (leaving driveway apron near entry booth corner), West split around gate
		addRun(fxMin, fzMin, fxMax, fzMin);
		addRun(fxMax, fzMin, fxMax, fzMax);
		addRun(fxMin + 5.8, fzMax, fxMax, fzMax);
		addRun(fxMin, fzMin, fxMin, Math.max(fzMin, gateGapMin));
		if (gateGapMax < fzMax - 0.5) {
			addRun(fxMin, gateGapMax, fxMin, fzMax);
		}

		return { fenceSegments: segs, fencePosts: posts };
	}, [layout3D.bounds]);

	// Populate Canopy InstancedMeshes
	useEffect(() => {
		if (!canopyColRef.current || !canopyArmRef.current || !canopyPanelRef.current || !canopyRailRef.current) return;
		let colIdx = 0;
		canopies.forEach((c, segIdx) => {
			c.columnXs.forEach((cx) => {
				dummy.position.set(cx, 1.72, c.backZ);
				dummy.rotation.set(0, 0, 0);
				dummy.scale.set(0.16, 3.44, 0.16);
				dummy.updateMatrix();
				canopyColRef.current?.setMatrixAt(colIdx, dummy.matrix);

				const armZ = c.backZ + c.aisleDir * (c.depth / 2 - 0.16);
				dummy.position.set(cx, 3.44, armZ);
				dummy.rotation.set(c.tiltX, 0, 0);
				dummy.scale.set(0.11, 0.12, c.depth);
				dummy.updateMatrix();
				canopyArmRef.current?.setMatrixAt(colIdx, dummy.matrix);
				colIdx += 1;
			});

			// Translucent solar/polycarbonate canopy deck
			dummy.position.set(c.centerX, 3.5, c.centerZ);
			dummy.rotation.set(c.tiltX, 0, 0);
			dummy.scale.set(c.width, 0.04, c.depth);
			dummy.updateMatrix();
			canopyPanelRef.current?.setMatrixAt(segIdx, dummy.matrix);

			// Front & back aluminum fascia rails (2 per canopy segment)
			const frontEdgeZ = c.centerZ + c.aisleDir * (c.depth / 2);
			const backEdgeZ = c.centerZ - c.aisleDir * (c.depth / 2);
			const dy = (c.depth / 2) * Math.sin(Math.abs(c.tiltX));

			dummy.position.set(c.centerX, 3.5 + dy, frontEdgeZ);
			dummy.rotation.set(0, 0, 0);
			dummy.scale.set(c.width, 0.09, 0.08);
			dummy.updateMatrix();
			canopyRailRef.current?.setMatrixAt(segIdx * 2, dummy.matrix);

			dummy.position.set(c.centerX, 3.5 - dy, backEdgeZ);
			dummy.rotation.set(0, 0, 0);
			dummy.scale.set(c.width, 0.09, 0.08);
			dummy.updateMatrix();
			canopyRailRef.current?.setMatrixAt(segIdx * 2 + 1, dummy.matrix);
		});

		canopyColRef.current.instanceMatrix.needsUpdate = true;
		canopyArmRef.current.instanceMatrix.needsUpdate = true;
		canopyPanelRef.current.instanceMatrix.needsUpdate = true;
		canopyRailRef.current.instanceMatrix.needsUpdate = true;
		invalidate();
	}, [canopies, dummy, invalidate]);

	// Populate Light Pole InstancedMeshes
	useEffect(() => {
		if (!poleMastRef.current || !poleArmRef.current || !poleHeadRef.current || !polePoolRef.current) return;
		poles.forEach((p, i) => {
			dummy.position.set(p.x, 2.75, p.z);
			dummy.rotation.set(0, 0, 0);
			dummy.scale.set(1, 5.5, 1);
			dummy.updateMatrix();
			poleMastRef.current?.setMatrixAt(i, dummy.matrix);

			const dirX = Math.sin(p.yaw);
			const dirZ = Math.cos(p.yaw);
			dummy.position.set(p.x + dirX * 0.65, 5.42, p.z + dirZ * 0.65);
			dummy.rotation.set(0, p.yaw, 0);
			dummy.scale.set(0.08, 0.08, 1.38);
			dummy.updateMatrix();
			poleArmRef.current?.setMatrixAt(i, dummy.matrix);

			dummy.position.set(p.x + dirX * 1.25, 5.34, p.z + dirZ * 1.25);
			dummy.rotation.set(0, p.yaw, 0);
			dummy.scale.set(0.28, 0.08, 0.56);
			dummy.updateMatrix();
			poleHeadRef.current?.setMatrixAt(i, dummy.matrix);

			// Ground light pool (y = 0.028 above dashes/stripes, below guide path ribbon)
			dummy.position.set(p.poolX, 0.028, p.poolZ);
			dummy.rotation.set(0, 0, 0);
			dummy.scale.set(7.6, 1, 7.6);
			dummy.updateMatrix();
			polePoolRef.current?.setMatrixAt(i, dummy.matrix);
		});

		poleMastRef.current.instanceMatrix.needsUpdate = true;
		poleArmRef.current.instanceMatrix.needsUpdate = true;
		poleHeadRef.current.instanceMatrix.needsUpdate = true;
		polePoolRef.current.instanceMatrix.needsUpdate = true;
		invalidate();
	}, [poles, dummy, invalidate]);

	// Populate Perimeter Fence InstancedMeshes
	useEffect(() => {
		if (!fencePlinthRef.current || !fenceRailRef.current || !fencePostRef.current) return;
		fenceSegments.forEach((s, i) => {
			dummy.position.set(s.x, 0.16, s.z);
			dummy.rotation.set(0, s.rotY, 0);
			dummy.scale.set(0.26, 0.36, s.length);
			dummy.updateMatrix();
			fencePlinthRef.current?.setMatrixAt(i, dummy.matrix);

			// Two sleek horizontal steel rails per segment
			dummy.position.set(s.x, 0.82, s.z);
			dummy.scale.set(0.06, 0.06, s.length);
			dummy.updateMatrix();
			fenceRailRef.current?.setMatrixAt(i * 2, dummy.matrix);

			dummy.position.set(s.x, 1.28, s.z);
			dummy.scale.set(0.07, 0.08, s.length);
			dummy.updateMatrix();
			fenceRailRef.current?.setMatrixAt(i * 2 + 1, dummy.matrix);
		});

		fencePosts.forEach((p, i) => {
			dummy.position.set(p.x, 0.72, p.z);
			dummy.rotation.set(0, 0, 0);
			dummy.scale.set(0.11, 1.44, 0.11);
			dummy.updateMatrix();
			fencePostRef.current?.setMatrixAt(i, dummy.matrix);
		});

		fencePlinthRef.current.instanceMatrix.needsUpdate = true;
		fenceRailRef.current.instanceMatrix.needsUpdate = true;
		fencePostRef.current.instanceMatrix.needsUpdate = true;
		invalidate();
	}, [fenceSegments, fencePosts, dummy, invalidate]);

	return (
		<group name="okp-parking-architecture">
			{/* Translucent Solar-Louver Canopy */}
			{totalCanopyCols > 0 && (
				<>
					<instancedMesh
						ref={canopyColRef}
						args={[unitBox, undefined, totalCanopyCols]}
						material={steelMat}
						raycast={NOOP_RAYCAST}
						frustumCulled={false}
					/>
					<instancedMesh
						ref={canopyArmRef}
						args={[unitBox, undefined, totalCanopyCols]}
						material={steelMat}
						raycast={NOOP_RAYCAST}
						frustumCulled={false}
					/>
					<instancedMesh
						ref={canopyPanelRef}
						args={[unitBox, undefined, canopies.length]}
						material={canopyPanelMat}
						renderOrder={1}
						raycast={NOOP_RAYCAST}
						frustumCulled={false}
					/>
					<instancedMesh
						ref={canopyRailRef}
						args={[unitBox, undefined, canopies.length * 2]}
						material={railMat}
						raycast={NOOP_RAYCAST}
						frustumCulled={false}
					/>
				</>
			)}

			{/* Smart LED Streetlamps + Dark-Mode Ground Light Pools */}
			{poles.length > 0 && (
				<>
					<instancedMesh
						ref={poleMastRef}
						args={[cylPole, undefined, poles.length]}
						material={steelMat}
						raycast={NOOP_RAYCAST}
						frustumCulled={false}
					/>
					<instancedMesh
						ref={poleArmRef}
						args={[unitBox, undefined, poles.length]}
						material={steelMat}
						raycast={NOOP_RAYCAST}
						frustumCulled={false}
					/>
					<instancedMesh
						ref={poleHeadRef}
						args={[unitBox, undefined, poles.length]}
						material={lampHeadMat}
						raycast={NOOP_RAYCAST}
						frustumCulled={false}
					/>
					<instancedMesh
						ref={polePoolRef}
						args={[poolPlane, undefined, poles.length]}
						material={lightPoolMat}
						visible={theme.isDark}
						renderOrder={1}
						raycast={NOOP_RAYCAST}
						frustumCulled={false}
					/>
				</>
			)}

			{/* Low-Profile Concrete-Plinth Perimeter Fence with Entry Booth Opening */}
			{fenceSegments.length > 0 && (
				<>
					<instancedMesh
						ref={fencePlinthRef}
						args={[unitBox, undefined, fenceSegments.length]}
						material={plinthMat}
						raycast={NOOP_RAYCAST}
						frustumCulled={false}
					/>
					<instancedMesh
						ref={fenceRailRef}
						args={[unitBox, undefined, fenceSegments.length * 2]}
						material={railMat}
						raycast={NOOP_RAYCAST}
						frustumCulled={false}
					/>
					<instancedMesh
						ref={fencePostRef}
						args={[unitBox, undefined, fencePosts.length]}
						material={steelMat}
						raycast={NOOP_RAYCAST}
						frustumCulled={false}
					/>
				</>
			)}
		</group>
	);
}
