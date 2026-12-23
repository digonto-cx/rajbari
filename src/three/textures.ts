import * as THREE from 'three';

export interface ProceduralTextureSet {
  sandstoneColor: THREE.CanvasTexture;
  sandstoneBump: THREE.CanvasTexture;
  marbleFloorColor: THREE.CanvasTexture;
  marbleFloorBump: THREE.CanvasTexture;
  creamPlasterColor: THREE.CanvasTexture;
  woodDoorColor: THREE.CanvasTexture;
  woodDoorBump: THREE.CanvasTexture;
  grassColor: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  sherwaniColor: THREE.CanvasTexture;
  sareeColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  petalGlow: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  moonSurface: THREE.CanvasTexture;
  moonHalo: THREE.CanvasTexture;
  kashfulPlume: THREE.CanvasTexture;
  jaliWindow: THREE.CanvasTexture;
  carpetColor: THREE.CanvasTexture;
  barkColor: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  thatchColor: THREE.CanvasTexture;
  thatchBump: THREE.CanvasTexture;
  domeRibsBump: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function setupTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  clamp = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (clamp) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

function makeSandstoneTextures(maxAniso: number) {
  const size = 512;
  const cColor = document.createElement('canvas');
  cColor.width = cColor.height = size;
  const ctx = cColor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = cBump.height = size;
  const bCtx = cBump.getContext('2d')!;

  const rand = seededRand(42);
  ctx.fillStyle = '#e7c9a6';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 4;
    const colW = size / cols;
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const shade = Math.floor((rand() - 0.5) * 20);
      const R = Math.min(255, Math.max(0, 232 + shade));
      const G = Math.min(255, Math.max(0, 200 + shade * 0.9));
      const B = Math.min(255, Math.max(0, 165 + shade * 0.8));
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      const bv = Math.floor(132 + (rand() - 0.5) * 28);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
    }

