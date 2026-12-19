import * as THREE from 'three';

export interface LowPolyCarGeometries {
	body: THREE.BoxGeometry;
	cabin: THREE.BoxGeometry;
	windshield: THREE.BoxGeometry;
	wheel: THREE.CylinderGeometry;
	headlight: THREE.BoxGeometry;
	taillight: THREE.BoxGeometry;
	shadow: THREE.PlaneGeometry;
	dispose: () => void;
}

export function createLowPolyCarGeometries(): LowPolyCarGeometries {
	const body = new THREE.BoxGeometry(1.72, 0.56, 3.85);
	const cabin = new THREE.BoxGeometry(1.48, 0.48, 2.05);
	const windshield = new THREE.BoxGeometry(1.52, 0.34, 1.48);
	const wheel = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10);
	wheel.rotateZ(Math.PI / 2);
	const headlight = new THREE.BoxGeometry(0.32, 0.14, 0.08);
	const taillight = new THREE.BoxGeometry(0.34, 0.14, 0.08);
	const shadow = new THREE.PlaneGeometry(2.05, 4.15);
	shadow.rotateX(-Math.PI / 2);

	return {
		body,
		cabin,
		windshield,
		wheel,
		headlight,
		taillight,
		shadow,
		dispose: () => {
			body.dispose();
			cabin.dispose();
			windshield.dispose();
			wheel.dispose();
			headlight.dispose();
			taillight.dispose();
			shadow.dispose();
		},
	};
}

export function createLabelTexture(code: string, isSelected: boolean): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 128;
	canvas.height = 64;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ctx.fillStyle = isSelected ? '#ffffff' : '#0f2d52';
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
