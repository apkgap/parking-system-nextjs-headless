'use client';

import { useEffect, useMemo } from 'react';
import { createLabelTexture } from './parkingGeometry';
import type { Parking3DLayout } from './parkingTypes';
import type { ParkingThemePalette } from './useParkingTheme';

interface ParkingLabelsProps {
	layout3D: Parking3DLayout;
	assignedCarBySpaceId: Map<number, number>;
	activeCarIndex: number;
	theme: ParkingThemePalette;
}

export default function ParkingLabels({
	layout3D,
	assignedCarBySpaceId,
	activeCarIndex,
	theme,
}: ParkingLabelsProps) {
	const textures = useMemo(() => {
		return layout3D.slots.map((slot) => {
			const isSelected = assignedCarBySpaceId.get(slot.postId) === activeCarIndex;
			return {
				postId: slot.postId,
				x: slot.x,
				z: slot.z + slot.aisleDirection * 2.12,
				texture: createLabelTexture(
					slot.code,
					isSelected,
					theme.labelColor,
					theme.labelSelectedColor
				),
			};
		});
	}, [layout3D.slots, assignedCarBySpaceId, activeCarIndex, theme.labelColor, theme.labelSelectedColor]);

	useEffect(() => {
		return () => {
			textures.forEach((item) => item.texture.dispose());
		};
	}, [textures]);

	return (
		<group name="okp-parking-labels">
			{textures.map((item) => (
				<mesh key={item.postId} position={[item.x, 0.165, item.z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
					<planeGeometry args={[2.0, 0.95]} />
					<meshBasicMaterial map={item.texture} transparent depthWrite={false} />
				</mesh>
			))}
		</group>
	);
}
