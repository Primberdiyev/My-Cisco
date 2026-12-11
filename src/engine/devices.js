// Protsedural 3D qurilma modellari: router, switch, PC, server, firewall, AP, bulut...
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, ledMat, faceplate, drawVents, brushed, text } from './materials.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function rbox(w, h, d, mat, r = 0.03) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), mat);
  return m;
}
function box(w, h, d, mat) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
}
function cyl(rt, rb, h, mat, seg = 20) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
}
function plane(w, h, map, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({ map, roughness: opts.roughness ?? 0.45, metalness: opts.metalness ?? 0.5, ...opts.extra });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

// RJ45 uyasi (old tomonga qaragan)
function rj45(parent, x, y, z) {
  const g = new THREE.Group();
  const shell = box(0.13, 0.11, 0.04, M.portMetal);
  const hole = box(0.105, 0.085, 0.05, M.port);
  hole.position.z = 0.005;
  g.add(shell, hole);
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function led(parent, x, y, z, color = 0x35ff7a, r = 0.022) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), ledMat(color));
  m.position.set(x, y, z);
  m.scale.z = 0.5;
  parent.add(m);
  return m;
}

function stand(dev, h = 0.95, w = 3.0, d = 1.4) {
  const g = new THREE.Group();
  const post = (x, z) => { const p = box(0.07, h, 0.07, M.rack); p.position.set(x, h / 2, z); g.add(p); };
  post(-w / 2, -d / 2); post(w / 2, -d / 2); post(-w / 2, d / 2); post(w / 2, d / 2);
  const shelf = box(w + 0.07, 0.04, d + 0.07, M.rack);
  shelf.position.y = h;
  const low = box(w + 0.07, 0.04, d + 0.07, M.rack);
  low.position.y = 0.12;
  g.add(shelf, low);
  // oyoqchalar
  for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) {
    const f = cyl(0.05, 0.06, 0.03, M.rubber, 10);
    f.position.set(x, 0.015, z);
    g.add(f);
  }
  dev.group.add(g);
  return h + 0.02;
}

// ---------------- Router ----------------
function buildRouter(dev, o) {
  const red = o.kind === 'firewall';
  const base = o.stand === false ? 0 : stand(dev, 0.95, 2.3, 1.5);
  const W = 2.1, H = 0.46, D = 1.35;
  const body = rbox(W, H, D, red ? M.chassisRed : M.chassis, 0.04);
  body.position.y = base + H / 2;
  dev.group.add(body);
  // old panel
  const tex = faceplate(W, H, (g, w, h) => {
    brushed(g, w, h, red ? '#7a1913' : '#2c3239');
    drawVents(g, 18, 18, w * 0.33, h - 30, 3.2, 10);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(w * 0.42, 10, 2, h - 20);
    text(g, red ? 'FIREWALL' : 'ROUTER', w * 0.45, h * 0.28, 22, '#e6ebf1', 800);
    text(g, red ? 'NGFW 5500 SERIES' : 'ISR 4300 SERIES', w * 0.45, h * 0.5, 12, 'rgba(230,235,241,0.65)', 600);
    text(g, 'SYS', w * 0.45 + 18, h * 0.78, 10, 'rgba(230,235,241,0.7)', 700);
    text(g, 'PWR', w * 0.45 + 62, h * 0.78, 10, 'rgba(230,235,241,0.7)', 700);
    text(g, 'G0/0     G0/1     G0/2     S0/0/0   S0/0/1', w * 0.66, h * 0.16, 10, 'rgba(230,235,241,0.6)', 600);
    if (red) {
      g.strokeStyle = 'rgba(255,220,200,0.9)'; g.lineWidth = 3;
      const cx = w * 0.95, cy = h * 0.45;
      g.beginPath(); g.moveTo(cx, cy - 26); g.lineTo(cx + 20, cy - 16); g.lineTo(cx + 16, cy + 12); g.lineTo(cx, cy + 24); g.lineTo(cx - 16, cy + 12); g.lineTo(cx - 20, cy - 16); g.closePath(); g.stroke();
    }
  });
  const fp = plane(W - 0.04, H - 0.04, tex, { metalness: 0.6, roughness: 0.4 });
  fp.position.set(0, base + H / 2, D / 2 + 0.002);
  dev.group.add(fp);
  const fz = D / 2 + 0.02;
  led(dev.group, -W / 2 + W * 0.45 + 0.02, base + H * 0.22, fz, 0x35ff7a);
  led(dev.group, -W / 2 + W * 0.45 + 0.19, base + H * 0.22, fz, 0x35ff7a);
  // portlar
  dev.ports = [];
  const names = ['G0/0', 'G0/1', 'G0/2'];
  names.forEach((n, i) => {
    const x = -W / 2 + W * 0.66 + i * 0.19 - 0.04;
    rj45(dev.group, x, base + H * 0.55, fz);
    const l = led(dev.group, x, base + H * 0.82, fz, 0x35ff7a, 0.017);
    l.visible = false;
    dev.ports.push({ name: n, type: 'eth', local: V(x, base + H * 0.55, fz + 0.02), dir: V(0, 0, 1), led: l });
  });
  ['S0/0/0', 'S0/0/1'].forEach((n, i) => {
    const x = -W / 2 + W * 0.66 + (3 + i) * 0.19;
    const s = box(0.16, 0.08, 0.04, M.darkSteel);
    s.position.set(x, base + H * 0.55, fz);
    dev.group.add(s);
    const l = led(dev.group, x, base + H * 0.82, fz, 0xffc24a, 0.017);
    l.visible = false;
    dev.ports.push({ name: n, type: 'serial', local: V(x, base + H * 0.55, fz + 0.02), dir: V(0, 0, 1), led: l });
  });
  if (o.wireless) {
    for (const x of [-0.8, 0.8]) {
      const a = cyl(0.03, 0.04, 0.7, M.rubber, 10);
      a.position.set(x, base + H + 0.35, -D / 2 + 0.1);
      a.rotation.z = x < 0 ? 0.15 : -0.15;
      dev.group.add(a);
    }
  }
  dev.height = base + H + 0.1;
  dev.antenna = V(0, base + H + 0.4, 0);
  dev.blinkers = [];
}

