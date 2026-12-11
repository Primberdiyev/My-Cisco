import { Stage } from './engine/stage.js';
import { Player, makeCtx } from './engine/player.js';
import { KIND_UZ, KIND_PLAIN } from './engine/devices.js';
import { UI } from './ui/ui.js';
import { homeDemo } from './scenarios/_home.js';

const mods = import.meta.glob('./scenarios/[ma][0-9]*.js', { eager: true });
const all = Object.values(mods)
  .map((m) => m.default)
  .filter(Boolean)
  .sort((a, b) => (a.kind === b.kind ? a.num - b.num : a.kind === 'lecture' ? -1 : 1));

const $ = (id) => document.getElementById(id);
const stage = new Stage($('viewport'));
const ui = new UI(stage);
const player = new Player(stage, ui, {
  card: $('card'), step: $('n-step'), title: $('n-title'), text: $('n-text'), dots: $('dots'),
  prev: $('b-prev'), next: $('b-next'), play: $('b-play'), restart: $('b-restart'), speed: $('speed'),
});

const KIND = { lecture: { uz: 'Ma’ruza', c: 'var(--lec)', p: 'm' }, lab: { uz: 'Amaliy', c: 'var(--lab)', p: 'a' } };
const slug = (s) => `${KIND[s.kind].p}${s.num}`;

// ---------- Katalog ----------
function renderCatalog(filter = '') {
  const f = filter.trim().toLowerCase();
  let html = '';
  for (const kind of ['lecture', 'lab']) {
    const items = all.filter((s) => s.kind === kind && (!f || (s.title + ' ' + (s.tags || []).join(' ') + ' ' + s.subtitle).toLowerCase().includes(f)));
    if (!items.length) continue;
    html += `<div class="cat-h" style="--c:${KIND[kind].c}"><i></i>${kind === 'lecture' ? 'Ma’ruzalar' : 'Amaliy mashg‘ulotlar'}</div>`;
    html += items.map((s) => `<a class="cat-item" style="--c:${KIND[kind].c}" href="#/${slug(s)}" data-s="${slug(s)}"><span class="n">${s.num}</span><span class="t">${s.title}</span></a>`).join('');
  }
  $('catalog').innerHTML = html || '<div class="empty">Topilmadi</div>';
  markActive();
}
function markActive() {
  const cur = location.hash.replace('#/', '').split('/')[0];
  document.querySelectorAll('.cat-item').forEach((a) => a.classList.toggle('on', a.dataset.s === cur));
}
$('search').addEventListener('input', (e) => renderCatalog(e.target.value));

function renderHome() {
  const steps = all.reduce((n, s) => n + s.steps.length, 0);
  $('st-l').textContent = all.filter((s) => s.kind === 'lecture').length;
  $('st-a').textContent = all.filter((s) => s.kind === 'lab').length;
  $('st-s').textContent = steps;
  let html = '';
  for (const kind of ['lecture', 'lab']) {
    html += `<h3 style="--c:${KIND[kind].c}"><i></i>${kind === 'lecture' ? 'Ma’ruzalar' : 'Amaliy mashg‘ulotlar'}</h3><div class="grid">`;
    html += all.filter((s) => s.kind === kind).map((s) => `
      <a class="tcard" style="--c:${KIND[kind].c}" href="#/${slug(s)}">
        <div class="num">${KIND[kind].uz.toUpperCase()} №${s.num}</div>
        <h4>${s.title}</h4>
        <p>${s.subtitle || ''}</p>
        <div class="tags">${(s.tags || []).map((t) => `<span>${t}</span>`).join('')}</div>
      </a>`).join('');
    html += '</div>';
  }
  $('home-grid').innerHTML = html;
}

