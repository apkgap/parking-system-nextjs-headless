import * as THREE from 'three';

export const WHEEL_RADIUS = 0.32;
export const FRONT_WHEEL_Z = 1.24;
export const REAR_WHEEL_Z = -1.26;
export const WHEEL_TRACK_HALF_X = 0.82;
export const CAR_WHEELBASE = FRONT_WHEEL_Z - REAR_WHEEL_Z;

export interface LowPolyCarGeometries {
	body: THREE.ExtrudeGeometry;
	glass: THREE.ExtrudeGeometry;
	roof: THREE.ExtrudeGeometry;
	underbody: THREE.BoxGeometry;
	mirror: THREE.BoxGeometry;
	tire: THREE.CylinderGeometry;
	rim: THREE.CylinderGeometry;
	headlightBar: THREE.BoxGeometry;
	taillightBar: THREE.BoxGeometry;
	shadow: THREE.PlaneGeometry;
	headlightCone: THREE.PlaneGeometry;
	dispose: () => void;
}

export interface ProceduralAsphaltTextures {
	map: THREE.CanvasTexture;
	roughnessMap: THREE.CanvasTexture;
	dispose: () => void;
}

function createSedanBodyGeometry(): THREE.ExtrudeGeometry {
	const shape = new THREE.Shape();
	shape.moveTo(1.88, 0.25);
	shape.lineTo(2.0, 0.38);
	shape.quadraticCurveTo(2.03, 0.56, 1.92, 0.67);
	shape.quadraticCurveTo(1.58, 0.78, 0.96, 0.85);
	shape.lineTo(-1.02, 0.91);
	shape.quadraticCurveTo(-1.62, 0.9, -1.9, 0.82);
	shape.quadraticCurveTo(-2.02, 0.68, -1.98, 0.42);
	shape.lineTo(-1.92, 0.26);

	shape.lineTo(-1.64, 0.26);
	shape.absarc(REAR_WHEEL_Z, 0.31, 0.38, Math.PI, 0, true);
	shape.lineTo(0.86, 0.25);
	shape.absarc(FRONT_WHEEL_Z, 0.31, 0.38, Math.PI, 0, true);
	shape.closePath();

	const width = 1.64;
	const geom = new THREE.ExtrudeGeometry(shape, {
		depth: width,
		bevelEnabled: true,
		bevelThickness: 0.06,
		bevelSize: 0.045,
		bevelSegments: 2,
		curveSegments: 10,
	});
	geom.translate(0, 0, -width / 2);
	geom.rotateY(-Math.PI / 2);
	geom.computeVertexNormals();
	return geom;
}

function createSedanGlassGeometry(): THREE.ExtrudeGeometry {
	const shape = new THREE.Shape();
	shape.moveTo(0.95, 0.82);
	shape.quadraticCurveTo(0.46, 1.24, 0.1, 1.32);
	shape.lineTo(-0.76, 1.3);
	shape.quadraticCurveTo(-1.18, 1.22, -1.5, 0.86);
	shape.closePath();

	const width = 1.36;
	const geom = new THREE.ExtrudeGeometry(shape, {
		depth: width,
		bevelEnabled: true,
		bevelThickness: 0.05,
		bevelSize: 0.03,
		bevelSegments: 2,
		curveSegments: 10,
	});
	geom.translate(0, 0, -width / 2);
	geom.rotateY(-Math.PI / 2);
	geom.computeVertexNormals();
	return geom;
}

function createSedanRoofGeometry(): THREE.ExtrudeGeometry {
	const shape = new THREE.Shape();
	shape.moveTo(0.24, 1.28);
	shape.quadraticCurveTo(-0.22, 1.38, -0.78, 1.31);
	shape.lineTo(-0.78, 1.26);
	shape.lineTo(0.24, 1.24);
	shape.closePath();

	const width = 1.26;
	const geom = new THREE.ExtrudeGeometry(shape, {
		depth: width,
		bevelEnabled: true,
		bevelThickness: 0.03,
		bevelSize: 0.02,
		bevelSegments: 1,
		curveSegments: 8,
	});
	geom.translate(0, 0, -width / 2);
	geom.rotateY(-Math.PI / 2);
	geom.computeVertexNormals();
	return geom;
}

function createSoftContactShadowTexture(): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 128;
	canvas.height = 256;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		const grad = ctx.createRadialGradient(
			canvas.width / 2,
			canvas.height / 2,
			10,
			canvas.width / 2,
			canvas.height / 2,
			canvas.width * 0.56
		);
		ctx.save();
		ctx.translate(canvas.width / 2, canvas.height / 2);
		ctx.scale(0.86, 1.82);
		ctx.translate(-canvas.width / 2, -canvas.height / 2);
		grad.addColorStop(0, 'rgba(2, 6, 23, 0.92)');
		grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.58)');
		grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.restore();
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.needsUpdate = true;
	return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
	return createSoftContactShadowTexture();
}