// ---------------- Switch ----------------
function buildSwitch(dev, o) {
  const l3 = o.kind === 'l3switch';
  const base = o.stand === false ? 0 : stand(dev, 0.95, 3.1, 1.4);
  const W = 2.9, H = 0.3, D = 1.25;
  const body = rbox(W, H, D, l3 ? M.chassisBlue : M.chassis, 0.03);
  body.position.y = base + H / 2;
  dev.group.add(body);
  const tex = faceplate(W, H, (g, w, h) => {
    brushed(g, w, h, l3 ? '#1f3a57' : '#2c3239');
    text(g, l3 ? 'L3 SWITCH' : 'SWITCH', 16, h * 0.3, 15, '#e6ebf1', 800);
    text(g, l3 ? '3650-24PS' : '2960-24TT', 16, h * 0.62, 10, 'rgba(230,235,241,0.65)', 600);
    drawVents(g, w - 90, 10, 80, h - 18, 2.4, 8);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    for (let gi = 0; gi < 4; gi++) g.fillRect(w * 0.17 + gi * w * 0.165 - 6, 6, w * 0.155, h - 12);
  });
  const fp = plane(W - 0.03, H - 0.03, tex, { metalness: 0.6, roughness: 0.4 });
  fp.position.set(0, base + H / 2, D / 2 + 0.002);
  dev.group.add(fp);
  const fz = D / 2 + 0.02;
  led(dev.group, -W / 2 + 0.09, base + H * 0.15, fz, 0x35ff7a, 0.016);
  dev.ports = [];
  // 24 port: 4 guruh x 6 (2 qator x 3)
  const portLeds = [];
  for (let i = 0; i < 24; i++) {
    const grp = Math.floor(i / 6), inG = i % 6;
    const col = Math.floor(inG / 2), row = inG % 2;
    const x = -W / 2 + W * 0.17 + grp * W * 0.165 + col * 0.15 + 0.08;
    const y = base + (row === 0 ? H * 0.68 : H * 0.3);
    rj45(dev.group, x, y, fz);
    const l = led(dev.group, x + 0.055, y + (row === 0 ? 0.075 : -0.075), fz, 0x35ff7a, 0.013);
    l.visible = false;
    portLeds.push(l);
    dev.ports.push({ name: `Fa0/${i + 1}`, type: 'eth', local: V(x, y, fz + 0.02), dir: V(0, 0, 1), led: l });
  }
  // uplink SFP
  for (let i = 0; i < 2; i++) {
    const x = -W / 2 + W * 0.84 + i * 0.17;
    const s = box(0.12, 0.08, 0.04, M.portMetal);
    s.position.set(x, base + H * 0.5, fz);
    dev.group.add(s);
    const l = led(dev.group, x, base + H * 0.85, fz, 0x35ff7a, 0.013);
    l.visible = false;
    dev.ports.push({ name: `Gi0/${i + 1}`, type: 'eth', local: V(x, base + H * 0.5, fz + 0.02), dir: V(0, 0, 1), led: l });
  }
  // portlarni tartib: avval 1..24 (gi uplink oxirida)
  dev.height = base + H + 0.1;
  dev.antenna = V(0, base + H + 0.3, 0);
}

