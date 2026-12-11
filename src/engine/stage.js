// 3D sahna: renderer, kamera, yorug'lik, post-processing, animatsiya vaqti
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

export class Abort extends Error {
  constructor() { super('abort'); this.name = 'Abort'; }
}

export const ease = {
  linear: (k) => k,
  inOut: (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2),
  out: (k) => 1 - Math.pow(1 - k, 3),
  in: (k) => k * k * k,
  back: (k) => { const c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
};

export class Stage {
  constructor(container) {
    this.container = container;
    this.speed = 1;
    this.paused = false;
    this.instant = false;
    this.gen = 0;
    this.time = 0;
    this.updaters = new Set();
    this.persistent = new Set();
    this.pickables = [];
    this.hoverCb = null;
    this.clickCb = null;

    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(r.domElement);

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.domElement.className = 'label-layer';
    container.appendChild(this.labelRenderer.domElement);

    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0x070b12);
    scene.fog = new THREE.Fog(0x070b12, 38, 90);

    const pmrem = new THREE.PMREMGenerator(r);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
    this.camera.position.set(0, 14, 22);

    this.controls = new OrbitControls(this.camera, this.labelRenderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minDistance = 3;
    this.controls.maxDistance = 70;
    this.controls.target.set(0, 1, 0);

    this.#lights();
    this.#floor();

    this.world = new THREE.Group();
    scene.add(this.world);

    // post-processing
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(r, rt);
    this.composer.addPass(new RenderPass(scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.45, 0.82);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-9, -9);
    this.#pointer();

    this.clock = new THREE.Clock();
    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();
    r.setAnimationLoop(() => this.#frame());
  }

  #lights() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight(0x9fc4ff, 0x10141c, 0.55));
    const key = (this.keyLight = new THREE.DirectionalLight(0xfff3e4, 2.4));
    key.position.set(10, 22, 12);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const c = key.shadow.camera;
    c.left = -28; c.right = 28; c.top = 28; c.bottom = -28; c.near = 1; c.far = 80;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 4;
    s.add(key);
    const rim = new THREE.DirectionalLight(0x5aa8ff, 1.1);
    rim.position.set(-14, 9, -16);
    s.add(rim);
    const fill = new THREE.DirectionalLight(0xffffff, 0.35);
    fill.position.set(-8, 6, 14);
    s.add(fill);
  }

  #floor() {
    const size = 160;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1024;
    const g = cv.getContext('2d');
    g.fillStyle = '#121923';
    g.fillRect(0, 0, 1024, 1024);
    // texturali pol plitkalari
    for (let i = 0; i < 9000; i++) {
      const v = 16 + Math.random() * 14;
      g.fillStyle = `rgba(${v},${v + 6},${v + 14},0.35)`;
      g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
    }
    g.strokeStyle = 'rgba(90,140,200,0.10)';
    g.lineWidth = 2;
    for (let i = 0; i <= 1024; i += 128) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(size / 8, size / 8);
    tex.anisotropy = 8;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.15, color: 0x6b7686, envMapIntensity: 0.3 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.floor = floor;

    // markaziy yorug'lik dog'i
    const spot = document.createElement('canvas');
    spot.width = spot.height = 256;
    const sg = spot.getContext('2d');
    const grd = sg.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(70,130,220,0.12)');
    grd.addColorStop(1, 'rgba(70,130,220,0)');
    sg.fillStyle = grd;
    sg.fillRect(0, 0, 256, 256);
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(spot), transparent: true, depthWrite: false })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.01;
    this.scene.add(pool);
  }

  #pointer() {
    const el = this.labelRenderer.domElement;
    let down = null;
    el.addEventListener('pointermove', (e) => {
      const b = el.getBoundingClientRect();
      this.pointer.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
      this.pointerPx = { x: e.clientX, y: e.clientY };
    });
    el.addEventListener('pointerleave', () => this.pointer.set(-9, -9));
    el.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
    el.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      const hit = this.#pick();
      this.clickCb?.(hit, e);
    });
  }

  #pick() {
    if (!this.pickables.length) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.device) o = o.parent;
      if (o) return o.userData.device;
    }
    return null;
  }

  resize() {
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    this.camera.aspect = w / h;
    const inset = this.bottomInset || 0;
    if (inset) this.camera.setViewOffset(w, h, 0, inset * 0.5, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloom.setSize(w, h);
    this.labelRenderer.setSize(w, h);
  }

  #hoverT = 0;
  #frame() {
    const dtReal = Math.min(this.clock.getDelta(), 0.05);
    const dt = this.paused ? 0 : dtReal * this.speed;
    this.time += dt;
    for (const fn of this.persistent) fn(dtReal, this.time);
    for (const fn of [...this.updaters]) fn(dt, this.time);
    this.controls.update();
    this.#hoverT += dtReal;
    if (this.#hoverT > 0.08) {
      this.#hoverT = 0;
      const d = this.#pick();
      if (d !== this.hovered) {
        this.hovered = d;
        this.labelRenderer.domElement.style.cursor = d ? 'pointer' : '';
        this.hoverCb?.(d);
      }
    }
    this.composer.render();
    this.labelRenderer.render(this.scene, this.camera);
  }

  // ---- vaqt/animatsiya ----
  check(gen) {
    if (gen !== this.gen) throw new Abort();
  }

  /** duration soniyalarda (speed=1 da). fn(k) 0..1 */
  tween(duration, fn, e = ease.inOut) {
    const gen = this.gen;
    if (this.instant || duration <= 0) {
      fn(1);
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      let t = 0;
      const up = (dt) => {
        if (gen !== this.gen) { this.updaters.delete(up); reject(new Abort()); return; }
        t += dt;
        const k = Math.min(t / duration, 1);
        fn(e(k));
        if (k >= 1) { this.updaters.delete(up); resolve(); }
      };
      this.updaters.add(up);
    });
  }

  wait(sec) {
    return this.tween(sec, () => {});
  }

  /** doimiy animatsiya (LED, aylanish): sahna tozalanganda o'chadi */
  loop(fn) {
    this.updaters.add(fn);
    return () => this.updaters.delete(fn);
  }

  label(html, cls = 'lbl') {
    const div = document.createElement('div');
    div.className = cls;
    div.innerHTML = html;
    const o = new CSS2DObject(div);
    o.center.set(0.5, 0.5);
    return o;
  }

  view(pos, target, dur = 1.4) {
    const p0 = this.camera.position.clone(), t0 = this.controls.target.clone();
    const p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...target);
    if (this.viewFn) { this.persistent.delete(this.viewFn); this.viewFn = null; this.viewDone?.(); }
    if (this.instant || dur <= 0) {
      this.camera.position.copy(p1);
      this.controls.target.copy(t1);
      return Promise.resolve();
    }
    // kamera harakati pauza/tezlikka bog'liq emas
    const gen = this.gen;
    return new Promise((resolve) => {
      let t = 0;
      const fn = (dt) => {
        if (gen !== this.gen) { this.persistent.delete(fn); resolve(); return; }
        t += dt;
        const k = ease.inOut(Math.min(t / dur, 1));
        this.camera.position.lerpVectors(p0, p1, k);
        this.controls.target.lerpVectors(t0, t1, k);
        if (k >= 1) { this.persistent.delete(fn); resolve(); }
      };
      this.viewFn = fn;
      this.viewDone = resolve;
      this.persistent.add(fn);
    });
  }

  reset() {
    this.gen++;
    this.updaters.clear();
    this.pickables = [];
    const disposeTree = (o) => {
      o.traverse((c) => {
        if (c.isCSS2DObject) c.element.remove();
        if (c.geometry && !c.geometry.userData.shared) c.geometry.dispose();
        if (c.material) {
          const ms = Array.isArray(c.material) ? c.material : [c.material];
          for (const m of ms) if (!m.userData.shared) { m.map?.userData?.shared || m.map?.dispose(); m.emissiveMap?.dispose?.(); m.dispose(); }
        }
      });
    };
    disposeTree(this.world);
    this.scene.remove(this.world);
    this.world = new THREE.Group();
    this.scene.add(this.world);
  }
}

export { THREE, CSS2DObject };
