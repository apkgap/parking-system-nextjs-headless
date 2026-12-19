'use client';

import { useMemo } from 'react';
import { FIGMA_COLORS } from './parkingCoordinates';
import type { Parking3DLayout } from './parkingTypes';

interface ParkingGroundProps {
	layout3D: Parking3DLayout;
}

export default function ParkingGround({ layout3D }: ParkingGroundProps) {
	const baseWidth = Math.max(layout3D.bounds.width + 18, 40);
	const baseDepth = Math.max(layout3D.bounds.depth + 18, 30);

	const dashes = useMemo(() => {
		const list: Array<{ key: string; x: number; z: number }> = [];
		layout3D.aisles.forEach((aisle) => {
			if (aisle.outer) return;
			const startX = -aisle.width / 2 + 2;
			const endX = aisle.width / 2 - 2;
			for (let x = startX; x <= endX; x += 3.2) {
				list.push({ key: `${aisle.id}-${x.toFixed(1)}`, x, z: aisle.z });
			}
		});
		return list;
	}, [layout3D.aisles]);

	return (
		<group name="okp-parking-ground">
			<mesh position={[0, -0.24, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[baseWidth, baseDepth]} />
				<meshStandardMaterial color="#edf1f6" roughness={0.95} metalness={0} />
			</mesh>

			{layout3D.grounds.map((g) => {
				const w = g.xMax - g.xMin + 2.4;
				const d = g.zMax - g.zMin + 2.4;
				const cx = (g.xMin + g.xMax) / 2;
				const cz = (g.zMin + g.zMax) / 2;
				return (
					<group key={g.id}>
						<mesh position={[cx, -0.14, cz]} receiveShadow>
							<boxGeometry args={[w, 0.08, d]} />
							<meshStandardMaterial color={FIGMA_COLORS.ground} roughness={0.92} metalness={0} />
						</mesh>
						<mesh position={[cx, -0.08, cz]} receiveShadow>
							<boxGeometry args={[w - 1.2, 0.06, d - 1.2]} />
							<meshStandardMaterial color="#cbd5e1" roughness={0.85} metalness={0} />
						</mesh>
						<mesh position={[cx, -0.03, cz]} receiveShadow>
							<boxGeometry args={[w - 1.9, 0.04, d - 1.9]} />
							<meshStandardMaterial color={FIGMA_COLORS.road} roughness={0.88} metalness={0.02} />
						</mesh>
					</group>
				);
			})}

			{dashes.map((dash) => (
				<mesh key={dash.key} position={[dash.x, 0.02, dash.z]} rotation={[-Math.PI / 2, 0, 0]}>
					<planeGeometry args={[1.6, 0.14]} />
					<meshBasicMaterial color={FIGMA_COLORS.marking} />
				</mesh>
			))}
		</group>
	);
}
