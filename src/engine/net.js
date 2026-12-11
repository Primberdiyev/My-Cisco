// Kabellar (Link) va paketlar (Packet)
import * as THREE from 'three';
import { Abort, ease } from './stage.js';

const CABLE = {
  eth: { color: 0x2f6bd0, r: 0.042, name: 'Ethernet (to‘g‘ri)' },
  cross: { color: 0xd8a01c, r: 0.042, name: 'Ethernet (kross)' },
  serial: { color: 0xc8352e, r: 0.048, name: 'Serial (WAN)' },
  fiber: { color: 0xff8a1e, r: 0.034, name: 'Optik tola' },
  console: { color: 0x7cc8ff, r: 0.036, name: 'Konsol kabeli' },
  coax: { color: 0x15171a, r: 0.04, name: 'Koaksial' },
  wireless: { color: 0x5fd0ff, name: 'Simsiz' },
  tunnel: { color: 0x39ffd2, name: 'VPN tunnel' },
};
export { CABLE };

export class Link {
  constructor(stage, a, b, opts = {}) {
    this.stage = stage;
    this.a = a;
    this.b = b;
    this.type = opts.type ?? 'eth';
    this.opts = opts;
    this.group = new THREE.Group();
    stage.world.add(this.group);
    a.links.push(this);
    b.links.push(this);
    const spec = CABLE[this.type] ?? CABLE.eth;
    this.color = new THREE.Color(opts.color ?? spec.color);

    if (this.type === 'wireless' || this.type === 'tunnel') {
      const pa = this.type === 'wireless' ? a.antennaWorld() : a.antennaWorld();
      const pb = b.antennaWorld();
      const mid = pa.clone().add(pb).multiplyScalar(0.5);
      const lift = this.type === 'tunnel' ? 2.5 + pa.distanceTo(pb) * 0.12 : 0.6 + pa.distanceTo(pb) * 0.06;
      mid.y += lift;
      this.curve = new THREE.QuadraticBezierCurve3(pa, mid, pb);
      if (this.type === 'wireless') this.#buildWireless();
      else this.#buildTunnel();
    } else {
      this.portA = a.takePort(this.type === 'serial' ? 'serial' : 'eth', opts.portA);
      this.portB = b.takePort(this.type === 'serial' ? 'serial' : 'eth', opts.portB);
      this.#buildCable(spec);
    }
    this.length = this.curve.getLength();

    const mid = this.curve.getPointAt(0.5);
    if (opts.label) {
      this.labelObj = stage.label(opts.label, 'lbl link');
      this.labelObj.position.copy(mid).add(new THREE.Vector3(0, 0.35, 0));
      this.group.add(this.labelObj);
    }
    if (this.portA && opts.ports !== false) {
      this.#portLabel(this.portA.name, 0.06);
      this.#portLabel(this.portB.name, 0.94);
    }
  }

