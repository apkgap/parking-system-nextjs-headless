'use client';

import { useEffect, useMemo } from 'react';
import { createProceduralAsphaltTextures } from './parkingGeometry';
import type { Parking3DLayout } from './parkingTypes';
import type { ParkingThemePalette } from './useParkingTheme';

interface ParkingGroundProps {
	layout3D: Parking3DLayout;
	theme: ParkingThemePalette;
}

export default function ParkingGround({ layout3D, theme }: ParkingGroundProps) {
	const baseWidth = Math.max(layout3D.bounds.width + 60, 80);
	const baseDepth = Math.max(layout3D.bounds.depth + 60, 60);

	const asphalt = useMemo(() => createProceduralAsphaltTextures(), []);

	useEffect(() => {
		return () => {
			asphalt.dispose();
		};
	}, [asphalt]);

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

	const laneStripes = useMemo(() => {
		const list: Array<{ key: string; x: number; z: number; width: number }> = [];
		layout3D.aisles.forEach((aisle) => {
			if (aisle.outer) return;
			const half = aisle.length / 2 - 0.16;
			list.push({ key: `${aisle.id}-top`, x: 0, z: aisle.z - half, width: aisle.width - 2.6 });
			list.push({ key: `${aisle.id}-bot`, x: 0, z: aisle.z + half, width: aisle.width - 2.6 });
		});
		return list;
	}, [layout3D.aisles]);

	return (
		<group name="okp-parking-ground">
			<mesh position={[0, -0.24, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
				<planeGeometry args={[baseWidth, baseDepth]} />
				<meshStandardMaterial color={theme.apron} roughness={0.96} metalness={0} />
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
							<meshStandardMaterial color={theme.ground} roughness={0.93} metalness={0} />
						</mesh>
						<mesh position={[cx, -0.08, cz]} receiveShadow>
							<boxGeometry args={[w - 1.2, 0.06, d - 1.2]} />
							<meshStandardMaterial color={theme.curb} roughness={0.86} metalness={0.04} />
						</mesh>
						<mesh position={[cx, -0.03, cz]} receiveShadow>
							<boxGeometry args={[w - 1.9, 0.04, d - 1.9]} />
							<meshStandardMaterial
								color={theme.road}
								map={asphalt.map}
								roughnessMap={asphalt.roughnessMap}
								roughness={theme.isDark ? 0.78 : 0.92}
								metalness={theme.isDark ? 0.14 : 0.03}
							/>
						</mesh>
					</group>
				);
			})}

			{dashes.map((dash) => (
				<mesh key={dash.key} position={[dash.x, 0.02, dash.z]} rotation={[-Math.PI / 2, 0, 0]}>
					<planeGeometry args={[1.6, 0.14]} />
					<meshBasicMaterial color={theme.marking} transparent opacity={theme.isDark ? 0.8 : 0.95} />
				</mesh>
			))}

			{laneStripes.map((stripe) => (
				<mesh key={stripe.key} position={[stripe.x, 0.022, stripe.z]} rotation={[-Math.PI / 2, 0, 0]}>
					<planeGeometry args={[stripe.width, 0.09]} />
					<meshBasicMaterial color={theme.marking} transparent opacity={theme.isDark ? 0.35 : 0.65} />
				</mesh>
			))}
		</group>
	);
}
