// Umumiy PBR materiallar va protsedural teksturalar
import * as THREE from 'three';

const shared = (m) => { m.userData.shared = true; return m; };

export const M = {
  chassis: shared(new THREE.MeshPhysicalMaterial({ color: 0x2b3038, metalness: 0.7, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.4 })),
  chassisBlue: shared(new THREE.MeshPhysicalMaterial({ color: 0x1d3550, metalness: 0.65, roughness: 0.35, clearcoat: 0.4 })),
  chassisLight: shared(new THREE.MeshPhysicalMaterial({ color: 0xd9dde2, metalness: 0.1, roughness: 0.35, clearcoat: 0.6 })),
  chassisRed: shared(new THREE.MeshPhysicalMaterial({ color: 0x8e1d17, metalness: 0.55, roughness: 0.35, clearcoat: 0.5 })),
  plastic: shared(new THREE.MeshStandardMaterial({ color: 0x15181d, metalness: 0.05, roughness: 0.55 })),
  plasticMid: shared(new THREE.MeshStandardMaterial({ color: 0x2a2e35, metalness: 0.1, roughness: 0.5 })),
  steel: shared(new THREE.MeshStandardMaterial({ color: 0xaab2bc, metalness: 1, roughness: 0.28 })),
  darkSteel: shared(new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.9, roughness: 0.4 })),
  rack: shared(new THREE.MeshStandardMaterial({ color: 0x16191e, metalness: 0.75, roughness: 0.45 })),
  port: shared(new THREE.MeshStandardMaterial({ color: 0x050607, metalness: 0.2, roughness: 0.9 })),
  portMetal: shared(new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 1, roughness: 0.25 })),
  glass: shared(new THREE.MeshPhysicalMaterial({ color: 0x9fc6ff, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false })),
  wood: null,
  desk: shared(new THREE.MeshPhysicalMaterial({ color: 0x3b2f26, metalness: 0, roughness: 0.55, clearcoat: 0.3 })),
  deskLeg: shared(new THREE.MeshStandardMaterial({ color: 0x23272d, metalness: 0.9, roughness: 0.35 })),
  rubber: shared(new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.85 })),
  white: shared(new THREE.MeshPhysicalMaterial({ color: 0xf2f4f7, roughness: 0.3, clearcoat: 0.6 })),
  cloud: shared(new THREE.MeshPhysicalMaterial({ color: 0x9fb4cc, roughness: 0.75, transparent: true, opacity: 0.9, sheen: 0.4, sheenColor: new THREE.Color(0x5577aa) })),
};

const ledCache = new Map();
export function ledMat(color, intensity = 3) {
  const key = color + ':' + intensity;
  if (!ledCache.has(key)) {
    const c = new THREE.Color(color).multiplyScalar(intensity);
    ledCache.set(key, shared(new THREE.MeshBasicMaterial({ color: c, toneMapped: false })));
  }
  return ledCache.get(key);
}

/** Ventilyatsiya teshiklari va matnli old panel */
export function faceplate(w, h, draw, opts = {}) {
  const scale = opts.scale ?? 256;
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * scale);
  cv.height = Math.round(h * scale);
  const g = cv.getContext('2d');
  draw(g, cv.width, cv.height);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function drawVents(g, x, y, w, h, r = 3, gap = 9) {
  g.fillStyle = 'rgba(0,0,0,0.75)';
  for (let yy = y; yy < y + h; yy += gap) {
    const off = ((yy - y) / gap) % 2 ? gap / 2 : 0;
    for (let xx = x + off; xx < x + w; xx += gap) {
      g.beginPath();
      g.arc(xx, yy, r, 0, Math.PI * 2);
      g.fill();
    }
  }
}

export function brushed(g, w, h, base = '#2f353d') {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < h; i += 1) {
    const a = Math.random() * 0.06;
    g.fillStyle = `rgba(255,255,255,${a})`;
    g.fillRect(0, i, w, 1);
  }
}

export function text(g, str, x, y, size, color = '#cfd6df', weight = 600, align = 'left', font = 'Inter, Segoe UI, sans-serif') {
  g.font = `${weight} ${size}px ${font}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(str, x, y);
}
