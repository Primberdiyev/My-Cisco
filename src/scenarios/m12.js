// 12-ma'ruza: Tarmoq boshqaruvi — AI asosida monitoring, bashorat va intellektual boshqaruv
const C = { snmp: 0x4aa3ff, resp: 0x35e0a1, trap: 0xff5d5d, tele: 0xc38bff, flow: 0xffb547, data: 0x5fd0ff };

const utilColor = (u) => (u >= 85 ? '#ff5d5d' : u >= 60 ? '#ffb547' : '#35e0a1');

function setUtil(ctx, list) {
  for (const [a, b, u] of list) {
    const l = ctx.linkOf(a, b);
    if (!l) continue;
    l.setLabel(`<span style="color:${utilColor(u)}">▮ ${u}%</span>`);
    l.flash(utilColor(u), 1);
  }
}

function meters(rows) {
  return rows.map(([n, v, unit, c, w]) => `<div class="meter-row"><span>${n}</span><div class="bar" style="--c:${c}"><i style="--w:${w ?? v}%"></i></div><b>${v}${unit}</b></div>`).join('');
}

/** oddiy SVG grafik: seriyalar [{pts:[...], color, dash, fill}] */
function chart(series, opts = {}) {
  const W = 360, H = 150, P = 24;
  const n = opts.n ?? Math.max(...series.map((s) => s.from + s.pts.length));
  const max = opts.max ?? 100;
  const x = (i) => P + (i / (n - 1)) * (W - P - 8);
  const y = (v) => H - 18 - (v / max) * (H - 30);
  let g = '';
  for (let k = 0; k <= 4; k++) {
    const yy = y((max * k) / 4);
    g += `<line x1="${P}" x2="${W - 8}" y1="${yy}" y2="${yy}" stroke="rgba(140,170,210,.12)"/><text x="2" y="${yy + 3}" fill="#6b7c92" font-size="9">${Math.round((max * k) / 4)}</text>`;
  }
  for (const s of series) {
    if (s.band) {
      const up = s.band.map((b, i) => `${x(s.from + i)},${y(b[1])}`).join(' ');
      const lo = s.band.map((b, i) => `${x(s.from + i)},${y(b[0])}`).reverse().join(' ');
      g += `<polygon points="${up} ${lo}" fill="${s.color}" opacity=".15"/>`;
    }
    const d = s.pts.map((v, i) => `${x(s.from + i)},${y(v)}`).join(' ');
    g += `<polyline points="${d}" fill="none" stroke="${s.color}" stroke-width="2" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>`;
    for (const m of s.marks || []) g += `<circle cx="${x(s.from + m)}" cy="${y(s.pts[m])}" r="5" fill="none" stroke="#ff5d5d" stroke-width="2"/>`;
  }
  if (opts.vline !== undefined) g += `<line x1="${x(opts.vline)}" x2="${x(opts.vline)}" y1="8" y2="${H - 18}" stroke="#9fb0c5" stroke-dasharray="3 3"/><text x="${x(opts.vline) + 3}" y="16" fill="#9fb0c5" font-size="9">hozir</text>`;
  if (opts.hline !== undefined) g += `<line x1="${P}" x2="${W - 8}" y1="${y(opts.hline)}" y2="${y(opts.hline)}" stroke="#ff5d5d" stroke-dasharray="4 3"/><text x="${W - 70}" y="${y(opts.hline) - 4}" fill="#ff5d5d" font-size="9">sig‘im chegarasi</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block">${g}<text x="${P}" y="${H - 4}" fill="#6b7c92" font-size="9">${opts.xl ?? 'vaqt →'}</text></svg>`;
}

// deterministik "tasodifiy" qiymatlar
const noise = (i, s = 1) => Math.sin(i * 12.9898 * s) * 43758.5453 % 1;

