// Ssenariy konteksti (ctx) va qadamma-qadam pleyer
import * as THREE from 'three';
import { Abort, ease } from './stage.js';
import { Device, KIND_PLAIN } from './devices.js';
import { glossify } from '../ui/glossary.js';
import { Link, Packet, radioWaves } from './net.js';

export function makeCtx(stage, ui) {
  const d = {};
  const links = [];
  const D = (x) => (typeof x === 'string' ? d[x] : x);

  const findLink = (a, b) => links.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));

  const ctx = {
    THREE, stage, ui, d, links, ease,
    get world() { return stage.world; },
    get instant() { return stage.instant; },

    /** qurilma qo'shish: ctx.dev('router','R1',[x,z],{ip:...}) */
    dev(kind, name, pos = [0, 0], opts = {}) {
      const dev = new Device(stage, kind, { ...opts, name, pos });
      d[name] = dev;
      return dev;
    },
    link(a, b, opts = {}) {
      const l = new Link(stage, D(a), D(b), opts);
      links.push(l);
      return l;
    },
    unlink(a, b) {
      const l = findLink(D(a), D(b));
      if (l) { l.remove(); links.splice(links.indexOf(l), 1); }
    },
    linkOf(a, b) { return findLink(D(a), D(b)); },

    packet(opts) { return new Packet(stage, opts); },

    /** bitta bog'lanish bo'ylab paket yuborish */
    async send(from, to, opts = {}) {
      from = D(from); to = D(to);
      const gen = stage.gen;
      const link = findLink(from, to);
      let curve, reverse = false, len;
      if (link) {
        curve = link.curve;
        reverse = link.a !== from;
        len = link.length;
        if (link.type === 'wireless') radioWaves(stage, from.antennaWorld(), opts.color ?? 0x5fd0ff, 2);
        link.flash(opts.color);
        from.activity(link.portOf(from));
      } else {
        const a = from.antennaWorld(), b = to.antennaWorld();
        const m = a.clone().add(b).multiplyScalar(0.5);
        m.y += 1 + a.distanceTo(b) * 0.15;
        curve = new THREE.QuadraticBezierCurve3(a, m, b);
        len = curve.getLength();
      }
      const pkt = opts.packet ?? new Packet(stage, opts);
      if (opts.label !== undefined && opts.packet) pkt.setLabel(opts.label, opts.sub);
      const dur = (opts.dur ?? THREE.MathUtils.clamp(len / 7, 0.7, 2.4));
      const stopAt = opts.stopAt;
      try {
        if (stopAt !== undefined) {
          const off = new THREE.Vector3(0, opts.lift ?? 0.12, 0);
          await stage.tween(dur * stopAt, (k) => {
            const u = k * stopAt;
            pkt.setPos(curve.getPointAt(reverse ? 1 - u : u).add(off));
          });
        } else {
          await pkt.along(curve, reverse, dur);
        }
      } catch (e) { pkt.remove(); throw e; }
      stage.check(gen);
      if (link) to.activity(link.portOf(to));
      if (opts.drop) { await pkt.burst(opts.dropColor ?? 0xff3b3b); return null; }
      if (opts.pulse !== false && stopAt === undefined) to.pulse(opts.color ?? 0x4aa3ff, 1.6);
      if (!opts.keep && !opts.packet) pkt.remove();
      return pkt;
    },

    /** ko'p bo'g'inli yo'l: ctx.route(['PC1','SW1','R1'], {...}) */
    async route(path, opts = {}) {
      path = path.map(D);
      const pkt = opts.packet ?? new Packet(stage, opts);
      try {
        for (let i = 0; i < path.length - 1; i++) {
          if (opts.onHop) await opts.onHop(i, path[i], pkt);
          const last = i === path.length - 2;
          const r = await ctx.send(path[i], path[i + 1], { ...opts, label: undefined, packet: pkt, drop: last ? opts.drop : false, stopAt: last ? opts.stopAt : undefined, pulse: last });
          if (!r) return null;
          if (!last) await stage.wait(opts.hopDelay ?? 0.12);
        }
      } catch (e) { pkt.remove(); throw e; }
      if (opts.onArrive) await opts.onArrive(path[path.length - 1], pkt);
      if (!opts.keep) pkt.remove();
      return pkt;
    },

    /** qurilmaning barcha qo'shnilariga (istisnolardan tashqari) bir vaqtda */
    async flood(from, opts = {}, except = []) {
      from = D(from);
      const ex = except.map(D);
      const targets = from.links.map((l) => l.other(from)).filter((x) => !ex.includes(x));
      await Promise.all(targets.map((t) => ctx.send(from, t, { ...opts })));
      return targets;
    },

    wait: (s) => stage.wait(s),
    tween: (dur, fn, e) => stage.tween(dur, fn, e),
    view: (pos, target, dur) => stage.view(pos, target, dur),
    focus(dev, dist = 7, h = 4) {
      dev = D(dev);
      const p = dev.pos;
      return stage.view([p.x + dist * 0.25, p.y + h, p.z + dist], [p.x, p.y + 1, p.z], 1.2);
    },
    radio(dev, color) { radioWaves(stage, D(dev).antennaWorld(), color); },

    /** sahnadagi erkin yozuv */
    label(html, pos, cls = 'lbl float') {
      const o = stage.label(html, cls);
      o.position.set(...pos);
      stage.world.add(o);
      return {
        obj: o,
        set(h) { o.element.innerHTML = h; },
        remove() { o.element.remove(); stage.world.remove(o); },
      };
    },

    caption: (h, tone) => ui.caption(h, tone),
    term: (id, title) => ui.terminal(id, title),
    table: (id, title, cols, icon) => ui.table(id, title, cols, icon),
    note: (id, title, html, icon) => ui.note(id, title, html, icon),
    legend: (items) => ui.legend(items),

    /** oddiy 3D obyekt qo'shish */
    add(obj) { stage.world.add(obj); return obj; },
    loop: (fn) => stage.loop(fn),
  };
  return ctx;
}