// ---------------- Desk + PC ----------------
function desk(dev, w = 2.3, d = 1.15, h = 0.9) {
  const top = rbox(w, 0.06, d, M.desk, 0.02);
  top.position.y = h;
  dev.group.add(top);
  for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) {
    const leg = box(0.06, h, d - 0.15, M.deskLeg);
    leg.position.set(x, h / 2, 0);
    dev.group.add(leg);
    const foot = box(0.12, 0.03, d - 0.05, M.deskLeg);
    foot.position.set(x, 0.015, 0);
    dev.group.add(foot);
  }
  return h + 0.03;
}

function makeScreen(dev, w, h, res = 512) {
  const cv = document.createElement('canvas');
  cv.width = res;
  cv.height = Math.round((res * h) / w);
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  const scr = {
    mesh, cv, g, tex,
    desktop(lines = []) {
      const W = cv.width, H = cv.height;
      const grd = g.createLinearGradient(0, 0, W, H);
      grd.addColorStop(0, '#0d3b66'); grd.addColorStop(0.6, '#145da0'); grd.addColorStop(1, '#2e8bc0');
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.beginPath(); g.arc(W * 0.8, H * 0.3, H * 0.45, 0, 7); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, H - 22, W, 22);
      text(g, '⊞', 14, H - 11, 14, '#fff', 400);
      text(g, dev.name, W / 2, H * 0.38, Math.round(H * 0.14), '#fff', 800, 'center');
      lines.forEach((l, i) => text(g, l, W / 2, H * 0.58 + i * H * 0.1, Math.round(H * 0.075), 'rgba(255,255,255,0.9)', 600, 'center', 'JetBrains Mono, Menlo, monospace'));
      tex.needsUpdate = true;
    },
    term(lines, title = 'Command Prompt') {
      const W = cv.width, H = cv.height;
      g.fillStyle = '#0b0f14'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1f2630'; g.fillRect(0, 0, W, 20);
      text(g, title, 8, 10, 11, '#cfd6df', 600);
      const fs = Math.max(11, Math.round(H / 16));
      const max = Math.floor((H - 26) / (fs * 1.25));
      lines.slice(-max).forEach((l, i) => text(g, l, 8, 30 + i * fs * 1.25, fs, l.startsWith('!') ? '#ff6b6b' : '#7dff9b', 500, 'left', 'JetBrains Mono, Menlo, monospace'));
      tex.needsUpdate = true;
    },
    off() { g.fillStyle = '#050608'; g.fillRect(0, 0, cv.width, cv.height); tex.needsUpdate = true; },
  };
  return scr;
}

