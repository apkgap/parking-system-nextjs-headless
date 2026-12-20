'use client';

import { useEffect, useState } from 'react';

export interface ParkingThemePalette {
	isDark: boolean;
	bg: string;
	fog: string;
	apron: string;
	ground: string;
	curb: string;
	road: string;
	marking: string;
	slotAvailable: string;
	slotAvailableHover: string;
	slotOccupied: string;
	slotSelectedActive: string;
	slotSelectedOther: string;
	occupiedCar: string;
	labelColor: string;
	labelSelectedColor: string;
	ambientIntensity: number;
	hemiIntensity: number;
	keyLightIntensity: number;
	fillLightIntensity: number;
	beaconOpacity: number;
}

const LIGHT_PALETTE: ParkingThemePalette = {
	isDark: false,
	bg: '#cdd6e1',
	fog: '#cdd6e1',
	apron: '#b8c3cf',
	ground: '#7fa879',
	curb: '#94a3b8',
	road: '#7e8997',
	marking: '#e8eef5',
	slotAvailable: '#a6dfad',
	slotAvailableHover: '#86efac',
	slotOccupied: '#e2e8f0',
	slotSelectedActive: '#c81032',
	slotSelectedOther: '#fce8ec',
	occupiedCar: '#64748b',
	labelColor: '#0f2d52',
	labelSelectedColor: '#ffffff',
	ambientIntensity: 0.28,
	hemiIntensity: 0.46,
	keyLightIntensity: 0.82,
	fillLightIntensity: 0.26,
	beaconOpacity: 0.65,
};

const DARK_PALETTE: ParkingThemePalette = {
	isDark: true,
	bg: '#111114',
	fog: '#111114',
	apron: '#16161b',
	ground: '#1b2621',
	curb: '#2d313a',
	road: '#1f232b',
	marking: '#5e6675',
	slotAvailable: '#2e6f49',
	slotAvailableHover: '#3e8e5e',
	slotOccupied: '#2a2e37',
	slotSelectedActive: '#c81032',
	slotSelectedOther: '#48222d',
	occupiedCar: '#475569',
	labelColor: '#e2e8f0',
	labelSelectedColor: '#ffffff',
	ambientIntensity: 0.25,
	hemiIntensity: 0.32,
	keyLightIntensity: 0.62,
	fillLightIntensity: 0.28,
	beaconOpacity: 0.92,
};

function readIsDark(): boolean {
	if (typeof document === 'undefined') return false;
	return document.documentElement.getAttribute('data-theme') === 'dark';
}

export function useParkingTheme(): ParkingThemePalette {
	const [isDark, setIsDark] = useState<boolean>(readIsDark);

	useEffect(() => {
		setIsDark(readIsDark());
		const observer = new MutationObserver(() => {
			setIsDark(readIsDark());
		});
		observer.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['data-theme'],
		});
		return () => observer.disconnect();
	}, []);

	return isDark ? DARK_PALETTE : LIGHT_PALETTE;
}
