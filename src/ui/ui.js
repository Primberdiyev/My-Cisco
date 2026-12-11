// HTML panellar: CLI terminal, jadvallar, izohlar, legenda, sarlavha
import { Abort } from '../engine/stage.js';

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

export class UI {
  constructor(stage) {
    this.stage = stage;
    this.panels = document.getElementById('panels');
    this.list = document.getElementById('panel-list');
    this.captionEl = document.getElementById('caption');
    this.legendEl = document.getElementById('legend');
    this.items = new Map();
  }

  clear() {
    this.list.innerHTML = '';
    this.items.clear();
    this.caption('');
    this.legend(null);
    this.#sync();
  }

  #sync() {
    document.body.classList.toggle('has-panels', this.items.size > 0);
    requestAnimationFrame(() => this.stage.resize());
  }

  #card(id, title, icon, cls = '') {
    let it = this.items.get(id);
    if (it) return it;
    const el = document.createElement('div');
    el.className = 'pcard ' + cls;
    el.innerHTML = `<div class="pcard-h"><span class="pi">${icon}</span><span class="pt">${title}</span><button class="pmin" title="Yig‘ish">–</button></div><div class="pcard-b"></div>`;
    el.querySelector('.pmin').onclick = () => el.classList.toggle('min');
    this.list.prepend(el);
    const intro = this.items.get('intro');
    if (intro && id !== 'intro') this.list.prepend(intro.el);
    this.list.scrollTop = 0;
    it = { el, body: el.querySelector('.pcard-b'), title: el.querySelector('.pt') };
    this.items.set(id, it);
    this.#sync();
    return it;
  }

  remove(id) {
    const it = this.items.get(id);
    if (it) { it.el.remove(); this.items.delete(id); this.#sync(); }
  }

  /** Cisco IOS uslubidagi terminal */
  terminal(id, title = 'CLI') {
    const it = this.#card(id, title, '⌨', 'term');
    if (it.api) return it.api;
    const scr = document.createElement('div');
    scr.className = 'tty';
    it.body.appendChild(scr);
    const stage = this.stage;
    const scroll = () => (scr.scrollTop = scr.scrollHeight);
    const api = {
      el: scr,
      /** prompt + buyruqni yozish animatsiyasi + javob */
      async cmd(prompt, command, output, comment) {
        const gen = stage.gen;
        const line = document.createElement('div');
        line.className = 'tl';
        line.innerHTML = `<span class="tp">${esc(prompt)}</span><span class="tc"></span><span class="cur"></span>`;
        scr.appendChild(line);
        scroll();
        const tc = line.querySelector('.tc');
        const n = command.length;
        await stage.tween(Math.min(0.03 * n + 0.15, 1.6), (k) => { tc.textContent = command.slice(0, Math.round(k * n)); }, (k) => k);
        stage.check(gen);
        line.querySelector('.cur').remove();
        if (comment) {
          const c = document.createElement('span');
          c.className = 'tcm';
          c.textContent = '  ! ' + comment;
          line.appendChild(c);
        }
        if (output) api.out(output);
        await stage.wait(0.15);
      },
      out(text, cls = '') {
        const o = document.createElement('div');
        o.className = 'to ' + cls;
        o.textContent = text;
        scr.appendChild(o);
        scroll();
      },
      clear() { scr.innerHTML = ''; },
    };
    it.api = api;
    return api;
  }

  /** jadval: MAC, ARP, marshrutlash va h.k. */
  table(id, title, cols, icon = '▦') {
    const it = this.#card(id, title, icon, 'tbl');
    if (it.api) return it.api;
    const t = document.createElement('table');
    t.innerHTML = `<thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody></tbody>`;
    it.body.appendChild(t);
    const tb = t.querySelector('tbody');
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = '— bo‘sh —';
    it.body.appendChild(empty);
    const upd = () => (empty.style.display = tb.children.length ? 'none' : '');
    const mk = (row, cls) => {
      const tr = document.createElement('tr');
      if (cls) tr.className = cls;
      tr.innerHTML = row.map((c) => `<td>${c}</td>`).join('');
      return tr;
    };
    const api = {
      add(row, flash = true, cls = '') {
        const tr = mk(row, cls);
        tb.appendChild(tr);
        if (flash && !this.stage?.instant) { tr.classList.add('flash'); }
        upd();
        return tr;
      },
      rows(rows) { tb.innerHTML = ''; rows.forEach((r) => tb.appendChild(mk(r))); upd(); },
      flash(i, cls = 'hit') {
        const tr = tb.children[i];
        if (!tr) return;
        tr.classList.remove(cls); void tr.offsetWidth; tr.classList.add(cls);
      },
      mark(i, cls = 'sel') { [...tb.children].forEach((r, j) => r.classList.toggle(cls, j === i)); },
      set(i, row) { const tr = tb.children[i]; if (tr) { tr.innerHTML = row.map((c) => `<td>${c}</td>`).join(''); tr.classList.remove('flash'); void tr.offsetWidth; tr.classList.add('flash'); } },
      clear() { tb.innerHTML = ''; upd(); },
      get size() { return tb.children.length; },
    };
    api.stage = this.stage;
    upd();
    it.api = api;
    return api;
  }

  /** erkin HTML panel; element qaytaradi */
  note(id, title, html = '', icon = 'ℹ') {
    const it = this.#card(id, title, icon, 'note');
    it.body.innerHTML = html;
    return it.body;
  }

  caption(html, tone = '') {
    const el = this.captionEl;
    if (!html) { el.classList.remove('show'); return; }
    el.innerHTML = html;
    el.className = 'show ' + tone;
  }

  legend(items) {
    const el = this.legendEl;
    if (!items?.length) { el.innerHTML = ''; el.style.display = 'none'; return; }
    el.style.display = 'block';
    el.innerHTML = items.map((i) => `<div><i style="--c:${i.color}"${i.line ? ' class="line"' : ''}></i>${i.text}</div>`).join('');
  }
}

export { esc, Abort };
