'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Download, Maximize2, Minus, Plus } from 'lucide-react';
import * as THREE from 'three';
import type { ParkingSpaceItem } from '@/features/booking/parkingMapUtils';
import type { CameraAction } from './ParkingCamera';
import { buildParking3DLayout, buildSlotEntryCurve } from './parkingCoordinates';
import ParkingLoading from './ParkingLoading';
import ParkingScene from './ParkingScene';
import type { Parking3DSlot, Parking3DViewProps } from './parkingTypes';

function supportsWebGL(): boolean {
	if (typeof window === 'undefined') return false;
	try {
		const canvas = document.createElement('canvas');
		return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
	} catch {
		return false;
	}
}

export default function Parking3DView({
	layout,
	occupiedSet,
	assignedCarBySpaceId,
	activeCarIndex,
	selectedAreaRowYs,
	focusRequest,
	lastMoveRequest,
	rowOverviewRequest,
	onSelectSpace,
	onArrival,
}: Parking3DViewProps) {
	const [webglOk, setWebglOk] = useState(true);
	const [contextLost, setContextLost] = useState(false);
	const [cameraAction, setCameraAction] = useState<CameraAction | null>(null);
	const [exporting, setExporting] = useState(false);
	const seqRef = useRef(0);
	const sceneRef = useRef<THREE.Scene | null>(null);

	const handleExportGlb = useCallback(async () => {
		if (!sceneRef.current || exporting) return;
		setExporting(true);
		try {
			const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
			const exporter = new GLTFExporter();
			exporter.parse(
				sceneRef.current,
				(result) => {
					if (result instanceof ArrayBuffer) {
						const blob = new Blob([result], { type: 'model/gltf-binary' });
						const url = URL.createObjectURL(blob);
						const a = document.createElement('a');
						a.href = url;
						a.download = 'ok-parking-lot.glb';
						a.click();
						URL.revokeObjectURL(url);
					}
					setExporting(false);
				},
				() => setExporting(false),
				{ binary: true }
			);
		} catch {
			setExporting(false);
		}
	}, [exporting]);

	useEffect(() => {
		setWebglOk(supportsWebGL());
	}, []);

	const layout3D = useMemo(
		() => buildParking3DLayout(layout, selectedAreaRowYs),
		[layout, selectedAreaRowYs]
	);

	const triggerCamera = useCallback(
		(type: CameraAction['type'], slot?: Parking3DSlot, approachSign?: 1 | -1) => {
			seqRef.current += 1;
			setCameraAction({ type, slot, approachSign, seq: seqRef.current });
		},
		[]
	);

	useEffect(() => {
		if (!rowOverviewRequest || !rowOverviewRequest.spaceId) return;
		const slot3D = layout3D.slots.find((s) => s.postId === rowOverviewRequest.spaceId);
		if (!slot3D) {
			triggerCamera('overview');
			return;
		}
		triggerCamera('row-overview', slot3D);
	}, [rowOverviewRequest?.seq]);

	useEffect(() => {
		if (!focusRequest || !focusRequest.spaceId) return;
		const slot3D = layout3D.slots.find((s) => s.postId === focusRequest.spaceId);
		if (!slot3D) return;
		const { approachSign } = buildSlotEntryCurve(slot3D, layout3D.bounds);
		triggerCamera('focus', slot3D, approachSign);
	}, [focusRequest?.seq]);

	const handleSelect3D = useCallback(
		(space: ParkingSpaceItem, slot3D: Parking3DSlot) => {
			onSelectSpace(space);
			const { approachSign } = buildSlotEntryCurve(slot3D, layout3D.bounds);
			triggerCamera('focus', slot3D, approachSign);
		},
		[onSelectSpace, triggerCamera, layout3D.bounds]
	);

	if (!webglOk || contextLost) {
		return (
			<ParkingLoading
				message={
					contextLost
						? 'การแสดงผล 3D ขัดข้องชั่วคราว กรุณาสลับไปมุมมองผัง 2D หรือรายการ'
						: 'อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับ WebGL สำหรับมุมมอง 3D'
				}
			/>
		);
	}

	if (layout3D.slots.length === 0) {
		return <ParkingLoading message="ไม่มีข้อมูลช่องจอดสำหรับแสดงผลในมุมมอง 3D" />;
	}

	return (
		<div id="okp-parking-3d-wrap" className="okp-step2__map-frame">
			<div
				id="okp-parking-3d-canvas-box"
				className="relative h-[440px] w-full overflow-hidden rounded-xl border border-border bg-background"
			>
				<Canvas
					frameloop="demand"
					dpr={[1, 1.5]}
					camera={{ fov: 42, near: 0.5, far: 300, position: [0, 48, 36] }}
					gl={{
						antialias: true,
						powerPreference: 'high-performance',
						toneMapping: THREE.NoToneMapping,
						outputColorSpace: THREE.SRGBColorSpace,
					}}
				>
					<ParkingScene
						layout3D={layout3D}
						occupiedSet={occupiedSet}
						assignedCarBySpaceId={assignedCarBySpaceId}
						activeCarIndex={activeCarIndex}
						lastMoveRequest={lastMoveRequest}
						cameraAction={cameraAction}
						onSelectSpace={handleSelect3D}
						onArrival={onArrival}
						onContextLost={() => setContextLost(true)}
						onSceneReady={(s) => {
							sceneRef.current = s;
						}}
					/>
				</Canvas>

				<div
					id="okp-parking-3d-controls"
					className="absolute right-3 bottom-3 flex items-center gap-1.5"
					role="group"
					aria-label="ควบคุมกล้อง 3D"
				>
					<button
						id="okp-3d-zoom-in"
						className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-card/95 text-foreground shadow-sm hover:bg-secondary"
						type="button"
						aria-label="ซูมเข้า"
						onClick={() => triggerCamera('zoom-in')}
					>
						<Plus size={16} aria-hidden="true" />
					</button>
					<button
						id="okp-3d-zoom-out"
						className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-card/95 text-foreground shadow-sm hover:bg-secondary"
						type="button"
						aria-label="ซูมออก"
						onClick={() => triggerCamera('zoom-out')}
					>
						<Minus size={16} aria-hidden="true" />
					</button>
					<button
						id="okp-3d-reset-camera"
						className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card/95 px-3 text-xs font-semibold text-foreground shadow-sm hover:bg-secondary"
						type="button"
						onClick={() => triggerCamera('overview')}
					>
						<Maximize2 size={14} aria-hidden="true" />
						ดูมุมกว้าง
					</button>
					<button
						id="okp-3d-export-glb"
						className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card/95 px-3 text-xs font-semibold text-foreground shadow-sm hover:bg-secondary disabled:opacity-60"
						type="button"
						disabled={exporting}
						onClick={handleExportGlb}
					>
						<Download size={14} aria-hidden="true" />
						{exporting ? 'กำลัง Export...' : 'Export .glb'}
					</button>
				</div>

				<div
					id="okp-parking-3d-hint"
					className="pointer-events-none absolute top-3 left-3 rounded-lg bg-card/90 px-3 py-1.5 text-[12px] font-medium text-muted-foreground shadow-xs"
				>
					ลากเพื่อหมุน · เลื่อนล้อเพื่อซูม · กดช่องสีเขียวเพื่อเลือก
				</div>
			</div>

			<div id="okp-step2-3d-legend" className="okp-step2__legend">
				<strong>สถานะช่องจอด:</strong>
				<span>
					<i className="okp-step2__legend-swatch is-available" />
					ว่าง (เลือกได้)
				</span>
				<span>
					<i className="okp-step2__legend-swatch is-occupied" />
					ไม่ว่าง
				</span>
				<span>
					<span className="okp-step2__legend-swatch is-selected-active">✓</span>
					เลือกแล้ว
				</span>
				<span>
					<i className="okp-step2__legend-swatch is-selected-other" />
					รถคันอื่น
				</span>
			</div>
		</div>
	);
}