  #portLabel(text, u) {
    const p = this.curve.getPointAt(u);
    const o = this.stage.label(text, 'plbl');
    o.position.copy(p).add(new THREE.Vector3(0, 0.22, 0));
    this.group.add(o);
  }

  #buildCable(spec) {
    const A = this.a.portWorld(this.portA), B = this.b.portWorld(this.portB);
    const pts = [];
    const floorY = 0.035;
    const out = (P, dir, d) => P.pos.clone().addScaledVector(P.dir, d);
    pts.push(A.pos.clone(), out(A, null, 0.18));
    const da = out(A, null, 0.42); da.y = Math.min(da.y, Math.max(floorY, A.pos.y * 0.35));
    const db = out(B, null, 0.42); db.y = Math.min(db.y, Math.max(floorY, B.pos.y * 0.35));
    const fa = out(A, null, 0.6); fa.y = floorY;
    const fb = out(B, null, 0.6); fb.y = floorY;
    if (A.pos.y > 0.3) pts.push(da);
    pts.push(fa);
    const dist = fa.distanceTo(fb);
    if (dist > 2) {
      // yumshoq egilish
      const m1 = fa.clone().lerp(fb, 0.33), m2 = fa.clone().lerp(fb, 0.66);
      const side = new THREE.Vector3().subVectors(fb, fa).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar((this.opts.bend ?? 0.25) * Math.min(1, dist / 8));
      m1.add(side); m2.add(side);
      pts.push(m1, m2);
    }
    pts.push(fb);
    if (B.pos.y > 0.3) pts.push(db);
    pts.push(out(B, null, 0.18), B.pos.clone());
    this.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const len = this.curve.getLength();
    const geo = new THREE.TubeGeometry(this.curve, Math.max(40, Math.round(len * 18)), spec.r, 8, false);
    const mat = new THREE.MeshPhysicalMaterial({ color: this.color, roughness: 0.45, metalness: 0.0, clearcoat: 0.5, clearcoatRoughness: 0.5 });
    if (this.type === 'fiber') { mat.emissive = this.color.clone(); mat.emissiveIntensity = 0.25; }
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.group.add(this.mesh);
    this.radius = spec.r;
    // ulagich (RJ45 boot)
    for (const P of [A, B]) {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.085, 0.2), mat);
      boot.position.copy(P.pos).addScaledVector(P.dir, 0.08);
      boot.lookAt(P.pos.clone().addScaledVector(P.dir, 1));
      boot.castShadow = true;
      this.group.add(boot);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.07), new THREE.MeshPhysicalMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.55, roughness: 0.1 }));
      head.position.copy(P.pos).addScaledVector(P.dir, -0.0);
      head.lookAt(P.pos.clone().addScaledVector(P.dir, 1));
      this.group.add(head);
    }
    // trafik porlashi uchun qatlam
    this.glow = new THREE.Mesh(
      new THREE.TubeGeometry(this.curve, Math.max(40, Math.round(len * 18)), spec.r * 1.6, 8, false),
      new THREE.MeshBasicMaterial({ color: this.color.clone().multiplyScalar(2.2), transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    this.group.add(this.glow);
  }

  #buildWireless() {
    const pts = this.curve.getPoints(60);
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineDashedMaterial({ color: this.color.clone().multiplyScalar(1.6), dashSize: 0.18, gapSize: 0.14, transparent: true, opacity: 0.75, toneMapped: false });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    this.group.add(line);
    this.mesh = line;
    this.glow = null;
  }

  #buildTunnel() {
    const geo = new THREE.TubeGeometry(this.curve, 80, 0.22, 16, false);
    const mat = new THREE.MeshPhysicalMaterial({ color: this.color, emissive: this.color, emissiveIntensity: 0.35, transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, mat);
    this.group.add(this.mesh);
    const core = new THREE.Mesh(new THREE.TubeGeometry(this.curve, 80, 0.03, 6, false), new THREE.MeshBasicMaterial({ color: this.color.clone().multiplyScalar(2), toneMapped: false }));
    this.group.add(core);
    // halqalar
    const rings = [];
    for (let i = 0; i < 6; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 6, 32), new THREE.MeshBasicMaterial({ color: this.color.clone().multiplyScalar(2.5), toneMapped: false, transparent: true, opacity: 0.8 }));
      this.group.add(r);
      rings.push(r);
    }
    this.stage.loop((dt, t) => {
      rings.forEach((r, i) => {
        const u = ((t * 0.12 + i / rings.length) % 1);
        const p = this.curve.getPointAt(u), tg = this.curve.getTangentAt(u);
        r.position.copy(p);
        r.lookAt(p.clone().add(tg));
      });
    });
    this.glow = null;
  }

  other(dev) { return dev === this.a ? this.b : this.a; }
  portOf(dev) { return dev === this.a ? this.portA : this.portB; }

  flash(color, dur = 0.6) {
    if (!this.glow || this.stage.instant) return;
    const m = this.glow.material;
    if (color) m.color.set(color).multiplyScalar(2.2);
    let t = 0;
    const stop = this.stage.loop((dt) => {
      t += dt;
      m.opacity = 0.55 * Math.max(0, 1 - t / dur);
      if (t >= dur) { m.opacity = 0; stop(); }
    });
  }

  /** 'up' | 'down' | 'blocked' | 'trunk' */
  state(s, text) {
    if (this.marker) { this.group.remove(this.marker); this.marker.element.remove(); this.marker = null; }
    const mat = this.mesh.material;
    if (s === 'down' || s === 'blocked') {
      this.marker = this.stage.label(text ?? (s === 'down' ? '✕' : '⛔'), 'lbl marker ' + s);
      this.marker.position.copy(this.curve.getPointAt(0.5)).add(new THREE.Vector3(0, 0.4, 0));
      this.group.add(this.marker);
      if (mat.color) mat.color.copy(this.color).multiplyScalar(0.35);
    } else {
      if (mat.color) mat.color.copy(this.color);
      if (text) {
        this.marker = this.stage.label(text, 'lbl marker info');
        this.marker.position.copy(this.curve.getPointAt(0.5)).add(new THREE.Vector3(0, 0.4, 0));
        this.group.add(this.marker);
      }
    }
    this.status = s;
  }

  setLabel(html) {
    if (!this.labelObj) {
      this.labelObj = this.stage.label('', 'lbl link');
      this.labelObj.position.copy(this.curve.getPointAt(0.5)).add(new THREE.Vector3(0, 0.35, 0));
      this.group.add(this.labelObj);
    }
    this.labelObj.element.innerHTML = html;
    this.labelObj.visible = !!html;
  }

  remove() {
    this.group.traverse((c) => { if (c.isCSS2DObject) c.element.remove(); });
    this.stage.world.remove(this.group);
    this.a.links = this.a.links.filter((l) => l !== this);
    this.b.links = this.b.links.filter((l) => l !== this);
    if (this.portA) { this.a.usedPorts.delete(this.portA); this.b.usedPorts.delete(this.portB); }
  }
}