export default {
  kind: 'lecture',
  num: 12,
  title: 'Tarmoq boshqaruvi: AI asosida monitoring',
  subtitle: 'FCAPS, SNMP va telemetriya, anomaliyalarni aniqlash, nosozlikni oldindan bashorat qilish, yuklama prognozi, SDN',
  tags: ['FCAPS', 'SNMP', 'Telemetriya', 'Anomaliya', 'LSTM', 'SDN', 'IBN'],
  intro: {
    goal: "Katta tarmoqni kuzatib turish, nosozlikni oldindan sezish va uni tuzatishda sun’iy intellekt qanday yordam berishini ko‘ramiz.",
    analogy: "Tarmoq boshqaruvi — kasalxonadagi monitoring: har bir bemorning (qurilmaning) yurak urishi va harorati doim kuzatiladi, AI esa “shifokor yordamchisi” sifatida xavfni oldindan aytadi.",
    learn: ["Tarmoq ma’muri qanday vazifalarni bajaradi (FCAPS)", "Qurilmalardan holat qanday so‘raladi (SNMP)", "AI g‘ayrioddiy holatni va kelajakdagi nosozlikni qanday sezadi", "Tarmoqni “nima kerakligini aytib” boshqarish (SDN, intent)"],
  },

  setup(ctx) {
    ctx.dev('cloud', 'Internet', [8, -8.5]);
    ctx.dev('router', 'R-Edge', [3, -4]);
    ctx.dev('router', 'R-Backup', [10.5, -1.5]);
    ctx.dev('l3switch', 'Core', [-1, 0.5]);
    ctx.dev('switch', 'SW-A', [-5, 6], { role: 'Bino A' });
    ctx.dev('switch', 'SW-B', [4, 6.5], { role: 'Bino B' });
    ctx.dev('server', 'NMS', [-8.5, -1.5], { role: 'NMS · AI tahlil', ip: '10.0.0.10' });
    ctx.dev('server', 'Web', [-5, -5.5], { role: 'Veb-servis', ip: '10.0.1.20' });
    ctx.link('Core', 'SW-A');
    ctx.link('Core', 'SW-B');
    ctx.link('Core', 'R-Edge');
    ctx.link('Core', 'R-Backup');
    ctx.link('R-Edge', 'Internet', { type: 'fiber' });
    ctx.link('R-Backup', 'Internet', { type: 'serial' });
    ctx.link('Core', 'NMS');
    ctx.link('Core', 'Web');
    ctx.view([0.5, 14, 17], [0.5, 0.3, -0.5]);
    ctx.legend([
      { color: '#4aa3ff', text: 'SNMP GET' }, { color: '#35e0a1', text: 'SNMP javob' }, { color: '#ff5d5d', text: 'TRAP / alarm' },
      { color: '#c38bff', text: 'Telemetriya' }, { color: '#ffb547', text: 'SDN qoidalari' },
    ]);
  },

  steps: [
    {
      title: 'Tarmoq boshqaruvi va FCAPS modeli',
      simple: "Tarmoq ma’murining ishi — xuddi katta binoning mudiri kabi: buzilishlarni tuzatadi, jihozlarni sozlaydi, kim qancha foydalanganini hisoblaydi, ish tezligini kuzatadi va xavfsizlikni ta’minlaydi. Bu 5 vazifa qisqacha FCAPS deyiladi (o‘ngdagi jadval). Hozir ekranda markazdagi boshqaruv serveri (NMS) va u kuzatadigan qurilmalarni ko‘ryapsiz.",
      text: `<p>Tarmoq boshqaruvi — tarmoqni <b>kuzatish, sozlash, himoyalash va optimallashtirish</b>. ISO <b>FCAPS</b> modeli 5 yo‘nalishni belgilaydi.</p>
      <p>Bugun 29 mlrd+ qurilma ulangan; bir daqiqalik uzilish o‘rtacha <b>~5 600 $</b> turadi. Qo‘lda kuzatish yetmaydi — <b>AI</b> yordamga keladi.</p>`,
      async run(ctx) {
        ctx.note('fcaps', 'FCAPS modeli', `
          <div class="kv">
            <span><b>F</b>ault</span><span>nosozlik: aniqlash, izolyatsiya, tiklash</span>
            <span><b>C</b>onfiguration</span><span>konfiguratsiya, versiyalar, inventar</span>
            <span><b>A</b>ccounting</span><span>resurs hisobi, billing</span>
            <span><b>P</b>erformance</span><span>unumdorlik: yuklama, kechikish, yo‘qotish</span>
            <span><b>S</b>ecurity</span><span>kirish nazorati, audit</span>
          </div>`, '▤');
        ctx.d.NMS.pulse(C.snmp, 3);
        await ctx.view([0.5, 14, 17], [0.5, 0.3, -0.5], 1.2);
      },
    },
    {
      title: 'SNMP: menejer so‘raydi, agentlar javob beradi',
      simple: "Boshqaruv serveri sinf rahbariga o‘xshaydi: har 5 daqiqada har bir qurilmadan “Ahvoling qanday?” deb so‘raydi, ular javob beradi. Biror narsa buzilsa, qurilma so‘rovni kutmay o‘zi “Yordam kerak!” deb xabar yuboradi (TRAP) — ekranda qizil xabarni ko‘ryapsiz.",
      text: `<p><b>SNMP</b> (UDP 161/162): <b>NMS — menejer</b>, har qurilmada <b>agent</b>, ma’lumotlar <b>MIB</b> daraxtida <b>OID</b> bilan saqlanadi.</p>
      <ul><li><b>GET / GETNEXT / GETBULK</b> — so‘rov (polling), masalan <code>ifInOctets</code>, CPU yuklamasi.</li>
      <li><b>TRAP</b> — agent o‘zi xabar beradi: “interfeys uzildi!”.</li></ul><p>SNMPv3 — autentifikatsiya va shifrlash.</p>`,
      async run(ctx) {
        const t = ctx.table('snmp', 'NMS — SNMP polling natijalari', ['Qurilma', 'OID / obyekt', 'Qiymat']);
        await ctx.view([-3, 12, 14], [-2, 0.3, 0.5]);
        ctx.caption('Boshqaruv serveri hammadan so‘raydi: “Ahvolingiz qanday?” (<b>GET</b>, har 5 daqiqada)');
        const targets = [['Core', 'cpuLoad', '23 %'], ['SW-A', 'ifInOctets.3', '8.41 GB'], ['SW-B', 'ifOperStatus.1', 'up(1)'], ['R-Edge', 'sysUpTime', '41 kun']];
        await Promise.all(targets.map(([dv]) => ctx.route(dv === 'Core' ? ['NMS', 'Core'] : ['NMS', 'Core', dv], { color: C.snmp, label: 'GET', hopDelay: 0.05 })));
        await Promise.all(targets.map(([dv]) => ctx.route(dv === 'Core' ? ['Core', 'NMS'] : [dv, 'Core', 'NMS'], { color: C.resp, label: 'RESPONSE', hopDelay: 0.05 })));
        for (const [dv, oid, v] of targets) t.add([dv, oid, v]);
        ctx.caption('SW-B o‘zi signal berdi (<b>TRAP</b>): “Fa0/7 portim uzildi!”', 'bad');
        await ctx.route(['SW-B', 'Core', 'NMS'], { color: C.trap, label: 'TRAP', sub: 'linkDown Fa0/7', hopDelay: 0.05 });
        t.add(['SW-B', 'TRAP linkDown', 'Fa0/7 down'], true, 'bad');
      },
    },
    {
      title: 'Telemetriya va KPI paneli',
      simple: "Endi qurilmalar o‘z holatini to‘xtovsiz, jonli efirdagidek yuborib turadi. Kabellar ustidagi foizlar — yo‘lning qanchalik “tirbandligi”: yashil — bo‘sh, sariq — gavjum, qizil — tirband. O‘ngdagi panel esa asosiy ko‘rsatkichlar (KPI) jamlanmasi.",
      text: `<p>Zamonaviy tarmoqlarda polling o‘rniga <b>streaming telemetriya</b> (gNMI, gRPC): qurilma ma’lumotni har soniyada o‘zi yuboradi. <b>NetFlow/IPFIX</b> — kim kim bilan qancha trafik almashayotgani.</p>
      <p>Asosiy <b>KPI</b>lar: kanal yuklamasi, kechikish (latency), jitter, paket yo‘qotish, CPU/xotira.</p>`,
      async run(ctx) {
        await ctx.view([0.5, 14, 17], [0.5, 0.3, -0.5]);
        const kpi = ctx.note('kpi', 'KPI paneli (real vaqt)', '', '◔');
        const draw = (k) => {
          kpi.innerHTML = meters([
            ['Yuklama', Math.round(38 + 20 * k), '%', '#35e0a1'],
            ['Kechikish', Math.round(12 + 6 * k), ' ms', '#4aa3ff', Math.round(12 + 6 * k)],
            ['Jitter', (1.2 + k).toFixed(1), ' ms', '#c38bff', 15],
            ['Yo‘qotish', (0.1 * k).toFixed(2), '%', '#ffb547', 3],
            ['Core CPU', Math.round(23 + 10 * k), '%', '#5fd0ff'],
          ]);
        };
        draw(0);
        const devs = ['SW-A', 'SW-B', 'R-Edge', 'R-Backup', 'Web'];
        for (let r = 0; r < 2; r++) {
          await Promise.all(devs.map((dv) => ctx.route([dv, 'Core', 'NMS'], { color: C.tele, label: r ? undefined : 'telemetry', shape: 'bit', hopDelay: 0 })));
          draw((r + 1) / 2);
        }
        setUtil(ctx, [['Core', 'SW-A', 42], ['Core', 'SW-B', 67], ['Core', 'R-Edge', 58], ['R-Edge', 'Internet', 61], ['Core', 'Web', 34], ['Core', 'R-Backup', 3]]);
        ctx.caption('Kanallar ustida yuklama: <span style="color:#35e0a1">yashil</span> &lt;60%, <span style="color:#ffb547">sariq</span> 60–85%, <span style="color:#ff5d5d">qizil</span> &gt;85%');
      },
    },
    {
      title: 'AI: anomaliyalarni aniqlash',
      simple: "AI har kuni tarmoqni kuzatib, “odatda qanday bo‘lishini” o‘rganib oladi. Tungi soat 3 da to‘satdan katta trafik paydo bo‘lsa, bu g‘alati — xuddi qo‘riqchi yarim tunda ofisda chiroq yonganini sezgandek. Oddiy “chegaradan oshdimi?” qoidasi buni sezmasdi, AI esa ogohlantirdi.",
      text: `<p>Statik chegara (“CPU &gt; 90%”) ko‘p yolg‘on signal beradi. AI har bir metrikaning <b>normal xulq-atvorini</b> (kunlik/haftalik ritm) o‘rganadi va undan og‘ishni topadi.</p>
      <p>Usullar: statistik (z-score, EWMA), <b>Isolation Forest</b>, k-means, <b>autoencoder</b>, LSTM. Natija — <b>anomaliya balli</b>.</p>`,
      async run(ctx) {
        await ctx.focus('SW-B', 10, 6);
        const el = ctx.note('anom', 'SW-B trafigi: normal profil va anomaliya', '', '⚠');
        const base = Array.from({ length: 48 }, (_, i) => 40 + 25 * Math.sin((i / 48) * Math.PI * 2 - 1.5) + 4 * noise(i));
        const real = base.map((v, i) => (i >= 36 && i <= 39 ? v + 38 - (i - 36) * 3 : v + 3 * noise(i, 2)));
        el.innerHTML = chart([{ pts: base, from: 0, color: '#6b7c92', dash: true }, { pts: real.slice(0, 30), from: 0, color: '#4aa3ff' }], { max: 120 });
        await ctx.wait(0.8);
        el.innerHTML = chart([{ pts: base, from: 0, color: '#6b7c92', dash: true }, { pts: real, from: 0, color: '#4aa3ff', marks: [37] }], { max: 120 }) +
          `<div class="meter-row"><span>Anomaliya balli</span><div class="bar" style="--c:#ff5d5d"><i style="--w:91%"></i></div><b>0.91</b></div>
           <div style="font-size:11.5px;color:#9fb0c5">Kulrang — o‘rganilgan normal profil, ko‘k — real qiymat</div>`;
        ctx.d['SW-B'].ring('#ffb547');
        ctx.d['SW-B'].badge('anomaliya 0.91', '#ffb547');
        setUtil(ctx, [['Core', 'SW-B', 88]]);
        await ctx.route(['SW-B', 'Core', 'NMS'], { color: C.tele, label: 'ifInOctets ↑', hopDelay: 0 });
        ctx.caption('Tungi soat 03:00 da odatiy bo‘lmagan trafik — <b>AI ogohlantirdi</b> (statik chegara buni ko‘rmasdi)', 'warn');
      },
    },
    {
      title: 'Nosozlikni oldindan bashorat qilish',
      simple: "Mashinangiz dvigateli buzilishidan oldin g‘alati ovoz chiqaradi — tajribali usta buni eshitib, oldindan ta’mirlaydi. AI ham optik modulning harorati va xatolari asta oshayotganini ko‘rib, “3 soatdan keyin buziladi” deydi. Shuning uchun trafik oldindan zaxira yo‘lga (R-Backup) o‘tkaziladi.",
      text: `<p><b>Prediktiv modellar</b> (Random Forest, LSTM, gradient boosting) uskuna belgilarini kuzatadi: CRC xatolar, optik signal sathi, harorat, ventilyator tezligi.</p>
      <p>Model <b>RUL</b> (Remaining Useful Life — qolgan ishlash vaqti) ni baholaydi va nosozlik <b>sodir bo‘lishidan oldin</b> ogohlantiradi — trafikni zaxira yo‘lga oldindan o‘tkazish mumkin.</p>`,
      async run(ctx) {
        await ctx.view([5, 12, 12], [5, 0.5, -3.5]);
        const el = ctx.note('rul', 'R-Edge ↔ Internet: optik modul holati', '', '⏱');
        const rx = Array.from({ length: 30 }, (_, i) => 80 - (i > 12 ? (i - 12) ** 1.55 : 0) + 2 * noise(i, 3));
        el.innerHTML = chart([{ pts: rx, from: 0, color: '#ffb547' }], { max: 100, xl: 'optik signal (Rx, nisbiy) →' }) +
          `<div class="kv" style="margin-top:6px"><span>CRC xatolar</span><span>12 → 1 840 /min</span><span>Harorat</span><span>71 °C ↑</span><span>RUL bashorati</span><span style="color:#ff5d5d">≈ 3 soat</span><span>Ishonch</span><span>94 %</span></div>`;
        const r = ctx.d['R-Edge'];
        r.ring('#ffb547');
        r.badge('RUL ≈ 3 soat', '#ffb547');
        await ctx.route(['R-Edge', 'Core', 'NMS'], { color: C.trap, label: 'PREDICT', sub: 'SFP nosozligi', hopDelay: 0 });
        ctx.caption('AI: <b>3 soat ichida</b> optik modul ishdan chiqadi → trafik oldindan R-Backup ga', 'warn');
        ctx.linkOf('R-Edge', 'Internet').setLabel('');
        ctx.linkOf('R-Edge', 'Internet').state('blocked', '⚠');
        setUtil(ctx, [['Core', 'R-Edge', 5], ['Core', 'R-Backup', 57]]);
        await ctx.route(['SW-A', 'Core', 'R-Backup', 'Internet'], { color: C.data, label: 'trafik', hopDelay: 0.03 });
      },
    },
    {
      title: 'Nosozlik va ildiz sababni tahlil qilish (RCA)',
      simple: "Bitta kabel uzilganda o‘nlab qurilma birdaniga “Yordam!” deb signal beradi. AI bularning hammasini bitta asosiy sababga bog‘laydi — xuddi shifokor isitma, yo‘tal va bosh og‘rig‘i bitta shamollashdan ekanini aniqlagandek. Natijada 6 ta signal o‘rniga bitta aniq vazifa ochiladi.",
      text: `<p>Optik modul haqiqatan ishdan chiqdi. Bitta nosozlik <b>alarm bo‘roni</b>ni keltirib chiqaradi: o‘nlab qurilma va xizmatlardan xabarlar.</p>
      <p>AI <b>korrelyatsiya</b> va topologiya grafi orqali ularni bitta <b>ildiz sababga</b> (root cause) bog‘laydi. Trafik avvaldan zaxira yo‘lda — foydalanuvchilar uzilishni sezmadi.</p>`,
      async run(ctx) {
        await ctx.view([2, 13, 15], [2, 0.3, -1.5]);
        const t = ctx.table('alarms', 'Alarmlar (AI korrelyatsiya)', ['Vaqt', 'Manba', 'Xabar']);
        const l = ctx.linkOf('R-Edge', 'Internet');
        l.state('down');
        ctx.d['R-Edge'].ring('#ff5d5d');
        const al = [['14:02:11', 'R-Edge', 'Te0/0/0 linkDown'], ['14:02:11', 'R-Edge', 'BGP neighbor Down'], ['14:02:12', 'Core', 'OSPF route change'], ['14:02:13', 'Web', 'tashqi API kechikishi ↑'], ['14:02:14', 'SW-A', 'foydalanuvchi shikoyati'], ['14:02:15', 'NMS', 'SLA probe timeout']];
        for (const a of al) {
          t.add(a, true, 'bad');
          await ctx.wait(0.25);
        }
        await Promise.all([ctx.route(['R-Edge', 'Core', 'NMS'], { color: C.trap, label: 'TRAP', hopDelay: 0 }), ctx.route(['Web', 'Core', 'NMS'], { color: C.trap, label: 'ALARM', hopDelay: 0 })]);
        await ctx.wait(0.4);
        t.rows([['14:02:11', '<b>R-Edge Te0/0/0</b>', '<b>ILDIZ SABAB: optik modul (SFP)</b>']]);
        t.mark(0);
        t.add(['', '↳ 5 ta alarm', 'oqibat sifatida guruhlandi'], true, 'ok');
        ctx.caption('6 alarm → <b>1 ta ildiz sabab</b>. Chipta avtomatik ochildi: “SFP modulni almashtirish”', 'ok');
      },
    },
    {
      title: 'Yuklamani prognozlash (ARIMA, LSTM)',
      simple: "Ob-havo bashorati kabi: o‘tgan haftalardagi trafikka qarab, AI kelajakdagi yuklamani taxmin qiladi. Grafikda chiziq qachon 80% chegaradan oshishi ko‘rinadi — demak, kanalni oldindan kengaytirish kerak, toki foydalanuvchilar sekinlikni sezmasin.",
      text: `<p>Vaqt qatorlari modellari (<b>ARIMA</b>, <b>Prophet</b>, <b>LSTM</b>) tarixiy yuklamadan kelajakni bashorat qiladi. Sifat metrikalari: <b>MAE</b>, <b>RMSE</b>, <b>MAPE</b>.</p>
      <p>Prognoz yordamida kanal sig‘imi o‘z vaqtida kengaytiriladi, ortiqcha xarajat qilinmaydi.</p>`,
      async run(ctx) {
        await ctx.view([0.5, 14, 17], [0.5, 0.3, -0.5]);
        const el = ctx.note('fc', 'Core ↔ Internet yuklamasi: tarix va prognoz (haftalar)', '', '📈');
        const hist = Array.from({ length: 26 }, (_, i) => 30 + i * 1.35 + 7 * Math.sin(i * 0.9) + 3 * noise(i, 4));
        const fc = Array.from({ length: 12 }, (_, i) => 30 + (25 + i) * 1.35 + 7 * Math.sin((25 + i) * 0.9));
        const band = fc.map((v, i) => [v - 3 - i * 0.8, v + 3 + i * 0.8]);
        el.innerHTML = chart([{ pts: hist, from: 0, color: '#4aa3ff' }], { n: 37, max: 100, vline: 25, hline: 80 });
        await ctx.wait(0.8);
        el.innerHTML = chart([{ pts: hist, from: 0, color: '#4aa3ff' }, { pts: fc, from: 25, color: '#c38bff', dash: true, band }], { n: 37, max: 100, vline: 25, hline: 80 }) +
          `<div style="font-size:11.5px;color:#9fb0c5">Ko‘k — tarix, binafsha — LSTM prognozi (ishonch oralig‘i bilan)</div>`;
        const t = ctx.table('metrics', 'Modellar aniqligi', ['Model', 'MAE', 'MAPE']);
        t.rows([['Naive', '7.9', '14.2 %'], ['ARIMA', '4.1', '7.6 %'], ['LSTM', '2.8', '5.1 %']]);
        t.mark(2);
        ctx.caption('Prognoz: <b>~9 haftadan so‘ng</b> 80% chegaradan oshadi → kanalni hozirdan kengaytirish rejalashtiriladi', 'warn');
      },
    },
    {
      title: 'Intellektual boshqaruv: SDN va Intent-based tarmoq',
      simple: "Taksi haydovchisiga “Aeroportga tezroq” deysiz, qaysi ko‘chadan yurishni u o‘zi hal qiladi. Intent-based tarmoqda ham ma’mur faqat maqsadni aytadi (“video tez ishlasin”), boshqaruvchi (SDN controller) esa qurilmalarga kerakli sozlamalarni o‘zi yuboradi — ekranda shu buyruqlar tarqalishini ko‘ryapsiz.",
      text: `<p><b>SDN</b>da boshqaruv tekisligi markaziy <b>kontrollerga</b> ko‘chiriladi; u qurilmalarga oqim qoidalarini (OpenFlow, NETCONF) yuboradi.</p>
      <p><b>Intent-based networking</b>: administrator <i>nima</i> kerakligini aytadi (“videokonferensiya kechikishi &lt; 50 ms”), tizim uni avtomatik konfiguratsiyaga aylantiradi va doimiy tekshiradi. <b>Reinforcement learning</b> marshrutlarni optimallashtiradi.</p>`,
      async run(ctx) {
        await ctx.view([-2, 13, 15], [-2, 0.3, 0]);
        ctx.d.NMS.set({ role: 'SDN kontroller · AI' });
        ctx.note('intent', 'Intent (niyat)', `<p style="font-family:var(--mono);color:#ffd98a">“Video trafik ustuvor bo‘lsin, kechikish &lt; 50 ms, Bino B kanali 80% dan oshmasin”</p>
          <div style="font-size:12px">↓ tarjima: QoS siyosati (DSCP EF), ECMP yuklama taqsimoti, SW-B uplink chegarasi</div>`, '🎯');
        const t = ctx.table('flows', 'Yuborilgan oqim qoidalari', ['Qurilma', 'Moslik', 'Amal']);
        const rules = [['Core', 'dscp=EF (video)', 'queue 1 (ustuvor)'], ['SW-B', 'uplink > 80%', 'ECMP: 2 yo‘l'], ['SW-A', 'udp 3478-3481', 'mark EF'], ['R-Backup', 'default', 'weight 50']];
        await Promise.all(rules.map(([dv]) => ctx.route(dv === 'Core' ? ['NMS', 'Core'] : ['NMS', 'Core', dv], { color: C.flow, label: 'FLOW_MOD', shape: 'key', hopDelay: 0.03 })));
        for (const r of rules) t.add(r);
        ctx.d['SW-B'].ring(null);
        ctx.d['SW-B'].clearBadges();
        setUtil(ctx, [['Core', 'SW-B', 64], ['Core', 'SW-A', 48]]);
        ctx.caption('Intent bajarildi: video kechikishi <b>23 ms</b>, SW-B yuklamasi 64% ✓', 'ok');
      },
    },
    {
      title: 'Xulosa: avtonom tarmoq sari',
      simple: "Kelajak tarmog‘i o‘zini o‘zi kuzatadi, muammoni oldindan sezadi va o‘zi tuzatadi — xuddi avtopilotdagi samolyot kabi. Inson esa nazorat qiladi va muhim qarorlarni qabul qiladi.",
      text: `<ul><li><b>Monitoring</b>: SNMP → streaming telemetriya, NetFlow.</li><li><b>AI</b>: anomaliya aniqlash, nosozlik bashorati (RUL), ildiz sabab tahlili.</li><li><b>Prognoz</b>: ARIMA/LSTM bilan sig‘imni rejalashtirish.</li><li><b>Boshqaruv</b>: SDN + intent-based + RL → <b>o‘zini o‘zi boshqaradigan</b> tarmoq.</li></ul>
      <p>Muammolar: ma’lumot sifati, modelning tushuntirilishi (XAI), xavfsizlik, mutaxassislar.</p>`,
      async run(ctx) {
        await ctx.view([0.5, 14, 17], [0.5, 0.3, -0.5], 1.4);
        await Promise.all(['SW-A', 'SW-B', 'R-Backup', 'Web'].map((dv) => ctx.route([dv, 'Core', 'NMS'], { color: C.tele, shape: 'bit', hopDelay: 0 })));
      },
    },
  ],
};
