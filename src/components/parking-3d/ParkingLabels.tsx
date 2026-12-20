'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createLabelTexture } from './parkingGeometry';
import type { Parking3DLayout } from './parkingTypes';
import type { ParkingThemePalette } from './useParkingTheme';

interface ParkingLabelsProps {
	layout3D: Parking3DLayout;
	assignedCarBySpaceId: Map<number, number>;
	activeCarIndex: number;
	theme: ParkingThemePalette;
}

function createFloatingBadgeTexture(code: string, carNumber: number, isActive: boolean): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 192;
	canvas.height = 72;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ctx.fillStyle = isActive ? '#c81032' : '#1e293b';
		ctx.beginPath();
		ctx.roundRect(6, 8, canvas.width - 12, canvas.height - 16, 20);
		ctx.fill();
		ctx.strokeStyle = isActive ? '#ffffff' : '#f4a3b1';
		ctx.lineWidth = 4;
		ctx.stroke();

		ctx.fillStyle = '#ffffff';
		ctx.font = 'bold 30px Inter, Arial, sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(`${code} #${carNumber}`, canvas.width / 2, canvas.height / 2 + 1);
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.needsUpdate = true;
	return tex;
}

export default function ParkingLabels({
	layout3D,
	assignedCarBySpaceId,
	activeCarIndex,
	theme,
}: ParkingLabelsProps) {
	const textures = useMemo(() => {
		return layout3D.slots.map((slot) => {
			const assignedIdx = assignedCarBySpaceId.get(slot.postId);
			const isSelected = assignedIdx === activeCarIndex;
			const carNumber = assignedIdx !== undefined ? assignedIdx + 1 : undefined;
			return {
				postId: slot.postId,
				x: slot.x,
				z: slot.z + slot.aisleDirection * 2.12,
				texture: createLabelTexture(
					slot.code,
					isSelected,
					theme.labelColor,
					theme.labelSelectedColor,
					carNumber
				),
				badgeTexture:
					carNumber !== undefined
						? createFloatingBadgeTexture(slot.code, carNumber, isSelected)
						: null,
				badgeZ: slot.z,
			};
		});
	}, [layout3D.slots, assignedCarBySpaceId, activeCarIndex, theme.labelColor, theme.labelSelectedColor]);

	useEffect(() => {
		return () => {
			textures.forEach((item) => {
				item.texture.dispose();
				item.badgeTexture?.dispose();
			});
		};
	}, [textures]);

	return (
		<group name="okp-parking-labels">
			{textures.map((item) => (
				<group key={item.postId}>
					<mesh position={[item.x, 0.165, item.z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
						<planeGeometry args={[2.35, 0.94]} />
						<meshBasicMaterial map={item.texture} transparent depthWrite={false} />
					</mesh>
					{item.badgeTexture && (
						<sprite position={[item.x, 2.35, item.badgeZ]} scale={[2.3, 0.86, 1]} renderOrder={10}>
							<spriteMaterial
								map={item.badgeTexture}
								transparent
								depthTest={false}
								depthWrite={false}
							/>
						</sprite>
					)}
				</group>
			))}
		</group>
	);
}
