import * as THREE from 'three';

export const WHEEL_RADIUS = 0.32;

export interface LowPolyCarGeometries {
	body: THREE.BoxGeometry;
	cabin: THREE.BoxGeometry;
	windshield: THREE.BoxGeometry;
	wheel: THREE.CylinderGeometry;
	headlight: THREE.BoxGeometry;
	taillight: THREE.BoxGeometry;
	shadow: THREE.PlaneGeometry;
	headlightCone: THREE.PlaneGeometry;
	dispose: () => void;
}

export function createLowPolyCarGeometries(): LowPolyCarGeometries {
	const body = new THREE.BoxGeometry(1.72, 0.56, 3.85);
	const cabin = new THREE.BoxGeometry(1.48, 0.48, 2.05);
	const windshield = new THREE.BoxGeometry(1.52, 0.34, 1.48);
	const wheel = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.24, 12);
	wheel.rotateZ(Math.PI / 2);
	const headlight = new THREE.BoxGeometry(0.32, 0.14, 0.08);
	const taillight = new THREE.BoxGeometry(0.36, 0.14, 0.08);
	const shadow = new THREE.PlaneGeometry(2.05, 4.15);
	shadow.rotateX(-Math.PI / 2);
	const headlightCone = new THREE.PlaneGeometry(2.2, 4.6);
	headlightCone.rotateX(-Math.PI / 2);
	headlightCone.rotateY(Math.PI);

	return {
		body,
		cabin,
		windshield,
		wheel,
		headlight,
		taillight,
		shadow,
		headlightCone,
		dispose: () => {
			body.dispose();
			cabin.dispose();
			windshield.dispose();
			wheel.dispose();
			headlight.dispose();
			taillight.dispose();
			shadow.dispose();
			headlightCone.dispose();
		},
	};
}

export function createLabelTexture(
	code: string,
	isSelected: boolean,
	defaultColor = '#0f2d52',
	selectedColor = '#ffffff'
): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 128;
	canvas.height = 64;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ctx.fillStyle = isSelected ? selectedColor : defaultColor;
		ctx.font = 'bold 34px Inter, Arial, sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(code, canvas.width / 2, canvas.height / 2);
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 2;
	tex.needsUpdate = true;
	return tex;
}

export function createGlowBorderTexture(color = '#c81032'): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 256;
	canvas.height = 384;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ctx.shadowColor = color;
		ctx.shadowBlur = 24;
		ctx.strokeStyle = color;
		ctx.lineWidth = 14;
		ctx.beginPath();
		ctx.roundRect(26, 26, canvas.width - 52, canvas.height - 52, 24);
		ctx.stroke();

		ctx.shadowBlur = 10;
		ctx.strokeStyle = '#ff6b81';
		ctx.lineWidth = 6;
		ctx.stroke();
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.needsUpdate = true;
	return tex;
}

export function createBeaconBeamTexture(color = '#c81032'): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 64;
	canvas.height = 256;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		const grad = ctx.createLinearGradient(0, canvas.height, 0, 0);
		grad.addColorStop(0, `${color}cc`);
		grad.addColorStop(0.35, `${color}66`);
		grad.addColorStop(1, `${color}00`);
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, canvas.width, canvas.height);
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.needsUpdate = true;
	return tex;
}

export function createHeadlightConeTexture(): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 128;
	canvas.height = 256;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		const grad = ctx.createLinearGradient(0, canvas.height, 0, 0);
		grad.addColorStop(0, 'rgba(254, 249, 195, 0.55)');
		grad.addColorStop(0.45, 'rgba(254, 249, 195, 0.22)');
		grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
		ctx.fillStyle = grad;
		ctx.beginPath();
		ctx.moveTo(canvas.width * 0.34, canvas.height);
		ctx.lineTo(canvas.width * 0.66, canvas.height);
		ctx.lineTo(canvas.width * 0.96, 0);
		ctx.lineTo(canvas.width * 0.04, 0);
		ctx.closePath();
		ctx.fill();
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.needsUpdate = true;
	return tex;
}
