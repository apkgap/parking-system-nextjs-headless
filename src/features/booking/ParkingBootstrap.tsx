'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { wpRest } from '../../lib/wp/api';
import { getWpConfig } from '../../lib/wp/config';

interface ParkingSpaceItem {
	id: number;
	title: string;
	parking_id?: string;
	location?: {
		id?: number | string;
		name?: string;
		slug?: string;
	};
	position?: {
		x: number | string | null;
		y: number | string | null;
	};
}

interface VehicleTypeItem {
	id: number;
	title: string;
	max_seats?: string | number;
	pricing_rate?: string | number;
}

export default function ParkingBootstrap() {
	const config = getWpConfig();
	const [spaces, setSpaces] = useState<ParkingSpaceItem[]>([]);
	const [vehicleTypes, setVehicleTypes] = useState<VehicleTypeItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		setError(null);

		Promise.all([
			wpRest<ParkingSpaceItem[]>(`${config.customRestUrl}parking_space`),
			wpRest<VehicleTypeItem[]>(`${config.customRestUrl}vehicle_type?lang=${config.lang}`),
		])
			.then(([spacesRes, vehiclesRes]) => {
				if (cancelled) return;
				setSpaces(Array.isArray(spacesRes) ? spacesRes : []);
				setVehicleTypes(Array.isArray(vehiclesRes) ? vehiclesRes : []);
			})
			.catch((err: unknown) => {
				if (cancelled) return;
				setError(err instanceof Error ? err.message : 'Failed to load parking data');
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, [config.customRestUrl, config.lang]);

	if (loading) {
		return (
			<p id="okp-parking-bootstrap-loading" className="okp-parking-bootstrap__loading text-xs font-normal text-muted-foreground">
				กำลังโหลดข้อมูลช่องจอดและประเภทรถ...
			</p>
		);
	}

	if (error) {
		return (
			<p id="okp-parking-bootstrap-error" className="okp-parking-bootstrap__error text-xs font-medium text-destructive">
				โหลดข้อมูลไม่สำเร็จ: {error}
			</p>
		);
	}

	return (
		<div id="okp-parking-bootstrap" className="okp-parking-bootstrap space-y-4">
			<div id="okp-parking-bootstrap-summary" className="okp-parking-bootstrap__summary flex flex-wrap items-center gap-2 text-xs font-normal text-muted-foreground">
				<span id="okp-parking-bootstrap-endpoint-label" className="okp-parking-bootstrap__label">Endpoint:</span>
				<code id="okp-parking-bootstrap-endpoint" className="okp-parking-bootstrap__code rounded bg-secondary px-2 py-0.5 text-xs font-medium text-foreground">{config.wpBaseUrl}</code>
				<Badge variant="secondary">ประเภทรถ {vehicleTypes.length}</Badge>
				<Badge variant="default">ช่องจอด {spaces.length}</Badge>
			</div>
			<ul id="okp-parking-bootstrap-list" className="okp-parking-bootstrap__list m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2 lg:grid-cols-4">
				{vehicleTypes.map((vt) => (
					<li id={`okp-vehicle-type-${vt.id}`} key={vt.id} className="okp-parking-bootstrap__item rounded-xl border border-border bg-secondary/50 px-3.5 py-2.5 text-xs font-normal text-foreground">
						<span className="okp-parking-bootstrap__item-title font-medium">{vt.title}</span>{' '}
						<span className="okp-parking-bootstrap__item-id text-xs font-normal text-muted-foreground">(ID: {vt.id})</span>
					</li>
				))}
			</ul>
		</div>
	);
}