export function createLowPolyCarGeometries(): LowPolyCarGeometries {
	const body = createSedanBodyGeometry();
	const glass = createSedanGlassGeometry();
	const roof = createSedanRoofGeometry();
	const underbody = new THREE.BoxGeometry(1.5, 0.24, 3.68);
	const mirror = new THREE.BoxGeometry(0.18, 0.085, 0.14);

	const tire = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.24, 16);
	tire.rotateZ(Math.PI / 2);

	const rim = new THREE.CylinderGeometry(WHEEL_RADIUS * 0.62, WHEEL_RADIUS * 0.62, 0.255, 8);
	rim.rotateZ(Math.PI / 2);

	const headlightBar = new THREE.BoxGeometry(1.48, 0.068, 0.06);
	const taillightBar = new THREE.BoxGeometry(1.54, 0.072, 0.06);

	const shadow = new THREE.PlaneGeometry(2.35, 4.75);
	shadow.rotateX(-Math.PI / 2);

	const headlightCone = new THREE.PlaneGeometry(2.3, 4.8);
	headlightCone.rotateX(-Math.PI / 2);
	headlightCone.rotateY(Math.PI);

	return {
		body,
		glass,
		roof,
		underbody,
		mirror,
		tire,
		rim,
		headlightBar,
		taillightBar,
		shadow,
		headlightCone,
		dispose: () => {
			body.dispose();
			glass.dispose();
			roof.dispose();
			underbody.dispose();
			mirror.dispose();
			tire.dispose();
			rim.dispose();
			headlightBar.dispose();
			taillightBar.dispose();
			shadow.dispose();
			headlightCone.dispose();
		},
	};
}

export function createProceduralAsphaltTextures(): ProceduralAsphaltTextures {
	const size = 256;
	const albedoCanvas = document.createElement('canvas');
	albedoCanvas.width = size;
	albedoCanvas.height = size;
	const albedoCtx = albedoCanvas.getContext('2d');

	const roughCanvas = document.createElement('canvas');
	roughCanvas.width = size;
	roughCanvas.height = size;
	const roughCtx = roughCanvas.getContext('2d');

	if (albedoCtx && roughCtx) {
		const aImg = albedoCtx.createImageData(size, size);
		const rImg = roughCtx.createImageData(size, size);
		let seed = 1337;
		const rand = () => {
			seed = (seed * 1664525 + 1013904223) >>> 0;
			return seed / 4294967296;
		};

		for (let y = 0; y < size; y++) {
			const band = Math.sin((y / size) * Math.PI * 2 * 2) * 0.5 + 0.5;
			for (let x = 0; x < size; x++) {
				const idx = (y * size + x) * 4;
				const coarse = rand();
				const sparkle = coarse > 0.965 ? 18 : coarse < 0.04 ? -20 : 0;
				const base = Math.round(234 + (coarse - 0.5) * 26 + sparkle * 0.45);
				const clampedA = Math.max(200, Math.min(255, base));
				aImg.data[idx] = clampedA;
				aImg.data[idx + 1] = clampedA;
				aImg.data[idx + 2] = Math.min(255, clampedA + 2);
				aImg.data[idx + 3] = 255;

				const roughVal = Math.round(202 + (coarse - 0.5) * 46 - band * 24 - sparkle * 0.6);
				const clampedR = Math.max(150, Math.min(248, roughVal));
				rImg.data[idx] = clampedR;
				rImg.data[idx + 1] = clampedR;
				rImg.data[idx + 2] = clampedR;
				rImg.data[idx + 3] = 255;
			}
		}

		albedoCtx.putImageData(aImg, 0, 0);
		roughCtx.putImageData(rImg, 0, 0);
	}

	const map = new THREE.CanvasTexture(albedoCanvas);
	map.wrapS = THREE.RepeatWrapping;
	map.wrapT = THREE.RepeatWrapping;
	map.repeat.set(8, 3);
	map.colorSpace = THREE.SRGBColorSpace;
	map.anisotropy = 4;
	map.needsUpdate = true;

	const roughnessMap = new THREE.CanvasTexture(roughCanvas);
	roughnessMap.wrapS = THREE.RepeatWrapping;
	roughnessMap.wrapT = THREE.RepeatWrapping;
	roughnessMap.repeat.set(8, 3);
	roughnessMap.colorSpace = THREE.NoColorSpace;
	roughnessMap.anisotropy = 4;
	roughnessMap.needsUpdate = true;

	return {
		map,
		roughnessMap,
		dispose: () => {
			map.dispose();
			roughnessMap.dispose();
		},
	};
}

export function createLabelTexture(
	code: string,
	isSelected: boolean,
	defaultColor = '#0f2d52',
	selectedColor = '#ffffff',
	carNumber?: number
): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 160;
	canvas.height = 64;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ctx.fillStyle = isSelected ? selectedColor : defaultColor;
		ctx.textBaseline = 'middle';
		if (carNumber !== undefined) {
			ctx.font = 'bold 30px Inter, Arial, sans-serif';
			ctx.textAlign = 'right';
			ctx.fillText(code, 98, canvas.height / 2);

			ctx.fillStyle = isSelected ? '#ffffff' : '#c81032';
			ctx.beginPath();
			ctx.roundRect(106, 16, 44, 32, 8);
			ctx.fill();

			ctx.fillStyle = isSelected ? '#c81032' : '#ffffff';
			ctx.font = 'bold 20px Inter, Arial, sans-serif';
			ctx.textAlign = 'center';
			ctx.fillText(`#${carNumber}`, 128, canvas.height / 2 + 1);
		} else {
			ctx.font = 'bold 34px Inter, Arial, sans-serif';
			ctx.textAlign = 'center';
			ctx.fillText(code, canvas.width / 2, canvas.height / 2);
		}
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 2;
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
		grad.addColorStop(0.35, `${color}55`);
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
		grad.addColorStop(0, 'rgba(254, 249, 195, 0.58)');
		grad.addColorStop(0.42, 'rgba(254, 249, 195, 0.24)');
		grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
		ctx.fillStyle = grad;
		ctx.beginPath();
		ctx.moveTo(canvas.width * 0.28, canvas.height);
		ctx.lineTo(canvas.width * 0.72, canvas.height);
		ctx.lineTo(canvas.width * 0.98, 0);
		ctx.lineTo(canvas.width * 0.02, 0);
		ctx.closePath();
		ctx.fill();
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.needsUpdate = true;
	return tex;
}