function buildPC(dev, o) {
  const top = desk(dev);
  // monitor
  const mon = new THREE.Group();
  const bez = rbox(1.5, 0.92, 0.06, M.plastic, 0.02);
  bez.position.y = 0.62;
  mon.add(bez);
  const scr = (dev.screen = makeScreen(dev, 1.42, 0.82));
  scr.mesh.position.set(0, 0.63, 0.032);
  mon.add(scr.mesh);
  const neck = box(0.08, 0.4, 0.05, M.darkSteel);
  neck.position.set(0, 0.2, -0.06);
  mon.add(neck);
  const foot = rbox(0.5, 0.025, 0.3, M.darkSteel, 0.01);
  foot.position.set(0, 0.012, -0.02);
  mon.add(foot);
  mon.position.set(0, top, -0.25);
  dev.group.add(mon);
  // klaviatura va sichqoncha
  const kb = rbox(0.95, 0.03, 0.3, M.plasticMid, 0.01);
  kb.position.set(-0.1, top + 0.015, 0.25);
  dev.group.add(kb);
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.26), new THREE.MeshStandardMaterial({ map: faceplate(0.9, 0.26, (g, w, h) => {
    g.fillStyle = '#1b1f25'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a414b';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) g.fillRect(4 + c * (w / 15), 4 + r * (h / 5), w / 15 - 4, h / 5 - 4);
  }), roughness: 0.6 }));
  keys.rotation.x = -Math.PI / 2;
  keys.position.set(-0.1, top + 0.032, 0.25);
  dev.group.add(keys);
  const mouse = rbox(0.1, 0.04, 0.16, M.plasticMid, 0.02);
  mouse.position.set(0.6, top + 0.02, 0.27);
  dev.group.add(mouse);
  // tizim bloki (stol yonida, polda)
  const tw = 0.42, th = 0.95, td = 0.95;
  const tower = rbox(tw, th, td, M.chassis, 0.03);
  tower.position.set(1.45, th / 2 + 0.02, 0);
  dev.group.add(tower);
  const strip = box(0.02, 0.6, 0.01, ledMat(0x4aa3ff, 2.5));
  strip.position.set(1.45 - tw / 2 + 0.06, th / 2 + 0.05, td / 2 + 0.005);
  dev.group.add(strip);
  const pbtn = led(dev.group, 1.45 + 0.08, th - 0.1, td / 2 + 0.01, 0xffffff, 0.025);
  dev.statusLed = pbtn;
  dev.ports = [{ name: 'Fa0', type: 'eth', local: V(1.45, 0.3, -td / 2 - 0.02), dir: V(0, 0, -1) }];
  dev.height = top + 1.05;
  dev.antenna = V(1.45, th + 0.1, 0);
  scr.desktop(o.ip ? [o.ip] : []);
}

function buildLaptop(dev, o) {
  const top = desk(dev, 1.7, 1.0, 0.9);
  const lap = new THREE.Group();
  const baseM = rbox(1.0, 0.04, 0.7, M.steel, 0.015);
  baseM.position.y = 0.02;
  lap.add(baseM);
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.35), new THREE.MeshStandardMaterial({ color: 0x1b1f25, roughness: 0.7 }));
  kb.rotation.x = -Math.PI / 2;
  kb.position.set(0, 0.041, -0.05);
  lap.add(kb);
  const lid = new THREE.Group();
  const lidM = rbox(1.0, 0.66, 0.025, M.steel, 0.015);
  lidM.position.y = 0.33;
  lid.add(lidM);
  const scr = (dev.screen = makeScreen(dev, 0.92, 0.58));
  scr.mesh.position.set(0, 0.34, 0.014);
  lid.add(scr.mesh);
  lid.position.set(0, 0.04, -0.34);
  lid.rotation.x = -0.25;
  lap.add(lid);
  lap.position.set(0, top, 0);
  dev.group.add(lap);
  dev.ports = [{ name: 'Fa0', type: 'eth', local: V(-0.5, top + 0.02, 0), dir: V(-1, 0, 0) }];
  dev.height = top + 0.85;
  dev.antenna = V(0, top + 0.7, -0.3);
  scr.desktop(o.ip ? [o.ip] : []);
}