export class Player {
  constructor(stage, ui, dom) {
    this.stage = stage;
    this.ui = ui;
    this.dom = dom;
    this.sc = null;
    this.i = 0;
    this.auto = false;
    this.busy = false;
    dom.next.onclick = () => this.next();
    dom.prev.onclick = () => this.prev();
    dom.restart.onclick = () => this.go(0);
    dom.play.onclick = () => this.toggleAuto();
    dom.speed.onchange = () => (stage.speed = parseFloat(dom.speed.value));
    window.addEventListener('keydown', (e) => {
      if (!this.sc || e.target.matches('input,textarea,select')) return;
      if (e.key === 'ArrowRight') this.next();
      else if (e.key === 'ArrowLeft') this.prev();
      else if (e.key === ' ') { e.preventDefault(); this.toggleAuto(); }
    });
  }

  load(sc, step = 0) {
    this.sc = sc;
    this.auto = false;
    this.#playBtn();
    this.go(Math.max(0, Math.min(step, sc.steps.length - 1)), true);
  }

  unload() {
    this.sc = null;
    this.stage.reset();
    this.ui.clear();
  }

  toggleAuto() {
    this.auto = !this.auto;
    this.#playBtn();
    if (this.auto && !this.busy) {
      if (this.i < this.sc.steps.length - 1) this.next();
      else this.go(0);
    }
  }
  #playBtn() {
    this.dom.play.classList.toggle('on', this.auto);
    this.dom.play.innerHTML = this.auto ? '❚❚' : '▶';
    this.dom.play.title = this.auto ? 'Pauza (bo‘sh joy)' : 'Avtomatik ijro (bo‘sh joy)';
  }

  next() { if (this.sc && this.i < this.sc.steps.length - 1) this.go(this.i + 1); else if (this.sc) { this.auto = false; this.#playBtn(); } }
  prev() { if (this.sc && this.i > 0) this.go(this.i - 1); }

  async go(i, first = false) {
    const { stage, ui, sc } = this;
    const camP = stage.camera.position.clone(), camT = stage.controls.target.clone();
    stage.reset();
    ui.clear();
    const gen = stage.gen;
    this.i = i;
    this.#render();
    this.onStep?.(i);
    const ctx = (this.ctx = makeCtx(stage, ui));
    ctx.s = {};
    stage.instant = true;
    try {
      await sc.setup?.(ctx);
      for (let j = 0; j < i; j++) await sc.steps[j].run?.(ctx);
    } catch (e) {
      if (!(e instanceof Abort)) console.error(e);
    }
    stage.instant = false;
    if (gen !== stage.gen) return;
    ui.caption('');
    this.#intro(ctx);
    // kamerani silliq o'tkazish
    const toP = stage.camera.position.toArray(), toT = stage.controls.target.toArray();
    if (first) { stage.camera.position.set(toP[0] * 1.6, toP[1] * 1.8 + 4, toP[2] * 1.6); stage.controls.target.set(...toT); }
    else { stage.camera.position.copy(camP); stage.controls.target.copy(camT); }
    stage.view(toP, toT, first ? 1.8 : 0.9);

    this.busy = true;
    this.dom.card.classList.add('running');
    try {
      await sc.steps[i].run?.(ctx);
    } catch (e) {
      if (e instanceof Abort) return;
      console.error(e);
    }
    if (gen !== stage.gen) return;
    this.busy = false;
    this.dom.card.classList.remove('running');
    if (this.auto) {
      try { await stage.wait(sc.steps[i].hold ?? 1.6); } catch { return; }
      if (gen === stage.gen) this.next();
    }
  }

  /** "Bu darsda nima qilamiz?" paneli: maqsad, o'xshatish, sahnadagi qurilmalar */
  #intro(ctx) {
    const { sc } = this;
    const it = sc.intro || {};
    const kinds = [...new Set(Object.values(ctx.d).map((d) => d.kind))].filter((k) => KIND_PLAIN[k]);
    const devs = kinds.map((k) => { const [ic, n, t] = KIND_PLAIN[k]; return `<li><span>${ic}</span><div><b>${n}</b> — ${t}</div></li>`; }).join('');
    if (!it.goal && !devs) return;
    this.ui.note('intro', 'Bu darsda nima qilamiz?', `
      ${it.goal ? `<p class="goal">${glossify(it.goal)}</p>` : ''}
      ${it.analogy ? `<div class="analogy"><b>Hayotiy o‘xshatish:</b> ${it.analogy}</div>` : ''}
      ${it.learn?.length ? `<div class="learn"><b>Dars oxirida bilasiz:</b><ul>${it.learn.map((l) => `<li>${l}</li>`).join('')}</ul></div>` : ''}
      ${devs ? `<div class="devs"><b>Sahnadagi qurilmalar:</b><ul>${devs}</ul></div>` : ''}
      <p class="hint">Atama ostida nuqtali chiziq bo‘lsa — sichqonchani ustiga olib boring, sodda ta’rifi chiqadi.</p>`, '🎯');
    this.ui.items.get('intro')?.el.classList.toggle('min', this.i > 0);
  }

  #render() {
    const { sc, i, dom } = this;
    const st = sc.steps[i];
    dom.step.textContent = `${i + 1} / ${sc.steps.length}`;
    dom.title.textContent = st.title;
    const simple = st.simple ? `<div class="simple"><span class="si">💡</span><div><b>Oddiy tilda:</b> ${st.simple}</div></div>` : '';
    dom.text.innerHTML = glossify(st.text ?? '') + simple;
    dom.text.scrollTop = 0;
    dom.dots.innerHTML = sc.steps.map((s, j) => `<button class="${j < i ? 'done' : j === i ? 'cur' : ''}" title="${j + 1}. ${s.title.replace(/"/g, '')}" data-i="${j}"></button>`).join('');
    dom.dots.querySelectorAll('button').forEach((b) => (b.onclick = () => this.go(+b.dataset.i)));
    dom.prev.disabled = i === 0;
    dom.next.disabled = i === sc.steps.length - 1;
  }
}
