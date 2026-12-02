import * as THREE from 'three';

export function createBrickTextures(maxAnisotropy: number) {
  const width = 256;
  const height = 256;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#B8543F';
  ctx.fillRect(0, 0, width, height);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#555555';
  bctx.fillRect(0, 0, width, height);

  const rows = 8;
  const cols = 4;
  const brickH = height / rows;
  const brickW = width / cols;
  const tones = ['#C15A44', '#B44F3B', '#A94935', '#C9634C'];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (brickW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * brickW + offset;
      const y = r * brickH;
      const tone = tones[(r * 7 + c * 3 + 12) % tones.length];
      ctx.fillStyle = tone;
      ctx.fillRect(x + 2, y + 2, brickW - 4, brickH - 4);

      bctx.fillStyle = '#CCCCCC';
      bctx.fillRect(x + 2, y + 2, brickW - 4, brickH - 4);
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(6, 3);
  colorMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 3);
  bumpMap.anisotropy = maxAnisotropy;

  return { colorMap, bumpMap };
}

export function createSolarPanelTexture(maxAnisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#152A4A';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = '#7FB6E6';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 0; y <= 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSignboardTexture(maxAnisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 220;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 220);
  grad.addColorStop(0, '#3D277A');
  grad.addColorStop(1, '#261D5C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 220);

  ctx.strokeStyle = '#F2EFFA';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 1008, 204);

  // White NIELIT badge on left matching real campus signboard
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(28, 28, 210, 164);

  const globeGrad = ctx.createRadialGradient(78, 92, 6, 82, 104, 42);
  globeGrad.addColorStop(0, '#72EDFF');
  globeGrad.addColorStop(0.55, '#1994DF');
  globeGrad.addColorStop(1, '#102B6E');
  ctx.fillStyle = globeGrad;
  ctx.beginPath();
  ctx.ellipse(82, 110, 32, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#132B6B';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('NIELIT', 122, 128);
  ctx.fillStyle = '#273B59';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('रा.इ.सू.प्रौ.सं', 124, 92);

  // Banner Hindi & English titles
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('राष्ट्रीय इलेक्ट्रॉनिकी एवं सूचना प्रौद्योगिकी संस्थान, गोरखपुर', 260, 96);
  ctx.fillStyle = '#E5E2F5';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('NIELIT GORAKHPUR  ·  Deoria Road, Gorakhpur (U.P.)', 260, 152);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 20, 128, 128, 124);
  grad.addColorStop(0, 'rgba(18, 30, 38, 0.52)');
  grad.addColorStop(0.55, 'rgba(18, 30, 38, 0.22)');
  grad.addColorStop(1, 'rgba(18, 30, 38, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