// ---------------- Server shkafi ----------------
function buildServer(dev, o) {
  const W = 1.2, H = 2.3, D = 1.15;
  const g = dev.group;
  const frame = new THREE.Group();
  const side = (x) => { const s = box(0.04, H, D, M.rack); s.position.set(x, H / 2, 0); frame.add(s); };
  side(-W / 2); side(W / 2);
  const topP = box(W, 0.06, D, M.rack); topP.position.y = H; frame.add(topP);
  const back = box(W, H, 0.03, M.rack); back.position.set(0, H / 2, -D / 2); frame.add(back);
  const bottom = box(W, 0.1, D, M.rack); bottom.position.y = 0.05; frame.add(bottom);
  // tepa yorlig'i
  const plate = plane(W - 0.1, 0.16, faceplate(W - 0.1, 0.16, (c, w, h) => {
    c.fillStyle = '#0d1117'; c.fillRect(0, 0, w, h);
    text(c, (o.role || 'SERVER').toUpperCase(), w / 2, h / 2, 22, '#9fd3ff', 800, 'center');
  }), { metalness: 0.2 });
  plate.position.set(0, H - 0.12, D / 2 + 0.005);
  frame.add(plate);
  g.add(frame);
  // ichidagi serverlar
  const leds = [];
  const units = o.units ?? 5;
  for (let i = 0; i < units; i++) {
    const uh = 0.26;
    const y = 0.35 + i * (uh + 0.08);
    const s = rbox(W - 0.12, uh, D - 0.12, M.chassis, 0.015);
    s.position.set(0, y, 0);
    g.add(s);
    const fpT = faceplate(W - 0.12, uh, (c, w, h) => {
      brushed(c, w, h, '#2a3038');
      drawVents(c, w * 0.38, 8, w * 0.58, h - 14, 2.6, 8);
      c.fillStyle = '#11151a';
      for (let b = 0; b < 4; b++) c.fillRect(8 + b * 22, 8, 18, h - 16);
    });
    const p = plane(W - 0.13, uh - 0.01, fpT, { metalness: 0.6 });
    p.position.set(0, y, (D - 0.12) / 2 + 0.002);
    g.add(p);
    for (let k = 0; k < 4; k++) {
      const l = led(g, -W / 2 + 0.12 + k * 0.075, y + 0.08, (D - 0.12) / 2 + 0.01, k === 0 ? 0x35ff7a : 0x4aa3ff, 0.014);
      leds.push(l);
    }
  }
  // shisha eshik
  const door = box(W - 0.02, H - 0.1, 0.02, M.glass);
  door.position.set(0, H / 2, D / 2 + 0.02);
  g.add(door);
  const handle = box(0.03, 0.3, 0.04, M.steel);
  handle.position.set(W / 2 - 0.08, H / 2, D / 2 + 0.05);
  g.add(handle);
  dev.blinkers = leds;
  dev.ports = [0, 1, 2, 3].map((i) => ({ name: `NIC${i}`, type: 'eth', local: V(-0.3 + i * 0.2, 0.18, D / 2 + 0.06), dir: V(0, 0, 1) }));
  dev.height = H + 0.15;
  dev.antenna = V(0, H, 0);
  dev.stage.loop((dt, t) => {
    if (Math.random() < 0.15) {
      const l = leds[(Math.random() * leds.length) | 0];
      l.visible = !l.visible;
    }
  });
}

// ---------------- Bulut (Internet) ----------------
function buildCloud(dev, o) {
  const g = new THREE.Group();
  const puffs = [[0, 0, 0, 1.0], [1.0, -0.15, 0.1, 0.8], [-1.0, -0.2, 0, 0.78], [0.45, 0.45, -0.1, 0.75], [-0.5, 0.35, 0.1, 0.7], [1.7, -0.35, 0, 0.5], [-1.7, -0.38, 0, 0.5], [0, -0.3, 0.45, 0.7]];
  for (const [x, y, z, r] of puffs) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), M.cloud);
    s.position.set(x, y, z);
    g.add(s);
  }
  g.position.y = 2.4;
  g.scale.setScalar(o.scale ?? 1);
  dev.group.add(g);
  const base = cyl(0.04, 0.04, 1.6, M.darkSteel, 8);
  base.position.y = 0.8;
  dev.group.add(base);
  dev.stage.loop((dt, t) => { g.position.y = 2.4 + Math.sin(t * 0.8) * 0.06; });
  dev.ports = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i / 6) * Math.PI * 2;
    return { name: `L${i}`, type: 'any', local: V(Math.cos(a) * 0.12, 0.15, Math.sin(a) * 0.12), dir: V(Math.cos(a), 0, Math.sin(a)) };
  });
  dev.height = 3.6;
  dev.antenna = V(0, 2.2, 0);
}

// ---------------- Access Point ----------------
function buildAP(dev, o) {
  const pole = cyl(0.05, 0.06, 2.2, M.darkSteel, 12);
  pole.position.y = 1.1;
  dev.group.add(pole);
  const foot = cyl(0.35, 0.4, 0.06, M.darkSteel, 24);
  foot.position.y = 0.03;
  dev.group.add(foot);
  const disc = cyl(0.5, 0.55, 0.12, M.white, 48);
  disc.position.y = 2.26;
  dev.group.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.015, 8, 48), ledMat(0x4aa3ff, 3));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.33;
  dev.group.add(ring);
  dev.statusLed = ring;
  dev.ports = [{ name: 'G0', type: 'eth', local: V(0, 0.12, 0.08), dir: V(0, 0, 1) }];
  dev.height = 2.6;
  dev.antenna = V(0, 2.3, 0);
}