// ---------------- Paket ----------------
const SHAPES = {
  env: () => new THREE.BoxGeometry(0.42, 0.26, 0.3),
  frame: () => new THREE.BoxGeometry(0.5, 0.2, 0.28),
  bit: () => new THREE.SphereGeometry(0.11, 16, 12),
  seg: () => new THREE.CylinderGeometry(0.15, 0.15, 0.36, 16).rotateZ(Math.PI / 2),
  key: () => new THREE.OctahedronGeometry(0.2),
};

export class Packet {
  constructor(stage, opts = {}) {
    this.stage = stage;
    this.opts = opts;
    const color = new THREE.Color(opts.color ?? 0x4aa3ff);
    this.color = color;
    this.group = new THREE.Group();
    const geo = (SHAPES[opts.shape] ?? SHAPES.env)();
    this.core = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(2.2), toneMapped: false }));
    this.shell = new THREE.Mesh(geo.clone().scale(1.35, 1.45, 1.4), new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(1.2), transparent: true, opacity: 0.25, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.group.add(this.core, this.shell);
    const s = opts.scale ?? 1;
    this.group.scale.setScalar(s);
    if (opts.label) {
      this.label = stage.label(`<span>${opts.label}</span>${opts.sub ? `<small>${opts.sub}</small>` : ''}`, 'pkt');
      this.label.element.style.setProperty('--c', '#' + color.getHexString());
      this.label.position.set(0, 0.42 / s, 0);
      this.group.add(this.label);
    }
    // iz (trail)
    this.trail = [];
    const tm = new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(1.8), transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.06 * (1 - i / 12), 8, 6), tm.clone());
      m.material.opacity = 0.45 * (1 - i / 10);
      m.visible = false;
      stage.world.add(m);
      this.trail.push(m);
    }
    this.hist = [];
    stage.world.add(this.group);
    this.spin = stage.loop((dt, t) => {
      this.core.rotation.y += dt * 1.2;
      this.shell.rotation.y = this.core.rotation.y;
    });
  }

  setPos(p) {
    this.group.position.copy(p);
    this.hist.unshift(p.clone());
    if (this.hist.length > 30) this.hist.pop();
    this.trail.forEach((m, i) => {
      const h = this.hist[i * 3];
      if (h) { m.position.copy(h); m.visible = true; }
    });
  }

  setLabel(label, sub) {
    if (this.label) this.label.element.innerHTML = `<span>${label}</span>${sub ? `<small>${sub}</small>` : ''}`;
  }

  async along(curve, reverse, dur) {
    const off = new THREE.Vector3(0, this.opts.lift ?? 0.12, 0);
    await this.stage.tween(dur, (k) => {
      const u = reverse ? 1 - k : k;
      this.setPos(curve.getPointAt(Math.min(1, Math.max(0, u))).add(off));
    }, ease.inOut);
    this.hist = [];
  }

  async to(p, dur = 0.6) {
    const a = this.group.position.clone(), b = p.clone ? p.clone() : new THREE.Vector3(...p);
    await this.stage.tween(dur, (k) => this.setPos(a.clone().lerp(b, k)));
  }

  async burst(color = 0xff3b3b) {
    const g = new THREE.Group();
    g.position.copy(this.group.position);
    this.stage.world.add(g);
    const parts = [];
    const c = new THREE.Color(color).multiplyScalar(2.5);
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true }));
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).normalize().multiplyScalar(1.5 + Math.random() * 2);
      parts.push([m, v]);
      g.add(m);
    }
    this.remove();
    await this.stage.tween(0.6, (k) => {
      for (const [m, v] of parts) { m.position.copy(v).multiplyScalar(k * 0.6); m.material.opacity = 1 - k; }
    }, ease.out).catch(() => {});
    this.stage.world.remove(g);
  }

  remove() {
    this.spin();
    this.group.traverse((c) => { if (c.isCSS2DObject) c.element.remove(); });
    this.stage.world.remove(this.group);
    for (const m of this.trail) this.stage.world.remove(m);
  }
}

/** simsiz uzatishda to'lqin halqalari */
export function radioWaves(stage, pos, color = 0x5fd0ff, count = 3) {
  if (stage.instant) return;
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 16),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8), transparent: true, opacity: 0.0, toneMapped: false, depthWrite: false, wireframe: true })
    );
    m.position.copy(pos);
    stage.world.add(m);
    let t = -i * 0.25;
    const stop = stage.loop((dt) => {
      t += dt;
      if (t < 0) return;
      const k = t / 1.2;
      m.scale.setScalar(0.2 + k * 4);
      m.material.opacity = 0.35 * (1 - k);
      if (k >= 1) { stop(); stage.world.remove(m); m.geometry.dispose(); m.material.dispose(); }
    });
  }
}
