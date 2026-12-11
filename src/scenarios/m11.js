// 11-ma'ruza: Amaliy sath. Sun'iy intellekt yordamida tarmoq trafigini tahlil qilish
const C = { unk: 0x8a96a6, web: 0x4aa3ff, video: 0xc38bff, voip: 0x35e0a1, mal: 0xff3b3b, copy: 0xffd23f, alert: 0xff5d5d };
const FLOWS = [
  { path: ['PC1', 'SW1', 'Core', 'R1', 'Internet'], cls: 'Web', c: C.web, conf: 97 },
  { path: ['Internet', 'R1', 'Core', 'SW2', 'Laptop'], cls: 'Video', c: C.video, conf: 94 },
  { path: ['PC2', 'SW1', 'Core', 'SW2', 'Laptop'], cls: 'VoIP', c: C.voip, conf: 91 },
  { path: ['PC2', 'SW1', 'Core', 'R1', 'Internet'], cls: 'Web', c: C.web, conf: 88 },
  { path: ['Internet', 'R1', 'Core', 'SW1', 'PC1'], cls: 'Video', c: C.video, conf: 96 },
  { path: ['Laptop', 'SW2', 'Core', 'R1', 'Internet'], cls: 'Zararli', c: C.mal, conf: 99 },
];

function meter(el, v, th = 70) {
  const c = v >= th ? '#ff5d5d' : v >= th * 0.6 ? '#ffb547' : '#35e0a1';
  el.innerHTML = `<div class="meter-row"><span>Anomaliya</span><div class="bar" style="--c:${c}"><i style="--w:${v}%"></i></div><b>${v}</b></div>
    <div class="meter-row"><span>Chegara</span><div class="bar" style="--c:#6b7c92"><i style="--w:${th}%"></i></div><b>${th}</b></div>
    <p style="margin:6px 0 0">${v >= th ? '<b style="color:#ff5d5d">🚨 OGOHLANTIRISH: DDoS gumoni</b>' : 'Holat: normal'}</p>`;
}