    // Horizontal subtle carved line
    ctx.fillStyle = 'rgba(130, 82, 52, 0.28)';
    ctx.fillRect(0, y, size, 3);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(0, y, size, 3);
  }

  // Fine stone grain
  for (let i = 0; i < 4000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3;
    const alpha = 0.04 + rand() * 0.06;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,245,230,${alpha})` : `rgba(110,70,42,${alpha})`;
    ctx.fillRect(x, y, w, w);
    const gv = rand() > 0.5 ? 160 : 96;
    bCtx.fillStyle = `rgba(${gv},${gv},${gv},0.16)`;
    bCtx.fillRect(x, y, w, w);
  }

  return {
    color: setupTexture(cColor, true, 3, 2, maxAniso),
    bump: setupTexture(cBump, false, 3, 2, maxAniso),
  };
}

function makeMarbleFloorTextures(maxAniso: number) {
  const size = 512;
  const cColor = document.createElement('canvas');
  cColor.width = cColor.height = size;
  const ctx = cColor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = cBump.height = size;
  const bCtx = cBump.getContext('2d')!;

  const rand = seededRand(101);
  ctx.fillStyle = '#efe6d8';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#c8c8c8';
  bCtx.fillRect(0, 0, size, size);

  const tiles = 4;
  const t = size / tiles;
  for (let row = 0; row < tiles; row++) {
    for (let col = 0; col < tiles; col++) {
      const x = col * t;
      const y = row * t;
      const alt = (row + col) % 2 === 0;
      ctx.fillStyle = alt ? '#f3ece0' : '#e6d7c3';
      ctx.fillRect(x + 2, y + 2, t - 4, t - 4);

      // Subtle marble veins
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 2, y + 2, t - 4, t - 4);
      ctx.clip();
      ctx.strokeStyle = alt ? 'rgba(170,145,120,0.16)' : 'rgba(145,112,86,0.18)';
      ctx.lineWidth = 1.5;
      for (let v = 0; v < 4; v++) {
        ctx.beginPath();
        ctx.moveTo(x + rand() * t, y);
        ctx.bezierCurveTo(
          x + rand() * t,
          y + t * 0.35,
          x + rand() * t,
          y + t * 0.65,
          x + rand() * t,
          y + t
        );
        ctx.stroke();
      }
      ctx.restore();

      // Grout lines
      ctx.strokeStyle = 'rgba(128, 102, 76, 0.32)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1, y + 1, t - 2, t - 2);

      bCtx.strokeStyle = '#505050';
      bCtx.lineWidth = 3;
      bCtx.strokeRect(x + 1, y + 1, t - 2, t - 2);

      // Small muted gold corner diamond inlay
      ctx.fillStyle = '#c89e4c';
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 6, y);
      ctx.lineTo(x, y + 6);
      ctx.lineTo(x - 6, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  return {
    color: setupTexture(cColor, true, 5, 5, maxAniso),
    bump: setupTexture(cBump, false, 5, 5, maxAniso),
  };
}

function makeCreamPlasterTexture(maxAniso: number) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = seededRand(7);
  ctx.fillStyle = '#f6ecd9';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 5;
    ctx.fillStyle =
      rand() > 0.5 ? 'rgba(255, 250, 240, 0.14)' : 'rgba(195, 165, 128, 0.08)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return setupTexture(c, true, 2, 2, maxAniso);
}

function makeWoodDoorTextures(maxAniso: number) {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = w;
  b.height = h;
  const bCtx = b.getContext('2d')!;

  const rand = seededRand(23);
  ctx.fillStyle = '#4c2b1a';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Vertical wood grain
  for (let x = 0; x < w; x += 2) {
    const delta = (rand() - 0.5) * 18;
    ctx.fillStyle = `rgb(${76 + delta},${43 + delta * 0.6},${26 + delta * 0.4})`;
    ctx.fillRect(x, 0, 2, h);
    const bv = 128 + delta * 1.4;
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, 0, 2, h);
  }

  // Carved panel frames
  const panels = [
    [22, 34, w - 44, 140],
    [22, 196, w - 44, 130],
    [22, 348, w - 44, 130],
  ];
  for (const [px, py, pw, ph] of panels) {
    ctx.strokeStyle = '#2d160b';
    ctx.lineWidth = 6;
    ctx.strokeRect(px, py, pw, ph);
    ctx.strokeStyle = '#b4873e';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 8, py + 8, pw - 16, ph - 16);

    bCtx.strokeStyle = '#242424';
    bCtx.lineWidth = 6;
    bCtx.strokeRect(px, py, pw, ph);
    bCtx.strokeStyle = '#dcdcdc';
    bCtx.lineWidth = 3;
    bCtx.strokeRect(px + 8, py + 8, pw - 16, ph - 16);

    // Brass studs
    const studs = 4;
    for (let s = 0; s < studs; s++) {
      const sx = px + 18 + (s * (pw - 36)) / (studs - 1);
      ctx.fillStyle = '#d4a64a';
      ctx.beginPath();
      ctx.arc(sx, py + 18, 4, 0, Math.PI * 2);
      ctx.arc(sx, py + ph - 18, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return {
    color: setupTexture(c, true, 1, 1, maxAniso, true),
    bump: setupTexture(b, false, 1, 1, maxAniso, true),
  };
}

function makeGrassTextures(maxAniso: number) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = b.height = size;
  const bCtx = b.getContext('2d')!;

  const rand = seededRand(88);
  ctx.fillStyle = '#263d23';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);

  // Soft seamless mossy meadow patches (no harsh stripes!)
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 20 + rand() * 56;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    const warm = rand() > 0.45;
    grad.addColorStop(0, warm ? 'rgba(54,82,42,0.28)' : 'rgba(22,42,24,0.34)');
    grad.addColorStop(1, 'rgba(38,61,35,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle organic dappled soil/clover stipple (reads rich & crisp in moonlight)
  for (let i = 0; i < 9000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 0.8 + rand() * 1.9;
    const tone = Math.floor(rand() * 24);
    ctx.fillStyle = `rgba(${28 + tone},${52 + tone * 1.3},${24 + tone * 0.7},0.48)`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    const bv = 104 + tone * 2;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bCtx.fillRect(x, y, 2, 2);
  }

  return {
    color: setupTexture(c, true, 1, 1, maxAniso),
    bump: setupTexture(b, false, 1, 1, maxAniso),
  };
}

function makeSherwaniTexture(maxAniso: number) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f3f3a';
  ctx.fillRect(0, 0, size, size);

  // Subtle woven sheen
  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y, size, 2);
  }
  // Delicate gold diamond embroidery motif
  ctx.strokeStyle = 'rgba(218, 178, 86, 0.34)';
  ctx.lineWidth = 1.2;
  const step = 32;
  for (let y = 0; y <= size; y += step) {
    for (let x = 0; x <= size; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 6, y);
      ctx.lineTo(x, y + 6);
      ctx.lineTo(x - 6, y);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(232, 198, 108, 0.45)';
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return setupTexture(c, true, 2, 2, maxAniso);
}

function makeSareeTexture(maxAniso: number) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#9c1f3d');
  grad.addColorStop(0.75, '#b62849');
  grad.addColorStop(1, '#7a142d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle gold dots (buti)
  ctx.fillStyle = 'rgba(240, 202, 112, 0.55)';
  for (let y = 20; y < size - 48; y += 28) {
    const off = (Math.floor(y / 28) % 2) * 14;
    for (let x = 14 + off; x < size; x += 28) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ornate gold zari bottom border
  ctx.fillStyle = '#d4a348';
  ctx.fillRect(0, size - 40, size, 32);
  ctx.fillStyle = '#7e1730';
  ctx.fillRect(0, size - 34, size, 6);
  ctx.fillRect(0, size - 16, size, 4);
  ctx.fillStyle = '#f2d388';
  for (let x = 8; x < size; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, size - 26);
    ctx.lineTo(x + 5, size - 21);
    ctx.lineTo(x, size - 17);
    ctx.lineTo(x - 5, size - 21);
    ctx.closePath();
    ctx.fill();
  }

  return setupTexture(c, true, 2, 1, maxAniso);
}

function makeContactShadowTexture(maxAniso: number) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(18, 12, 10, 0.62)');
  grad.addColorStop(0.55, 'rgba(18, 12, 10, 0.25)');
  grad.addColorStop(1, 'rgba(18, 12, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return setupTexture(c, true, 1, 1, maxAniso, true);
}

function makePetalGlowTexture(maxAniso: number) {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 250, 210, 1)');
  grad.addColorStop(0.35, 'rgba(255, 224, 130, 0.72)');
  grad.addColorStop(1, 'rgba(255, 190, 80, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return setupTexture(c, true, 1, 1, maxAniso, true);
}

function makeWaterRippleTexture(maxAniso: number) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#8080ff';
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const dx =
        Math.cos(u * 3 + v * 2) * 0.35 +
        Math.cos(u * 5 - v * 3) * 0.2 +
        Math.sin(u * 2 + v * 6) * 0.15;
      const dy =
        Math.sin(u * 2 + v * 4) * 0.35 +
        Math.sin(u * 4 - v * 2) * 0.2 +
        Math.cos(u * 6 + v * 1) * 0.15;
      const idx = (y * size + x) * 4;
      data[idx] = Math.floor(128 + dx * 48);
      data[idx + 1] = Math.floor(128 + dy * 48);
      data[idx + 2] = 242;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return setupTexture(c, false, 4, 4, maxAniso);
}

function makeMoonSurfaceTexture(maxAniso: number) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = seededRand(99);

  const baseGrad = ctx.createRadialGradient(
    size * 0.44,
    size * 0.42,
    size * 0.08,
    size * 0.5,
    size * 0.5,
    size * 0.5
  );
  baseGrad.addColorStop(0, '#fffdf5');
  baseGrad.addColorStop(0.65, '#eae6d8');
  baseGrad.addColorStop(0.92, '#c8ccd6');
  baseGrad.addColorStop(1, '#a9b3c4');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();

  // Soft lunar maria (subtle dark patches for realism)
  const maria = [
    [0.36, 0.36, 0.16, 0.18],
    [0.62, 0.42, 0.14, 0.15],
    [0.48, 0.62, 0.18, 0.14],
    [0.31, 0.58, 0.1, 0.12],
    [0.68, 0.66, 0.11, 0.1],
  ];
  for (const [mx, my, rx, ry] of maria) {
    const g = ctx.createRadialGradient(
      mx * size,
      my * size,
      2,
      mx * size,
      my * size,
      rx * size
    );
    g.addColorStop(0, 'rgba(130, 140, 158, 0.28)');
    g.addColorStop(1, 'rgba(130, 140, 158, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(mx * size, my * size, rx * size, ry * size, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny soft craters
  for (let i = 0; i < 38; i++) {
    const cx = (0.18 + rand() * 0.64) * size;
    const cy = (0.18 + rand() * 0.64) * size;
    const dist = Math.hypot(cx - size / 2, cy - size / 2);
    if (dist > size * 0.44) continue;
    const r = 2 + rand() * 7;
    ctx.fillStyle = `rgba(115, 124, 140, ${0.08 + rand() * 0.12})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return setupTexture(c, true, 1, 1, maxAniso, true);
}