// ---------------- Uyali aloqa minorasi ----------------
function buildTower(dev, o) {
  const H = 5.5;
  const g = dev.group;
  const legs = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  for (const [x, z] of legs) {
    const l = cyl(0.035, 0.05, H, M.steel, 8);
    l.position.set(x * 0.6, H / 2, z * 0.6);
    l.rotation.z = -x * 0.08;
    l.rotation.x = z * 0.08;
    g.add(l);
  }
  for (let i = 1; i < 9; i++) {
    const y = (i * H) / 9;
    const s = 0.6 * (1 - y / H * 0.6);
    const r = new THREE.Mesh(new THREE.TorusGeometry(s * 0.72, 0.015, 4, 4), M.steel);
    r.rotation.x = Math.PI / 2;
    r.rotation.z = Math.PI / 4;
    r.position.y = y;
    g.add(r);
  }
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const p = rbox(0.18, 0.9, 0.08, M.white, 0.02);
    p.position.set(Math.cos(a) * 0.35, H - 0.4, Math.sin(a) * 0.35);
    p.rotation.y = -a + Math.PI / 2;
    g.add(p);
  }
  const beacon = led(g, 0, H + 0.1, 0, 0xff3b3b, 0.06);
  dev.stage.loop((dt, t) => { beacon.visible = Math.sin(t * 4) > 0; });
  dev.ports = [{ name: 'BH', type: 'any', local: V(0, 0.2, 0.4), dir: V(0, 0, 1) }];
  dev.height = H + 0.4;
  dev.antenna = V(0, H - 0.4, 0);
}

function buildPhone(dev, o) {
  const st = cyl(0.25, 0.3, 1.0, M.plasticMid, 24);
  st.position.y = 0.5;
  dev.group.add(st);
  const ph = rbox(0.42, 0.85, 0.05, M.plastic, 0.06);
  ph.position.set(0, 1.5, 0);
  ph.rotation.x = -0.25;
  dev.group.add(ph);
  const scr = (dev.screen = makeScreen(dev, 0.38, 0.78, 256));
  scr.mesh.position.set(0, 1.5, 0.03);
  scr.mesh.rotation.x = -0.25;
  scr.mesh.translateZ(0.0);
  dev.group.add(scr.mesh);
  dev.ports = [{ name: 'radio', type: 'any', local: V(0, 1.0, 0), dir: V(0, 0, 1) }];
  dev.height = 2.1;
  dev.antenna = V(0, 1.6, 0);
  scr.desktop([]);
}

function buildPrinter(dev, o) {
  const top = desk(dev, 1.6, 1.0, 0.8);
  const b = rbox(1.0, 0.45, 0.75, M.chassisLight, 0.05);
  b.position.y = top + 0.225;
  dev.group.add(b);
  const tray = box(0.7, 0.02, 0.35, M.plasticMid);
  tray.position.set(0, top + 0.47, 0.1);
  dev.group.add(tray);
  const paper = box(0.55, 0.01, 0.3, M.white);
  paper.position.set(0, top + 0.49, 0.15);
  dev.group.add(paper);
  led(dev.group, 0.38, top + 0.36, 0.38, 0x35ff7a);
  dev.ports = [{ name: 'Fa0', type: 'eth', local: V(0, top + 0.1, -0.4), dir: V(0, 0, -1) }];
  dev.height = top + 0.8;
  dev.antenna = V(0, top + 0.5, 0);
}

// Hacker / tajovuzkor (qizil PC)
function buildHacker(dev, o) {
  buildLaptop(dev, o);
  const hood = new THREE.PointLight(0xff3b3b, 4, 4);
  hood.position.set(0, 2, 0.6);
  dev.group.add(hood);
  dev.screen.term(['$ nmap -sS 10.0.0.0/24', '$ hping3 --flood ...'], 'root@kali');
}

const BUILDERS = {
  router: buildRouter, firewall: buildRouter, switch: buildSwitch, l3switch: buildSwitch,
  pc: buildPC, laptop: buildLaptop, server: buildServer, cloud: buildCloud, ap: buildAP,
  tower: buildTower, phone: buildPhone, printer: buildPrinter, hacker: buildHacker,
};