function forecastSvg(n) {
  const hist = [40, 38, 35, 33, 36, 48, 66, 78, 82, 80, 76, 79, 84, 88, 86, 80, 74, 70, 72, 78, 85, 90, 72, 55];
  const fc = [44, 41, 38, 40, 50, 69, 82, 87];
  const W = 340, H = 160, X = (i) => 26 + i * 10, Y = (v) => H - 20 - v * 1.3;
  const shown = Math.max(0, Math.min(fc.length, n));
  const hp = hist.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
  const fcp = [[hist.length - 1, hist[hist.length - 1]], ...fc.slice(0, shown).map((v, i) => [hist.length + i, v])];
  const band = fcp.map(([i, v]) => `${X(i)},${Y(v + 4 + (i - 23) * 1.3)}`).join(' ') + ' ' + [...fcp].reverse().map(([i, v]) => `${X(i)},${Y(v - 4 - (i - 23) * 1.3)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">
    <line x1="26" y1="${H - 20}" x2="${W - 4}" y2="${H - 20}" stroke="#3a4656"/><line x1="26" y1="8" x2="26" y2="${H - 20}" stroke="#3a4656"/>
    <line x1="${X(23)}" y1="8" x2="${X(23)}" y2="${H - 20}" stroke="#6b7c92" stroke-dasharray="3 3"/>
    <text x="${X(11)}" y="${H - 6}" fill="#6b7c92" font-size="10" text-anchor="middle">o‘tgan 24 soat</text>
    <text x="${X(27)}" y="${H - 6}" fill="#ffb547" font-size="10" text-anchor="middle">prognoz</text>
    <polygon points="${band}" fill="rgba(255,181,71,0.18)"/>
    <polyline points="${hp}" fill="none" stroke="#4aa3ff" stroke-width="2"/>
    <polyline points="${fcp.map(([i, v]) => `${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="#ffb547" stroke-width="2.4" stroke-dasharray="5 3"/>
    <text x="30" y="16" fill="#6b7c92" font-size="10">Gbit/s</text>
  </svg><p style="margin:2px 0 0">Model: LSTM · MAPE ≈ 6.8% · ertangi pik: <b>${shown >= 7 ? '87%' : '…'}</b> yuklama</p>`;
}

export default {
  kind: 'lecture',
  num: 11,
  title: 'Sun’iy intellekt yordamida trafik tahlili',
  subtitle: 'Amaliy sath protokollari, oqim xususiyatlari, ML/DL klassifikatsiya, anomaliyalarni aniqlash, prognoz',
  tags: ['Amaliy sath', 'NetFlow', 'ML', 'Klassifikatsiya', 'Anomaliya', 'LSTM'],
  intro: {
    goal: 'Sun’iy intellekt tarmoqdan o‘tayotgan trafikni “ko‘rib”, qaysi biri video, qaysi biri qo‘ng‘iroq, qaysi biri hujum ekanini qanday ajratishini va kelajakdagi yuklamani qanday bashorat qilishini ko‘ramiz.',
    analogy: 'Aeroportdagi tajribali xavfsizlik xodimini tasavvur qiling: u chamadonni ochmasdan ham, tashqi ko‘rinishi va xatti-harakatiga qarab shubhali yo‘lovchini sezadi. AI ham paket ichini o‘qimasdan, uning o‘lchami, tezligi va ritmiga qarab trafik turini aniqlaydi.',
    learn: ['Trafik qanday yig‘iladi va “xususiyatlar”ga aylantiriladi', 'Model trafikni turlarga ajratishni qanday o‘rganadi va qanchalik aniq ishlaydi', 'Shifrlangan trafikni ham qanday tanib olish mumkin', 'DDoS hujumi qanday avtomatik aniqlanib to‘xtatiladi'],
  },

  setup(ctx) {
    ctx.dev('cloud', 'Internet', [0, -12]);
    ctx.dev('hacker', 'Botnet', [-10, -12], { role: 'tajovuzkor' });
    ctx.dev('router', 'R1', [0, -7], { role: 'Chegara' });
    ctx.dev('l3switch', 'Core', [0, -2.5], { role: 'SPAN port' });
    ctx.dev('switch', 'SW1', [-6.5, 1.5]);
    ctx.dev('switch', 'SW2', [6.5, 1.5]);
    ctx.dev('pc', 'PC1', [-9, 7], { ip: '10.1.1.11' });
    ctx.dev('pc', 'PC2', [-3.5, 7], { ip: '10.1.1.12' });
    ctx.dev('laptop', 'Laptop', [6.5, 7], { ip: '10.1.2.21' });
    ctx.dev('server', 'AI-Analitika', [9, -5.5], { role: 'Kollektor · ML model' });
    ctx.link('Internet', 'R1', { type: 'fiber' });
    ctx.link('Botnet', 'Internet', { type: 'fiber' });
    ctx.link('R1', 'Core');
    ctx.link('Core', 'SW1');
    ctx.link('Core', 'SW2');
    ctx.link('SW1', 'PC1');
    ctx.link('SW1', 'PC2');
    ctx.link('SW2', 'Laptop');
    ctx.link('Core', 'AI-Analitika', { type: 'fiber', label: 'mirror / NetFlow' });
    ctx.view([0, 13, 18], [0, 0.5, -2]);
    ctx.legend([
      { color: '#8a96a6', text: 'Noma’lum trafik' }, { color: '#4aa3ff', text: 'Web' }, { color: '#c38bff', text: 'Video' },
      { color: '#35e0a1', text: 'VoIP' }, { color: '#ff3b3b', text: 'Zararli' }, { color: '#ffd23f', text: 'Nusxa → analitika' },
    ]);
  },

  steps: [
    {
      title: 'Amaliy sath protokollari',
      simple: 'Biz har kuni ishlatadigan dasturlar — brauzer, pochta, video qo‘ng‘iroq — har biri o‘z “tili”da (protokolida) gaplashadi. Ekranda turli trafik oqimlarini ko‘ryapsiz, lekin hozircha tizim qaysi biri nima ekanini bilmaydi — hammasi kulrang, “noma’lum”.',
      text: `<p><b>Amaliy sath</b> — foydalanuvchi dasturlari bevosita ishlatadigan protokollar: HTTP/HTTPS, DNS, SMTP, FTP, SSH, SIP/RTP, QUIC. Ular <b>mijoz–server</b> yoki <b>P2P</b> arxitekturasida ishlaydi.</p>
      <p>Tarmoqda bir vaqtda turli xil trafik oqadi. Administrator uchun savol: <b>bu qanday trafik va u xavfsizmi?</b></p>`,
      async run(ctx) {
        ctx.table('proto', 'Amaliy sath protokollari', ['Protokol', 'Port', 'Transport'], '◇').rows([
          ['HTTP / HTTPS', '80 / 443', 'TCP (HTTP/3: UDP)'], ['DNS', '53', 'UDP / TCP'], ['SMTP / IMAP', '25 / 993', 'TCP'],
          ['FTP', '20, 21', 'TCP'], ['SSH', '22', 'TCP'], ['SIP / RTP', '5060 / dinamik', 'UDP'], ['QUIC', '443', 'UDP'],
        ]);
        await ctx.view([0, 13, 18], [0, 0.5, -2], 1.2);
        ctx.caption('Turli trafik — hali hammasi “noma’lum”');
        await Promise.all(FLOWS.slice(0, 5).map((f, i) => ctx.wait(i * 0.35).then(() => ctx.route(f.path, { color: C.unk, label: '?', hopDelay: 0.03, pulse: false }))));
      },
    },
    {
      title: 'Trafikni yig‘ish: oqimlar va xususiyatlar',
      simple: 'Asosiy kommutator o‘tayotgan trafik nusxasini analitika serveriga yuboradi. Server har bir “suhbat” (oqim) uchun raqamlar yozib boradi: qancha paket, qancha bayt, qancha davom etdi. Shifokor bemorni harorat, bosim, puls bilan tavsiflagani kabi — jadvalda shularni ko‘ryapsiz.',
      text: `<p>Core kommutatorda <b>port mirroring (SPAN)</b> yoki <b>NetFlow/IPFIX</b> yoqilgan: o‘tayotgan har bir paketning nusxasi yoki oqim statistikasi analitika serveriga yuboriladi.</p>
      <p><b>Oqim (flow)</b> — bir xil <b>5-tuple</b> ga ega paketlar: manba IP, manzil IP, manba port, manzil port, protokol. CICFlowMeter bir oqimdan 80 dan ortiq xususiyat chiqaradi.</p>`,
      async run(ctx) {
        const t = ctx.table('flows', 'Oqimlar jadvali (NetFlow)', ['Manba', 'Manzil', 'Proto', 'Bayt', 'Davom.'], '≋');
        t.clear();
        await ctx.view([3, 11, 14], [3, 0.5, -3]);
        const rows = [
          ['10.1.1.11:52110', '142.250.1.1:443', 'TCP', '1.2 MB', '8.1 s'],
          ['151.101.6.1:443', '10.1.2.21:60211', 'UDP', '48 MB', '310 s'],
          ['10.1.1.12:16384', '10.1.2.21:16386', 'UDP', '2.1 MB', '120 s'],
        ];
        for (let i = 0; i < 3; i++) {
          const f = FLOWS[i];
          const ci = f.path.indexOf('Core');
          await ctx.route(f.path.slice(0, ci + 1), { color: C.unk, label: '?', hopDelay: 0.03, pulse: false });
          await Promise.all([
            ctx.route(f.path.slice(ci), { color: C.unk, hopDelay: 0.03, pulse: false }),
            ctx.send('Core', 'AI-Analitika', { color: C.copy, label: 'nusxa', shape: 'bit' }),
          ]);
          t.add(rows[i]);
        }
        ctx.caption('Analitika serveri har bir oqimni raqamlar ro‘yxatiga (xususiyatlarga) aylantiradi', 'ok');
      },
    },
    {
      title: 'Ma’lumotlar to‘plami va tayyorlash',
      simple: 'AI o‘rganishi uchun misollar kerak: “Mana bu — video, mana bu — hujum” deb belgilangan minglab yozuvlar. Bola rasmlarga qarab mushuk va itni ajratishni o‘rgangani kabi. Avval ma’lumot tozalanadi va o‘rgatish hamda tekshirish qismlariga bo‘linadi.',
      text: `<p>Modelni o‘qitish uchun <b>belgilangan (labeled)</b> ma’lumotlar kerak. Mashhur to‘plamlar: <b>NSL-KDD</b>, <b>UNSW-NB15</b>, <b>CIC-IDS2017</b>, <b>CIC-DDoS2019</b>, <b>ISCX VPN-nonVPN</b>.</p>
      <p>Tayyorlash: tozalash, <b>normallashtirish</b>, kategoriyalarni kodlash, sinflarni <b>muvozanatlash</b> (SMOTE), train/test ga bo‘lish (masalan 80/20).</p>`,
      async run(ctx) {
        ctx.note('feat', 'Xususiyatlar vektori (bitta oqim)', `<div class="kv">
          <span>Flow Duration</span><span>8.1 s</span><span>Tot Fwd Pkts</span><span>412</span><span>Tot Bwd Pkts</span><span>1 033</span>
          <span>Pkt Len Mean</span><span>842 B</span><span>Flow IAT Mean</span><span>5.6 ms</span><span>SYN / FIN flags</span><span>1 / 1</span>
          <span>Bytes/s</span><span>148 KB/s</span><span>Dst Port</span><span>443</span></div>`, '⧉');
        ctx.table('ds', 'Ma’lumotlar to‘plamlari', ['To‘plam', 'Yil', 'Mazmuni'], '🗂').rows([
          ['NSL-KDD', '2009', 'KDD’99 tozalangan, 41 xususiyat'], ['UNSW-NB15', '2015', '9 hujum turi'],
          ['CIC-IDS2017', '2017', 'zamonaviy hujumlar, 80+ xususiyat'], ['CIC-DDoS2019', '2019', 'DDoS turlari'], ['ISCX VPN-nonVPN', '2016', 'shifrlangan ilovalar'],
        ]);
        await ctx.focus('AI-Analitika', 9, 4);
        ctx.d['AI-Analitika'].pulse(C.copy, 2.5);
        await ctx.wait(1.2);
      },
    },
    {
      title: 'Trafik klassifikatsiyasi: model o‘rganadi',
      simple: 'Model misollardan o‘rgandi va endi har bir yangi oqimga darhol “yorliq” qo‘yadi: Web, Video, VoIP. Ekranda paketlar o‘z turiga qarab rangga bo‘yalayotganini ko‘ryapsiz. Laptopdan chiqayotgan shubhali oqim esa qizil bilan belgilandi.',
      text: `<p>Klassik ML: <b>Random Forest</b>, <b>XGBoost/LightGBM</b> — oqim xususiyatlari bo‘yicha. Chuqur o‘rganish: <b>1D-CNN</b> (paket baytlari), <b>LSTM/GRU</b> (paketlar ketma-ketligi).</p>
      <p>O‘qitilgandan so‘ng model har bir oqimga sinf (<b>Web, Video, VoIP, Zararli</b>) va ishonch darajasini beradi.</p>`,
      async run(ctx) {
        const el = ctx.note('train', 'Model o‘qitish (Random Forest)', '', '🧠');
        await ctx.view([0, 13, 18], [0, 0.5, -2]);
        await ctx.tween(2.5, (k) => {
          const ep = Math.round(k * 50), acc = (62 + 35.4 * (1 - Math.pow(1 - k, 3))).toFixed(1);
          el.innerHTML = `<div class="meter-row"><span>Epoxa ${ep}/50</span><div class="bar"><i style="--w:${k * 100}%"></i></div><b>${Math.round(k * 100)}%</b></div>
            <div class="meter-row"><span>Aniqlik</span><div class="bar" style="--c:#35e0a1"><i style="--w:${acc}%"></i></div><b>${acc}</b></div>`;
        }, (k) => k);
        ctx.d['AI-Analitika'].badge('model ✓ 97.4%', '#35e0a1');
        ctx.caption('Endi har bir oqim real vaqtda sinflanadi');
        await Promise.all(FLOWS.map((f, i) => ctx.wait(i * 0.4).then(() => ctx.route(f.path, { color: f.c, label: f.cls, sub: `${f.conf}%`, hopDelay: 0.03, pulse: false }))));
        ctx.caption('🔴 Laptopdan shubhali oqim: virus xakerning serveri bilan bog‘lanmoqda (C2)', 'bad');
        ctx.d['Laptop'].badge('⚠ zararli', '#ff3b3b');
      },
    },
    {
      title: 'Sifat metrikalari: chalkashlik matritsasi',
      simple: 'Imtihondagi kabi: model qancha savolga to‘g‘ri javob berdi? Jadvalning diagonali — to‘g‘ri javoblar, qolgan kataklar — chalkashtirilganlar (masalan, videoni qo‘ng‘iroq deb o‘ylagan). Foizlar modelning qanchalik ishonchli ekanini ko‘rsatadi.',
      text: `<p>Model sifati <b>chalkashlik matritsasi</b> (confusion matrix) bilan baholanadi: diagonal — to‘g‘ri javoblar. Metrikalar: <b>Accuracy</b>, <b>Precision</b> (yolg‘on signallar kamligi), <b>Recall</b> (hujumni o‘tkazib yubormaslik), <b>F1</b>.</p>
      <p>Xavfsizlikda <b>Recall</b> ayniqsa muhim — o‘tkazib yuborilgan hujum qimmatga tushadi.</p>`,
      async run(ctx) {
        const M = [[960, 22, 8, 10], [18, 970, 9, 3], [6, 12, 975, 7], [4, 2, 3, 991]];
        const L = ['Web', 'Video', 'VoIP', 'Zararli'];
        const cell = (v, i, j) => `<td style="text-align:center;background:${i === j ? `rgba(53,224,161,${v / 1400})` : v > 10 ? 'rgba(255,93,93,.18)' : 'transparent'}">${v}</td>`;
        ctx.note('cm', 'Chalkashlik matritsasi (test: 4000 oqim)', `
          <table><thead><tr><th>Haqiqiy ↓ / Bashorat →</th>${L.map((l) => `<th>${l}</th>`).join('')}</tr></thead>
          <tbody>${M.map((r, i) => `<tr><td><b>${L[i]}</b></td>${r.map((v, j) => cell(v, i, j)).join('')}</tr>`).join('')}</tbody></table>
          <div class="kv" style="margin-top:8px"><span>Accuracy</span><span>97.4%</span><span>Precision (Zararli)</span><span>98.0%</span><span>Recall (Zararli)</span><span>99.1%</span><span>F1</span><span>98.5%</span></div>`, '▦');
        await ctx.focus('AI-Analitika', 9, 4);
        await ctx.wait(1);
      },
    },
    {
      title: 'Shifrlangan trafikni tanib olish',
      simple: 'Ko‘p trafik shifrlangan — ichini o‘qib bo‘lmaydi, xuddi yopiq konvert kabi. Lekin konvertning qalinligi va qanchalik tez-tez kelishiga qarab ham ko‘p narsani bilish mumkin. Grafikda video va qo‘ng‘iroqning paket o‘lchamlari qanday farq qilishini ko‘ryapsiz.',
      text: `<p>Bugun trafikning 90% dan ortig‘i <b>shifrlangan</b> (TLS, QUIC) — payloadni o‘qib bo‘lmaydi. Lekin model <b>meta-ma’lumotlar</b> bo‘yicha ishlaydi: paket o‘lchamlari ketma-ketligi, vaqt oraliqlari (IAT), TLS SNI, JA3 barmoq izi.</p>
      <p>Masalan, video oqim — katta paketlarning davriy “portlashlari”, VoIP — kichik, bir tekis paketlar.</p>`,
      async run(ctx) {
        const bars = (arr, c) => arr.map((v, i) => `<rect x="${i * 13}" y="${60 - v}" width="9" height="${v}" fill="${c}"/>`).join('');
        ctx.note('enc', 'Paket o‘lchamlari ketma-ketligi (SPLT)', `
          <p style="margin:0">🎬 Video (TLS):</p><svg viewBox="0 0 260 62" width="100%">${bars([58, 58, 58, 57, 58, 8, 6, 58, 58, 58, 58, 58, 7, 5, 58, 58, 57, 58, 6, 58], '#c38bff')}</svg>
          <p style="margin:4px 0 0">📞 VoIP (SRTP):</p><svg viewBox="0 0 260 62" width="100%">${bars(Array(20).fill(14), '#35e0a1')}</svg>
          <p style="margin:4px 0 0">🌐 Web (TLS):</p><svg viewBox="0 0 260 62" width="100%">${bars([6, 40, 12, 58, 58, 30, 6, 4, 45, 10, 58, 22, 6, 5, 3, 50, 12, 4, 3, 2], '#4aa3ff')}</svg>`, '🔒');
        await ctx.view([0, 13, 18], [0, 0.5, -2]);
        await Promise.all([FLOWS[1], FLOWS[2], FLOWS[0]].map((f, i) => ctx.wait(i * 0.4).then(() => ctx.route(f.path, { color: f.c, label: `🔒 ${f.cls}`, sub: 'TLS · SPLT bo‘yicha', hopDelay: 0.03, pulse: false }))));
        ctx.caption('Payload o‘qilmasa ham, sinf to‘g‘ri aniqlandi', 'ok');
      },
    },
    {
      title: 'Anomal trafikni aniqlash: DDoS',
      simple: 'Minglab zararlangan kompyuterlar (botnet) bir vaqtda serverga “yopirilib” keldi — do‘kon eshigiga bir vaqtda ming kishi tiqilgandek. AI g‘ayrioddiy holatni darhol sezdi (xavf ko‘rsatkichi qizarib ketdi) va routerga hujumchilarni to‘sish buyrug‘ini yubordi. Oddiy foydalanuvchilar esa ishlashda davom etmoqda.',
      text: `<p><b>Anomaliyalarni aniqlash</b> — “normal” xatti-harakat modelini o‘rganib, undan chetlanishni topish: <b>Isolation Forest</b>, <b>autoenkoder</b>, statistik usullar. Afzalligi — oldin ko‘rilmagan (<b>zero-day</b>) hujumlarni ham sezadi.</p>
      <p>Botnet minglab so‘rovlar bilan tarmoqqa hujum qilmoqda — anomaliya bahosi chegaradan oshadi va avtomatik choralar ko‘riladi.</p>`,
      async run(ctx) {
        const el = ctx.note('anom', 'Anomaliya bahosi (Isolation Forest)', '', '📈');
        meter(el, 12);
        await ctx.view([-3, 12, 14], [-3, 0.5, -7]);
        ctx.caption('Hujum! Zararlangan kompyuterlar (botnet) sekundiga 200 000 paket yubormoqda', 'bad');
        let score = 12;
        await Promise.all(Array.from({ length: 12 }, (_, i) => ctx.wait(i * 0.18).then(async () => {
          await ctx.route(['Botnet', 'Internet', 'R1'], { color: C.mal, shape: 'bit', label: i % 4 === 0 ? 'SYN' : undefined, hopDelay: 0.01, pulse: false });
          score = Math.min(96, score + 7);
          meter(el, score);
        })));
        meter(el, 96);
        ctx.d['R1'].badge('🚨 anomaliya', '#ff5d5d');
        await ctx.send('R1', 'Core', { color: C.copy, shape: 'bit', label: 'telemetriya' });
        await ctx.send('Core', 'AI-Analitika', { color: C.alert, label: 'ALERT', sub: 'score 96' });
        ctx.caption('Model R1 ga avtomatik qoida yubordi: botnet manzillarini bloklash');
        await ctx.route(['AI-Analitika', 'Core', 'R1'], { color: C.voip, label: 'ACL / RTBH', hopDelay: 0.03 });
        ctx.linkOf('Internet', 'R1').state('blocked', '⛔ filtr');
        await ctx.route(['Botnet', 'Internet', 'R1'], { color: C.mal, shape: 'bit', stopAt: 0.6, drop: true, hopDelay: 0.01 });
        ctx.linkOf('Internet', 'R1').state('up', '🛡 filtrlangan');
        meter(el, 18);
        ctx.caption('Hujum to‘xtatildi, oddiy trafik o‘tmoqda', 'ok');
      },
    },
    {
      title: 'Real vaqt tizimi arxitekturasi',
      simple: 'Butun jarayon zavod konveyeriga o‘xshaydi: trafik yig‘iladi → raqamlarga aylantiriladi → model baho beradi → xavf bo‘lsa ogohlantirish chiqadi. Bularning hammasi soniyaning bir qismida bajariladi.',
      text: `<p>Ishlab chiqarishdagi tizim konveyer ko‘rinishida: <b>yig‘ish</b> (SPAN, NetFlow, Zeek) → <b>oqim/navbat</b> (Kafka) → <b>xususiyatlar</b> (CICFlowMeter, Spark) → <b>model</b> (inferens) → <b>ogohlantirish</b> (SIEM, SOAR, firewall API).</p>
      <p>Talablar: past kechikish (ms), yuqori o‘tkazuvchanlik, modelni muntazam qayta o‘qitish.</p>`,
      async run(ctx) {
        const stages = ['📥 Yig‘ish', '📨 Kafka', '⚙ Xususiyat', '🧠 Model', '🚨 SIEM'];
        const el = ctx.note('pipe', 'Konveyer (pipeline)', '', '⇢');
        const draw = (a) => { el.innerHTML = `<div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap">${stages.map((s, i) => `<span class="chip" style="--c:${i <= a ? '#35e0a1' : '#6b7c92'};padding:4px 7px">${s}</span>${i < stages.length - 1 ? '→' : ''}`).join('')}</div><p style="margin:8px 0 0">Kechikish: <b>${a >= 4 ? '≈ 40 ms' : '…'}</b> · 1.2 mln oqim/soat</p>`; };
        draw(-1);
        await ctx.view([3, 11, 14], [4, 0.5, -3]);
        for (let a = 0; a < stages.length; a++) {
          draw(a);
          if (a === 0) await ctx.send('Core', 'AI-Analitika', { color: C.copy, label: 'oqim', shape: 'bit' });
          else { ctx.d['AI-Analitika'].pulse(a === 4 ? C.alert : C.copy, 1.8); await ctx.wait(0.6); }
        }
        ctx.caption('Paketdan ogohlantirishgacha — millisekundlar', 'ok');
      },
    },
    {
      title: 'Trafik hajmini prognozlash',
      simple: 'Ob-havo prognozi kabi: model o‘tgan kunlardagi yuklamaga qarab ertangi kunni bashorat qiladi. Grafikda kechqurun 20:00 da tarmoq juda band bo‘lishi ko‘rinyapti — administrator buni oldindan bilib, kanalni kengaytirib qo‘yishi mumkin.',
      text: `<p>Vaqt qatorlari modellari — <b>ARIMA</b>, <b>Prophet</b>, <b>LSTM</b> — o‘tgan yuklamaga qarab kelajakni bashorat qiladi. Bu <b>sig‘imni rejalashtirish</b>, avtomatik masshtablash va QoS sozlash uchun ishlatiladi.</p>
      <p>Prognoz noaniqlik oralig‘i (ishonch zonasi) bilan beriladi; aniqlik MAE, RMSE, MAPE bilan o‘lchanadi.</p>`,
      async run(ctx) {
        const el = ctx.note('fc', 'Trafik prognozi (LSTM)', forecastSvg(0), '📊');
        await ctx.view([0, 13, 18], [0, 0.5, -2]);
        await ctx.tween(3, (k) => { el.innerHTML = forecastSvg(Math.round(k * 8)); }, (k) => k);
        ctx.caption('Ertaga soat 20:00 da yuklama 87% bo‘ladi → kanal kengligini oldindan oshirish', 'warn');
        ctx.linkOf('Internet', 'R1').setLabel('10 → 20 Gbit/s (reja)');
      },
    },
    {
      title: 'Xavflar va xulosa',
      simple: 'AI kuchli yordamchi, lekin xatosiz emas: xakerlar uni aldashga urinishi mumkin, vaqt o‘tib trafik o‘zgarsa model “eskiradi”, ba’zan oddiy trafikni xavfli deb o‘ylaydi. Shuning uchun yakuniy qarorni baribir inson nazorat qiladi.',
      text: `<ul><li><b>Adversarial hujumlar</b> — tajovuzkor trafikni modelni aldaydigan qilib o‘zgartiradi.</li><li><b>Concept drift</b> — trafik tabiati o‘zgaradi, model eskiradi → qayta o‘qitish.</li><li><b>Yolg‘on signallar</b> (false positive) operatorlarni charchatadi.</li><li><b>Maxfiylik</b> va <b>tushuntiriluvchanlik</b> (XAI, SHAP).</li></ul><p>AI an’anaviy qoidalarga asoslangan vositalarni <b>to‘ldiradi</b>, lekin to‘liq almashtirmaydi.</p>`,
      async run(ctx) {
        ctx.table('risk', 'Xavflar va choralar', ['Xavf', 'Chora'], '⚠').rows([
          ['Adversarial misollar', 'adversarial o‘qitish, ansambl'], ['Concept drift', 'monitoring, qayta o‘qitish'],
          ['False positive', 'chegarani sozlash, inson nazorati'], ['Maxfiylik', 'anonimlashtirish, federated learning'], ['“Qora quti”', 'SHAP / LIME tushuntirish'],
        ]);
        await ctx.view([0, 14, 20], [0, 0.5, -2], 1.5);
        await Promise.all(FLOWS.slice(0, 5).map((f, i) => ctx.wait(i * 0.3).then(() => ctx.route(f.path, { color: f.c, label: f.cls, hopDelay: 0.03, pulse: false }))));
      },
    },
  ],
};