function makeMoonHaloTexture(maxAniso: number) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(235, 244, 255, 0.62)');
  grad.addColorStop(0.28, 'rgba(182, 206, 242, 0.26)');
  grad.addColorStop(0.62, 'rgba(110, 148, 205, 0.08)');
  grad.addColorStop(1, 'rgba(40, 68, 120, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return setupTexture(c, true, 1, 1, maxAniso, true);
}

function makeKashfulPlumeTexture(maxAniso: number) {
  const w = 96;
  const h = 192;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rand = seededRand(123);

  ctx.clearRect(0, 0, w, h);
  // Central stem fading up softly
  const stemGrad = ctx.createLinearGradient(w / 2, h, w / 2, h * 0.12);
  stemGrad.addColorStop(0, 'rgba(218, 224, 212, 0.95)');
  stemGrad.addColorStop(1, 'rgba(235, 240, 245, 0)');
  ctx.strokeStyle = stemGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w / 2, h);
  ctx.quadraticCurveTo(w * 0.48, h * 0.5, w * 0.56, h * 0.08);
  ctx.stroke();

  // Feathered soft silver-white wisps on both sides
  for (let i = 0; i < 62; i++) {
    const t = i / 62;
    const baseY = h * (0.94 - t * 0.82);
    const side = i % 2 === 0 ? 1 : -1;
    const spread = (1 - Math.abs(t - 0.35) * 1.15) * (w * 0.42);
    const len = Math.max(8, spread * (0.6 + rand() * 0.5));
    const endX = w * 0.5 + side * len;
    const endY = baseY - (14 + rand() * 20);
    const alpha = 0.25 + (1 - t * 0.6) * 0.42;
    ctx.strokeStyle = `rgba(226, 236, 248, ${alpha})`;
    ctx.lineWidth = 2.2 + rand() * 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.5, baseY);
    ctx.quadraticCurveTo(w * 0.5 + side * len * 0.5, baseY - 6, endX, endY);
    ctx.stroke();
  }

  return setupTexture(c, true, 1, 1, maxAniso, true);
}