export const KIND_UZ = {
  router: 'Marshrutizator (Router)', firewall: 'Tarmoqlararo ekran (Firewall)', switch: 'Kommutator (Switch)', l3switch: 'L3 Kommutator',
  pc: 'Ishchi stansiya (PC)', laptop: 'Noutbuk', server: 'Server', cloud: 'Internet / WAN', ap: 'Simsiz kirish nuqtasi (AP)',
  tower: 'Tayanch stansiya (BTS)', phone: 'Smartfon', printer: 'Tarmoq printeri', hacker: 'Tajovuzkor',
};

/** yangi boshlovchilar uchun sodda izohlar */
export const KIND_PLAIN = {
  router: ['🧭', 'Router (marshrutizator)', 'turli tarmoqlarni bog‘laydi va paketga yo‘l tanlaydi — pochta saralash markazi kabi.'],
  firewall: ['🛡', 'Firewall (himoya devori)', 'trafikni qoidalar bo‘yicha tekshirib, xavflisini to‘xtatadi — binoga kirishdagi qo‘riqchi kabi.'],
  switch: ['🔀', 'Switch (kommutator)', 'bitta tarmoq ichidagi kompyuterlarni ulaydi va ma’lumotni aynan kerakli kompyuterga yetkazadi.'],
  l3switch: ['🔀', 'L3 switch', 'switch va routerning birlashmasi: ham ulaydi, ham tarmoqlar orasida yo‘naltiradi.'],
  pc: ['🖥', 'Kompyuter (PC)', 'foydalanuvchining ish joyi — ma’lumot yuboradi va qabul qiladi.'],
  laptop: ['💻', 'Noutbuk', 'ko‘chma kompyuter, ko‘pincha Wi-Fi orqali ulanadi.'],
  server: ['🗄', 'Server', 'boshqa kompyuterlarga xizmat ko‘rsatuvchi kuchli kompyuter (sayt, pochta, manzil berish va h.k.).'],
  cloud: ['☁', 'Internet / tashqi tarmoq', 'bizning tarmog‘imizdan tashqaridagi butun dunyo tarmog‘i.'],
  ap: ['📶', 'Wi-Fi kirish nuqtasi', 'simsiz qurilmalarni radio to‘lqinlar orqali tarmoqqa ulaydi.'],
  tower: ['📡', 'Uyali aloqa minorasi', 'telefonlarni mobil tarmoqqa ulaydi (4G/5G).'],
  phone: ['📱', 'Smartfon', 'mobil qurilma — Wi-Fi yoki uyali aloqa orqali ulanadi.'],
  printer: ['🖨', 'Tarmoq printeri', 'tarmoqdagi hamma foydalana oladigan printer.'],
  hacker: ['🕵', 'Tajovuzkor (xaker)', 'tarmoqqa ruxsatsiz kirishga yoki zarar yetkazishga urinayotgan shaxs.'],
};

export class Device {
  constructor(stage, kind, opts = {}) {
    this.stage = stage;
    this.kind = kind;
    this.name = opts.name ?? kind;
    this.info = { ...(opts.info || {}) };
    for (const k of ['ip', 'mask', 'gw', 'mac', 'vlan', 'ipv6', 'role']) if (opts[k] !== undefined) this.info[k] = opts[k];
    this.group = new THREE.Group();
    this.group.userData.device = this;
    this.usedPorts = new Set();
    this.links = [];
    BUILDERS[kind](this, { ...opts, kind });
    this.group.traverse((o) => {
      if (o.isMesh && !o.material.transparent && !(o.material.isMeshBasicMaterial)) { o.castShadow = true; o.receiveShadow = true; }
    });
    const p = opts.pos ?? [0, 0];
    this.group.position.set(p[0], p.length === 3 ? p[1] : 0, p.length === 3 ? p[2] : p[1]);
    if (opts.rot !== undefined) this.group.rotation.y = THREE.MathUtils.degToRad(opts.rot);
    stage.world.add(this.group);
    stage.pickables.push(this.group);

    // holat halqasi (VLAN rangi, tanlash)
    const FP = { router: 1.45, firewall: 1.45, switch: 1.65, l3switch: 1.65, pc: 1.55, laptop: 1.05, server: 0.95, cloud: 1.9, ap: 0.7, tower: 0.9, phone: 0.5, printer: 1.0, hacker: 1.05 };
    const r = opts.footprint ?? FP[kind] ?? 1.2;
    this.ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(r * 1.05, r * 1.15, 64),
      new THREE.MeshBasicMaterial({ color: 0x4aa3ff, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })
    );
    this.ringMesh.rotation.x = -Math.PI / 2;
    this.ringMesh.position.y = 0.02;
    this.group.add(this.ringMesh);