// ---------- Marshrutlash (hash) ----------
let homeStop = null;
function route() {
  const [id, stepStr] = location.hash.replace('#/', '').split('/');
  const sc = all.find((s) => slug(s) === id);
  if (sc && player.sc === sc) { if (stepStr && +stepStr - 1 !== player.i) player.go(+stepStr - 1); return; }
  markActive();
  document.body.classList.remove('side-open');
  $('devcard').classList.remove('show');
  if (!sc) {
    document.body.classList.add('home');
    stage.bottomInset = 0;
    stage.resize();
    player.unload();
    $('kind').textContent = '';
    $('sc-title').textContent = 'Tarmoq 3D — interaktiv simulyator';
    $('sc-sub').textContent = 'Mavzuni tanlang: ma’ruza yoki amaliy mashg‘ulot';
    homeStop = homeDemo(makeCtx(stage, ui));
    return;
  }
  homeStop?.();
  homeStop = null;
  document.body.classList.remove('home');
  stage.bottomInset = $('card').offsetHeight + 16 || 180;
  stage.resize();
  $('kind').textContent = `${KIND[sc.kind].uz} №${sc.num}`;
  $('kind').style.setProperty('--c', KIND[sc.kind].c);
  $('sc-title').textContent = sc.title;
  $('sc-sub').textContent = sc.subtitle || '';
  document.title = `${sc.title} — Tarmoq 3D`;
  player.load(sc, stepStr ? +stepStr - 1 : 0);
}
player.onStep = (i) => {
  const s = player.sc;
  if (s) history.replaceState(null, '', `#/${slug(s)}/${i + 1}`);
};
window.addEventListener('hashchange', route);

// ---------- Qurilma kartasi va tooltip ----------
const FIELD = { ip: 'IP manzil', prefix: 'Prefiks', mask: 'Maska', gw: 'Shlyuz', mac: 'MAC', vlan: 'VLAN', ipv6: 'IPv6', role: 'Vazifa', dns: 'DNS', os: 'OT', model: 'Model' };
stage.clickCb = (dev) => {
  const el = $('devcard');
  if (!dev) { el.classList.remove('show'); return; }
  const rows = Object.entries(dev.info).filter(([k, v]) => v !== undefined && v !== '' && typeof v !== 'object' && k !== 'vlanColor')
    .map(([k, v]) => `<dt>${FIELD[k] || k}</dt><dd>${v}</dd>`).join('');
  const ports = dev.links.filter((l) => l.portA).map((l) => `<dt>${l.portOf(dev).name}</dt><dd>→ ${l.other(dev).name}</dd>`).join('');
  el.innerHTML = `<button class="x">×</button><h4>${dev.name}</h4><div class="k">${KIND_UZ[dev.kind] || dev.kind}</div>${KIND_PLAIN[dev.kind] ? `<p class="plain">${KIND_PLAIN[dev.kind][0]} ${KIND_PLAIN[dev.kind][2]}</p>` : ''}<dl>${rows || '<dt>—</dt><dd>sozlanmagan</dd>'}${ports}</dl>`;
  el.querySelector('.x').onclick = () => el.classList.remove('show');
  el.classList.add('show');
};
stage.hoverCb = (dev) => {
  const tip = $('tip');
  if (!dev) { tip.style.display = 'none'; return; }
  tip.textContent = `${dev.name} — ${KIND_UZ[dev.kind] || dev.kind} (batafsil: bosing)`;
  tip.style.display = 'block';
};
// atamalar tooltip'i
document.addEventListener('pointerover', (e) => {
  const t = e.target.closest?.('.term');
  const tip = $('tip');
  if (t) { tip.innerHTML = `<b>${t.textContent}</b> — ${t.dataset.tip}`; tip.classList.add('wide'); tip.style.display = 'block'; }
  else if (tip.classList.contains('wide')) { tip.classList.remove('wide'); tip.style.display = 'none'; }
});
window.addEventListener('pointermove', (e) => {
  const tip = $('tip');
  if (tip.style.display === 'block') {
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(e.clientX + 14, innerWidth - w - 8) + 'px';
    tip.style.top = (e.clientY + 14 + h > innerHeight ? e.clientY - h - 10 : e.clientY + 14) + 'px';
  }
});

// ---------- Asboblar ----------
$('t-ports').onchange = (e) => document.body.classList.toggle('show-ports', e.target.checked);
$('t-labels').onchange = (e) => document.body.classList.toggle('hide-labels', !e.target.checked);
$('t-panels').onclick = () => { document.body.classList.toggle('hide-panels'); setTimeout(() => stage.resize(), 320); };
$('t-full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
$('menu').onclick = () => {
  if (window.innerWidth <= 1100) document.body.classList.toggle('side-open');
  else { document.body.classList.toggle('no-side'); setTimeout(() => stage.resize(), 320); }
};
document.getElementById('app').addEventListener('transitionend', () => stage.resize());

renderCatalog();
renderHome();
route();