function makeJaliWindowTexture(maxAniso: number) {
  const w = 256;
  const h = 384;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Warm layered interior lantern glow with curtain folds
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.62, 18, w * 0.5, h * 0.5, h * 0.65);
  bg.addColorStop(0, '#ffe8b0');
  bg.addColorStop(0.42, '#e89d47');
  bg.addColorStop(0.78, '#8d4c24');
  bg.addColorStop(1, '#36190d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft vertical sheer curtain drapes inside the palace room
  for (let i = 0; i < 6; i++) {
    const x = i * (w / 6);
    const cg = ctx.createLinearGradient(x, 0, x + w / 6, 0);
    cg.addColorStop(0, 'rgba(60, 24, 12, 0.28)');
    cg.addColorStop(0.5, 'rgba(255, 224, 160, 0.14)');
    cg.addColorStop(1, 'rgba(60, 24, 12, 0.28)');
    ctx.fillStyle = cg;
    ctx.fillRect(x, 0, w / 6, h);
  }

  // Dark carved wooden arched surround silhouette at corners
  ctx.strokeStyle = '#26140c';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  // Ornate Mughal geometric lattice (jali) diamond-and-mullion grid
  ctx.strokeStyle = '#331c11';
  ctx.lineWidth = 6;
  const stepX = 48;
  const stepY = 48;
  for (let y = 0; y <= h; y += stepY) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let x = 0; x <= w; x += stepX) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Fine diagonal filigree latticework inside each cell
  ctx.strokeStyle = 'rgba(54, 28, 16, 0.88)';
  ctx.lineWidth = 3.2;
  for (let y = 0; y < h; y += stepY) {
    for (let x = 0; x < w; x += stepX) {
      ctx.beginPath();
      ctx.moveTo(x + stepX * 0.5, y + 3);
      ctx.lineTo(x + stepX - 3, y + stepY * 0.5);
      ctx.lineTo(x + stepX * 0.5, y + stepY - 3);
      ctx.lineTo(x + 3, y + stepY * 0.5);
      ctx.closePath();
      ctx.stroke();

      // Tiny gold glass rosette center
      ctx.fillStyle = 'rgba(255, 214, 130, 0.35)';
      ctx.beginPath();
      ctx.arc(x + stepX * 0.5, y + stepY * 0.5, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Heavy central horizontal transom & vertical casement divider
  ctx.fillStyle = '#24130b';
  ctx.fillRect(w * 0.5 - 6, 0, 12, h);
  ctx.fillRect(0, h * 0.42 - 6, w, 12);

  // Subtle brass bevel highlight along mullions
  ctx.strokeStyle = 'rgba(218, 174, 96, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  return setupTexture(c, true, 1, 1, maxAniso, true);
}

function makeCarpetTexture(maxAniso: number) {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rand = seededRand(305);

  // Deep royal crimson base
  ctx.fillStyle = '#6f172b';
  ctx.fillRect(0, 0, w, h);

  // Woven textile micro-grain
  for (let i = 0; i < 4500; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 210, 175, 0.045)' : 'rgba(22, 4, 10, 0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Outer multi-band antique gold & navy borders
  ctx.strokeStyle = '#d4a24c';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = '#1f2238';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.strokeStyle = '#e5be6d';
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 32, w - 64, h - 64);

  // Border floral repeat diamonds
  ctx.fillStyle = '#e6bd6c';
  for (let y = 42; y < h - 38; y += 22) {
    for (const x of [12, w - 12]) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let x = 32; x < w - 28; x += 22) {
    for (const y of [12, h - 12]) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Central inner medallion field
  ctx.fillStyle = '#851b32';
  ctx.fillRect(36, 36, w - 72, h - 72);

  // Repeating diamond lattice across field
  ctx.strokeStyle = 'rgba(224, 178, 86, 0.32)';
  ctx.lineWidth = 1.6;
  const step = 32;
  for (let y = 36; y < h - 36; y += step) {
    for (let x = 36; x < w - 36; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + step * 0.5, y);
      ctx.lineTo(x + step, y + step * 0.5);
      ctx.lineTo(x + step * 0.5, y + step);
      ctx.lineTo(x, y + step * 0.5);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Three ornate central medallions along the royal aisle
  for (const my of [h * 0.22, h * 0.5, h * 0.78]) {
    ctx.save();
    ctx.translate(w * 0.5, my);
    ctx.fillStyle = '#1d2238';
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(36, 0);
    ctx.lineTo(0, 44);
    ctx.lineTo(-36, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#e6be6d';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#d4a24c';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(19, 0);
    ctx.lineTo(0, 24);
    ctx.lineTo(-19, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#73162b';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return setupTexture(c, true, 1, 1, maxAniso, true);
}

function makeBarkTextures(maxAniso: number) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = b.height = size;
  const bCtx = b.getContext('2d')!;

  const rand = seededRand(411);
  ctx.fillStyle = '#4c3829';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);

  // Vertical rough bark ridges + knots
  for (let i = 0; i < 95; i++) {
    const x = rand() * size;
    const width = 2 + rand() * 7;
    const tone = Math.floor((rand() - 0.5) * 32);
    ctx.fillStyle = `rgb(${76 + tone},${56 + tone * 0.8},${41 + tone * 0.6})`;
    ctx.fillRect(x, 0, width, size);

    const bv = Math.max(20, Math.min(240, 128 + tone * 2.5));
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, 0, width, size);
  }

  // Horizontal palm/mango bark rings & cracks
  for (let i = 0; i < 42; i++) {
    const y = rand() * size;
    const len = 24 + rand() * 140;
    const x = rand() * size;
    ctx.fillStyle = 'rgba(24, 16, 10, 0.35)';
    ctx.fillRect(x, y, len, 2 + rand() * 2);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(x, y, len, 3);
  }

  return {
    color: setupTexture(c, true, 1, 3, maxAniso),
    bump: setupTexture(b, false, 1, 3, maxAniso),
  };
}

function makeThatchTextures(maxAniso: number) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = b.height = size;
  const bCtx = b.getContext('2d')!;

  const rand = seededRand(522);
  ctx.fillStyle = '#735b32';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  // Layered straw bundles running downward
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 14 + rand() * 34;
    const tone = Math.floor((rand() - 0.5) * 44);
    ctx.strokeStyle = `rgb(${128 + tone},${102 + tone * 0.85},${56 + tone * 0.6})`;
    ctx.lineWidth = 1.2 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 4, y + h);
    ctx.stroke();

    const bv = Math.max(25, Math.min(235, 130 + tone * 2));
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.lineWidth = 1.5;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + (rand() - 0.5) * 4, y + h);
    bCtx.stroke();
  }

  // Subtle horizontal reed shadow tiers
  for (let y = 32; y < size; y += 64) {
    ctx.fillStyle = 'rgba(30, 20, 8, 0.28)';
    ctx.fillRect(0, y, size, 6);
    bCtx.fillStyle = '#2e2e2e';
    bCtx.fillRect(0, y, size, 6);
  }

  return {
    color: setupTexture(c, true, 3, 2, maxAniso),
    bump: setupTexture(b, false, 3, 2, maxAniso),
  };
}