    this.labelObj = stage.label('', 'lbl');
    this.labelObj.position.set(0, this.height + 0.35, 0);
    this.group.add(this.labelObj);
    this.badges = [];
    this.updateLabel();
  }

  get pos() { return this.group.position; }

  updateLabel() {
    const i = this.info;
    const lines = [];
    if (i.ip) lines.push(`<span class="ip">${i.ip}${i.prefix ? '/' + i.prefix : ''}</span>`);
    if (i.ipv6) lines.push(`<span class="ip v6">${i.ipv6}</span>`);
    if (i.role) lines.push(`<span class="role">${i.role}</span>`);
    if (i.vlan) lines.push(`<span class="vlan" style="--c:${i.vlanColor || '#4aa3ff'}">VLAN ${i.vlan}</span>`);
    const badges = this.badges.map((b) => `<span class="badge" style="--c:${b.color}">${b.text}</span>`).join('');
    this.labelObj.element.innerHTML = `<b>${this.name}</b>${lines.join('')}${badges ? `<div class="badges">${badges}</div>` : ''}`;
  }

  set(info) {
    Object.assign(this.info, info);
    if (this.screen && info.ip !== undefined && !this.kind.match(/hacker/)) this.screen.desktop([this.info.ip || 'IP yo‘q']);
    this.updateLabel();
    return this;
  }

  badge(text, color = '#35ff7a') {
    this.badges = this.badges.filter((b) => b.text !== text);
    if (text) this.badges.push({ text, color });
    this.updateLabel();
  }
  clearBadges() { this.badges = []; this.updateLabel(); }

  ring(color, opacity = 0.85) {
    const m = this.ringMesh.material;
    if (!color) { m.opacity = 0; return; }
    m.color.set(color).multiplyScalar(2);
    m.opacity = opacity;
  }

  /** port tanlash va dunyo koordinatalari */
  takePort(type = 'eth', name) {
    let p;
    if (name) p = this.ports.find((x) => x.name === name);
    if (!p) p = this.ports.find((x) => !this.usedPorts.has(x) && (x.type === type || x.type === 'any'));
    if (!p) p = this.ports.find((x) => !this.usedPorts.has(x));
    if (!p) p = this.ports[this.ports.length - 1];
    this.usedPorts.add(p);
    if (p.led) p.led.visible = true;
    return p;
  }
  portWorld(p) {
    this.group.updateMatrixWorld(true);
    return {
      pos: p.local.clone().applyMatrix4(this.group.matrixWorld),
      dir: p.dir.clone().applyQuaternion(this.group.quaternion).normalize(),
    };
  }
  antennaWorld() {
    this.group.updateMatrixWorld(true);
    return this.antenna.clone().applyMatrix4(this.group.matrixWorld);
  }

  /** port LED faolligi */
  activity(port) {
    const l = port?.led;
    if (!l || this.stage.instant) return;
    let n = 0;
    const stop = this.stage.loop((dt) => {
      n += dt;
      l.visible = Math.floor(n * 20) % 2 === 0;
      if (n > 0.5) { l.visible = true; stop(); }
    });
  }

  /** poldagi kengayuvchi to'lqin */
  pulse(color = 0x4aa3ff, size = 2.5) {
    if (this.stage.instant) return;
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1, 64),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.5), transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.03;
    this.group.add(m);
    let t = 0;
    const stop = this.stage.loop((dt) => {
      t += dt;
      const k = t / 0.9;
      m.scale.setScalar(0.5 + k * size);
      m.material.opacity = 0.9 * (1 - k);
      if (k >= 1) { stop(); this.group.remove(m); m.geometry.dispose(); m.material.dispose(); }
    });
  }

  /** qurilmani yoqish/o'chirish ko'rinishi */
  power(on) {
    this.off = !on;
    if (this.screen) on ? this.screen.desktop(this.info.ip ? [this.info.ip] : []) : this.screen.off();
    if (this.statusLed) this.statusLed.visible = on;
    this.group.traverse((o) => { if (o.isMesh && o.material.isMeshBasicMaterial && o !== this.ringMesh) o.visible = on; });
  }
}