function makeDomeRibsBump(maxAniso: number) {
  const size = 256;
  const b = document.createElement('canvas');
  b.width = b.height = size;
  const ctx = b.getContext('2d')!;
  const ribs = 16;
  const rw = size / ribs;
  for (let i = 0; i < ribs; i++) {
    const g = ctx.createLinearGradient(i * rw, 0, (i + 1) * rw, 0);
    g.addColorStop(0, '#444444');
    g.addColorStop(0.2, '#b8b8b8');
    g.addColorStop(0.5, '#eaeaea');
    g.addColorStop(0.8, '#b8b8b8');
    g.addColorStop(1, '#444444');
    ctx.fillStyle = g;
    ctx.fillRect(i * rw, 0, rw, size);
  }
  return setupTexture(b, false, 2, 1, maxAniso);
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const sandstone = makeSandstoneTextures(maxAnisotropy);
  const marble = makeMarbleFloorTextures(maxAnisotropy);
  const creamPlasterColor = makeCreamPlasterTexture(maxAnisotropy);
  const woodDoor = makeWoodDoorTextures(maxAnisotropy);
  const grass = makeGrassTextures(maxAnisotropy);
  const sherwaniColor = makeSherwaniTexture(maxAnisotropy);
  const sareeColor = makeSareeTexture(maxAnisotropy);
  const contactShadow = makeContactShadowTexture(maxAnisotropy);
  const petalGlow = makePetalGlowTexture(maxAnisotropy);
  const waterNormal = makeWaterRippleTexture(maxAnisotropy);
  const moonSurface = makeMoonSurfaceTexture(maxAnisotropy);
  const moonHalo = makeMoonHaloTexture(maxAnisotropy);
  const kashfulPlume = makeKashfulPlumeTexture(maxAnisotropy);
  const jaliWindow = makeJaliWindowTexture(maxAnisotropy);
  const carpetColor = makeCarpetTexture(maxAnisotropy);
  const bark = makeBarkTextures(maxAnisotropy);
  const thatch = makeThatchTextures(maxAnisotropy);
  const domeRibsBump = makeDomeRibsBump(maxAnisotropy);

  const all: THREE.Texture[] = [
    sandstone.color,
    sandstone.bump,
    marble.color,
    marble.bump,
    creamPlasterColor,
    woodDoor.color,
    woodDoor.bump,
    grass.color,
    grass.bump,
    sherwaniColor,
    sareeColor,
    contactShadow,
    petalGlow,
    waterNormal,
    moonSurface,
    moonHalo,
    kashfulPlume,
    jaliWindow,
    carpetColor,
    bark.color,
    bark.bump,
    thatch.color,
    thatch.bump,
    domeRibsBump,
  ];

  return {
    sandstoneColor: sandstone.color,
    sandstoneBump: sandstone.bump,
    marbleFloorColor: marble.color,
    marbleFloorBump: marble.bump,
    creamPlasterColor,
    woodDoorColor: woodDoor.color,
    woodDoorBump: woodDoor.bump,
    grassColor: grass.color,
    grassBump: grass.bump,
    sherwaniColor,
    sareeColor,
    contactShadow,
    petalGlow,
    waterNormal,
    moonSurface,
    moonHalo,
    kashfulPlume,
    jaliWindow,
    carpetColor,
    barkColor: bark.color,
    barkBump: bark.bump,
    thatchColor: thatch.color,
    thatchBump: thatch.bump,
    domeRibsBump,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
