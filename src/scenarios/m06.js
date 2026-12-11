// 6-ma'ruza: Simsiz va mobil tarmoqlar — Wi-Fi, CSMA/CA, WPA2, uyali aloqa, handover
const C = { beacon: 0x5fd0ff, mgmt: 0xc38bff, key: 0xffd23f, rts: 0xffb547, cts: 0x35e0a1, data: 0x4aa3ff, ack: 0x35e0a1, bad: 0xff5d5d, cell1: 0x4aa3ff, cell2: 0x35e0a1, cell3: 0xffb547 };
const R = 4.6; // uyali hujayra radiusi
const T1 = [20, 0], T2 = [20 + 1.5 * R, (Math.sqrt(3) / 2) * R], T3 = [20 + 1.5 * R, -(Math.sqrt(3) / 2) * R];

function hexCell(ctx, [x, z], color, name) {
  const { THREE } = ctx;
  const g = new THREE.Group();
  const fill = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.09, depthWrite: false }));
  fill.rotation.x = -Math.PI / 2;
  fill.position.y = 0.03;
  g.add(fill);
  const pts = [];
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R, 0.05, Math.sin(a) * R)); }
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), toneMapped: false })));
  g.position.set(x, 0, z);
  ctx.add(g);
  ctx.label(name, [x - R * 0.62, 0.3, z], 'lbl plain');
  return fill;
}

function unbadge(dev, text) {
  dev.badges = dev.badges.filter((b) => b.text !== text);
  dev.updateLabel();
}

function meters(el, a, b) {
  el.innerHTML = `
    <div class="meter-row"><span>BTS-1</span><div class="bar" style="--c:#4aa3ff"><i style="--w:${a}%"></i></div><b>${Math.round(-50 - (100 - a) * 0.6)} dBm</b></div>
    <div class="meter-row"><span>BTS-2</span><div class="bar" style="--c:#35e0a1"><i style="--w:${b}%"></i></div><b>${Math.round(-50 - (100 - b) * 0.6)} dBm</b></div>
    <p style="margin:6px 0 0;font-size:12px">Xizmat ko‘rsatuvchi: <b>${a >= b ? 'BTS-1' : 'BTS-2'}</b></p>`;
}

export default {
  kind: 'lecture',
  num: 6,
  title: 'Simsiz va mobil tarmoqlar',
  subtitle: 'Wi-Fi (802.11), CSMA/CA, WPA2, yashirin tugun, uyali aloqa, handover, 1G–5G',
  tags: ['Wi-Fi', 'CSMA/CA', 'WPA2', 'GSM/LTE/5G', 'Handover', 'Bluetooth'],
  intro: {
    goal: 'Kabelsiz — radio to‘lqinlar orqali — ulanish qanday ishlashini ko‘ramiz: Wi-Fi’ga ulanish, parolni himoyalash, navbat bilan “gapirish” va telefon bir minoradan boshqasiga o‘tganda aloqa uzilmasligi.',
    analogy: 'Wi-Fi — bitta xonada ko‘p odam gaplashayotganiga o‘xshaydi: hamma bir “havo”dan foydalanadi, shuning uchun navbat bilan gapirish kerak. Uyali aloqa esa estafetaga o‘xshaydi: siz yurganingizda bir minora sizni keyingisiga “uzatib” beradi.',
    learn: ['Wi-Fi nima va qaysi chastotalarda ishlaydi', 'Noutbuk Wi-Fi’ga qanday ulanadi va parol qanday himoyalanadi', 'Qurilmalar bir-biriga xalaqit bermasligi uchun qanday navbat qiladi', 'Mobil telefon yo‘lda ketayotganda aloqa nega uzilmaydi'],
  },

  setup(ctx) {
    ctx.dev('router', 'R1', [0, -6], { ip: '192.168.0.1', role: 'Shlyuz' });
    ctx.dev('ap', 'AP', [0, -1], { role: 'SSID: TATU-WiFi', info: { kanal: '6 (2.4 GHz)' } });
    ctx.dev('laptop', 'Noutbuk-A', [-7, 3.5], { mac: 'A4:5E:60:11:22:01' });
    ctx.dev('laptop', 'Noutbuk-B', [7, 3.5], { mac: 'A4:5E:60:11:22:02' });
    ctx.dev('phone', 'Telefon', [0, 5], { ip: '192.168.0.23' });
    ctx.link('R1', 'AP', { label: 'PoE uplink' });
    ctx.link('AP', 'Telefon', { type: 'wireless' });

    // uyali tarmoq hududi
    hexCell(ctx, T1, C.cell1, 'Hujayra 1');
    hexCell(ctx, T2, C.cell2, 'Hujayra 2');
    hexCell(ctx, T3, C.cell3, 'Hujayra 3');
    ctx.dev('tower', 'BTS-1', T1, { role: 'eNodeB' });
    ctx.dev('tower', 'BTS-2', T2, { role: 'eNodeB' });
    ctx.dev('tower', 'BTS-3', T3, { role: 'eNodeB' });
    ctx.dev('router', 'Yadro', [32, -2], { role: 'EPC / 5GC yadro' });
    ctx.link('BTS-1', 'Yadro', { type: 'fiber' });
    ctx.link('BTS-2', 'Yadro', { type: 'fiber' });
    ctx.link('BTS-3', 'Yadro', { type: 'fiber' });
    ctx.dev('phone', 'Mobil', [T1[0] - 1.5, T1[1] + 2], { role: 'UE' });

    ctx.view([0, 9, 15], [0, 1, 0]);
    ctx.legend([
      { color: '#5fd0ff', text: 'Beacon / radio' }, { color: '#c38bff', text: 'Boshqaruv kadrlari' }, { color: '#ffd23f', text: 'Kalit almashinuvi' },
      { color: '#ffb547', text: 'RTS' }, { color: '#35e0a1', text: 'CTS / ACK' }, { color: '#4aa3ff', text: 'Ma’lumot' },
    ]);
  },

  steps: [
    {
      title: 'Simsiz tarmoqlar asoslari',
      simple: 'Hozir ekranda kirish nuqtasi (AP) va unga simsiz ulangan qurilmalarni ko‘ryapsiz. Kabel o‘rniga ma’lumot radio to‘lqinlar bilan uchadi — xuddi radio yoki televizor signali kabi. Bluetooth — bir necha metr, Wi-Fi — bino, uyali aloqa — butun shahar.',
      text: `<p>Simsiz tarmoqda ma’lumot <b>radio to‘lqinlar</b> orqali uzatiladi. Qamrov bo‘yicha: <b>WPAN</b> (Bluetooth), <b>WLAN</b> (Wi-Fi), <b>WMAN</b> (WiMAX), <b>WWAN</b> (uyali aloqa).</p>
      <p>Kirish nuqtasi (<b>AP</b>) simli tarmoq bilan simsiz qurilmalar orasida “ko‘prik” vazifasini bajaradi. U doimiy ravishda atrofga signal tarqatadi.</p>`,
      async run(ctx) {
        ctx.table('class', 'Simsiz tarmoqlar tasnifi', ['Tur', 'Masofa', 'Texnologiya'], '◎').rows([
          ['WPAN', '≈ 10 m', 'Bluetooth, Zigbee, NFC'],
          ['WLAN', '≈ 50–100 m', 'Wi-Fi (IEEE 802.11)'],
          ['WMAN', '≈ 50 km', 'WiMAX (802.16)'],
          ['WWAN', 'mamlakat', 'GSM, LTE, 5G NR'],
          ['LPWAN', '2–15 km', 'LoRaWAN, NB-IoT'],
        ]);
        await ctx.view([0, 9, 15], [0, 1, 0], 1.2);
        for (let i = 0; i < 3; i++) { ctx.radio('AP', C.beacon); await ctx.wait(0.7); }
      },
    },
    {
      title: 'Chastota diapazonlari va kanallar',
      simple: 'Wi-Fi kanallari — radiodagi to‘lqinlarga o‘xshaydi. Ikki qo‘shni bir xil kanalda bo‘lsa, ikki radiostansiya bir to‘lqinda gapirgandek bir-birini bosib ketadi. Shuning uchun 2.4 GHz da faqat 1, 6, 11 kanallar bir-biriga xalaqit bermaydi.',
      text: `<p>Wi-Fi asosan <b>2.4 GHz</b> va <b>5 GHz</b> (Wi-Fi 6E/7 — 6 GHz) diapazonlarida ishlaydi. 2.4 GHz da kanallar 22 MHz kenglikda va bir-birini qoplaydi — faqat <span class="hl">1, 6, 11</span> kanallar o‘zaro halaqit bermaydi.</p>
      <p>5 GHz da kanallar ko‘p va qoplanmaydi, lekin to‘lqin devorlardan yomonroq o‘tadi.</p>`,
      async run(ctx) {
        let arcs = '';
        for (let ch = 1; ch <= 13; ch++) {
          const x = 20 + (ch - 1) * 20;
          const hot = ch === 1 || ch === 6 || ch === 11;
          arcs += `<path d="M${x - 44} 92 Q${x} ${hot ? -20 : 10} ${x + 44} 92" fill="${hot ? 'rgba(53,224,161,0.18)' : 'none'}" stroke="${hot ? '#35e0a1' : 'rgba(160,180,210,0.35)'}" stroke-width="${hot ? 2 : 1}"/>`;
          arcs += `<text x="${x}" y="106" fill="${hot ? '#35e0a1' : '#6b7c92'}" font-size="10" text-anchor="middle">${ch}</text>`;
        }
        ctx.note('ch', '2.4 GHz kanallari', `<svg viewBox="-30 0 320 112" width="100%">${arcs}<line x1="-30" y1="92" x2="290" y2="92" stroke="#3a4656"/></svg><p style="margin:4px 0 0">Yashil — qoplanmaydigan kanallar 1 / 6 / 11.</p>`, '≋');
        ctx.table('std', 'IEEE 802.11 standartlari', ['Standart', 'Diapazon', 'Maks. tezlik'], '≡').rows([
          ['802.11b', '2.4 GHz', '11 Mbit/s'], ['802.11g', '2.4 GHz', '54 Mbit/s'], ['802.11n (Wi-Fi 4)', '2.4/5 GHz', '600 Mbit/s'],
          ['802.11ac (Wi-Fi 5)', '5 GHz', '6.9 Gbit/s'], ['802.11ax (Wi-Fi 6)', '2.4/5/6 GHz', '9.6 Gbit/s'], ['802.11be (Wi-Fi 7)', '2.4/5/6 GHz', '46 Gbit/s'],
        ]);
        await ctx.focus('AP', 10, 5);
        ctx.radio('AP', 0x35e0a1);
        await ctx.wait(0.5);
        ctx.radio('AP', 0x4aa3ff);
        await ctx.wait(0.5);
        ctx.radio('AP', 0xffb547);
        await ctx.wait(0.8);
      },
    },
    {
      title: 'Wi-Fi ga ulanish: Beacon, Probe, Auth, Association',
      simple: 'AP har soniyada bir necha marta “Men shu yerdaman, nomim TATU-WiFi!” deb e’lon qiladi (Beacon). Noutbuk shuni eshitib, “Ulanishim mumkinmi?” deb so‘raydi, AP esa “Ha, marhamat” deydi. Ekranda shu savol-javob xabarlari uchib borayotganini ko‘ryapsiz.',
      text: `<p>AP har ~100 ms da <b>Beacon</b> kadrini tarqatadi (SSID, kanal, xavfsizlik turi). Noutbuk-A tarmoqni tanlaydi va <b>Probe Request/Response</b>, <b>Authentication</b>, <b>Association Request/Response</b> kadrlarini almashadi.</p>
      <p>Shundan so‘ng qurilma AP ga “bog‘lanadi” (associated).</p>`,
      async run(ctx) {
        const { d } = ctx;
        await ctx.view([-3, 8, 13], [-2.5, 1, 1]);
        ctx.caption('📡 <b>Beacon</b>: “SSID: TATU-WiFi, kanal 6, WPA2”');
        ctx.radio('AP', C.beacon);
        await Promise.all([
          ctx.send('AP', 'Noutbuk-A', { color: C.beacon, label: 'Beacon', sub: 'SSID TATU-WiFi' }),
          ctx.send('AP', 'Noutbuk-B', { color: C.beacon, label: 'Beacon' }),
        ]);
        const pairs = [
          ['Noutbuk-A', 'AP', 'Probe Req', 'SSID?'], ['AP', 'Noutbuk-A', 'Probe Resp', 'imkoniyatlar'],
          ['Noutbuk-A', 'AP', 'Auth Req', 'Open System'], ['AP', 'Noutbuk-A', 'Auth Resp', 'muvaffaqiyatli'],
          ['Noutbuk-A', 'AP', 'Assoc Req', ''], ['AP', 'Noutbuk-A', 'Assoc Resp', 'AID = 1'],
        ];
        for (const [a, b, l, s] of pairs) {
          ctx.caption(`<b>${l}</b>${s ? ' — ' + s : ''}`);
          await ctx.send(a, b, { color: C.mgmt, label: l, sub: s, dur: 0.9, shape: 'frame' });
        }
        ctx.link('AP', 'Noutbuk-A', { type: 'wireless' });
        d['Noutbuk-A'].badge('associated', '#c38bff');
        ctx.caption('Noutbuk-A AP ga bog‘landi', 'ok');
      },
    },
    {
      title: 'WPA2: 4 bosqichli kalit almashinuvi',
      simple: 'Parolning o‘zi hech qachon havoga chiqmaydi! Noutbuk va AP 4 ta xabar almashib, ikkalasi ham parolni bilishini isbotlaydi va umumiy “maxfiy kalit” yasaydi. Bu eshik oldida parolni baqirmasdan, faqat ikkalangiz biladigan savol-javob bilan tanishishga o‘xshaydi.',
      text: `<p>Bog‘langandan keyin ma’lumot shifrlanishi kerak. <b>WPA2-PSK</b> da parol (PSK) tarmoq orqali <b>hech qachon uzatilmaydi</b>. Buning o‘rniga <b>4-way handshake</b> bajariladi: ANonce, SNonce+MIC, GTK, ACK.</p>
      <p>Natijada ikkala tomonda bir xil <b>PTK</b> seans kaliti hosil bo‘ladi va trafik AES-CCMP bilan shifrlanadi.</p>`,
      async run(ctx) {
        const { d } = ctx;
        await ctx.view([-3, 8, 13], [-2.5, 1, 1]);
        const msgs = [
          ['AP', 'Noutbuk-A', '1/4 ANonce', 'AP tasodifiy soni'],
          ['Noutbuk-A', 'AP', '2/4 SNonce+MIC', 'PTK hisoblandi'],
          ['AP', 'Noutbuk-A', '3/4 GTK+MIC', 'guruh kaliti'],
          ['Noutbuk-A', 'AP', '4/4 ACK', 'kalitlar o‘rnatildi'],
        ];
        for (const [a, b, l, s] of msgs) {
          ctx.caption(`🔑 <b>${l}</b> — ${s}`);
          await ctx.send(a, b, { color: C.key, label: l, sub: s, shape: 'key', dur: 1 });
        }
        d['Noutbuk-A'].badge('WPA2 🔒', '#ffd23f');
        ctx.linkOf('AP', 'Noutbuk-A').setLabel('AES-CCMP 🔒');
        ctx.table('sec', 'Wi-Fi xavfsizlik protokollari', ['Protokol', 'Shifr', 'Holat'], '🔒').rows([
          ['WEP', 'RC4', '<span style="color:#ff5d5d">buzilgan</span>'], ['WPA', 'TKIP', '<span style="color:#ffb547">eskirgan</span>'],
          ['WPA2', 'AES-CCMP', '<span style="color:#35e0a1">keng tarqalgan</span>'], ['WPA3', 'AES + SAE', '<span style="color:#35e0a1">tavsiya etiladi</span>'],
        ]);
        ctx.caption('Endi kadrlar shifrlangan holda uzatiladi', 'ok');
      },
    },
    {
      title: 'CSMA/CA: to‘qnashuvdan qochish',
      simple: 'Majlisda gapirishdan oldin hamma jimligini tekshirasiz va qo‘l ko‘tarasiz. Noutbuk ham shunday: avval efirni tinglaydi, so‘ng “Gapirsam bo‘ladimi?” (RTS) deydi, AP “Gapiring!” (CTS) deydi, qolganlar esa jim turadi. Oxirida AP “Eshitdim” (ACK) deb tasdiqlaydi.',
      text: `<p>Radiokanalda to‘qnashuvni “eshitib” bo‘lmaydi, shuning uchun Wi-Fi <b>CSMA/CA</b> ishlatadi: qurilma kanalni tinglaydi, <b>DIFS</b> va tasodifiy <b>backoff</b> kutadi.</p>
      <p>Ixtiyoriy <b>RTS/CTS</b>: qurilma “gapirishga ruxsat” so‘raydi; CTS ni eshitgan boshqa qurilmalar <b>NAV</b> taymerini o‘rnatib, jim turadi. Har bir kadr <b>ACK</b> bilan tasdiqlanadi.</p>`,
      async run(ctx) {
        const { d } = ctx;
        ctx.link('AP', 'Noutbuk-B', { type: 'wireless' });
        await ctx.view([0, 9, 15], [0, 1, 1]);
        const bo = ctx.label('Kanal bandmi? …', [7, 3.6, 3.5], 'lbl float');
        ctx.caption('Noutbuk-B avval “efir bo‘shmi?” deb tinglaydi va biroz kutadi (<b>DIFS + backoff</b>)');
        for (let n = 5; n >= 0; n--) { bo.set(`backoff: <b>${n}</b> slot`); await ctx.wait(0.3); }
        bo.remove();
        ctx.caption('<b>RTS</b> — “Gapirishga ruxsat bering”: Noutbuk-B 1500 bayt yubormoqchi');
        await ctx.send('Noutbuk-B', 'AP', { color: C.rts, label: 'RTS', sub: 'duration=300µs', shape: 'frame' });
        ctx.caption('<b>CTS</b> — AP: “Gapiring!”. Qolganlar buni eshitib, jim turadi (NAV)');
        ctx.radio('AP', C.cts);
        await Promise.all(['Noutbuk-A', 'Noutbuk-B', 'Telefon'].map((t) => ctx.send('AP', t, { color: C.cts, label: 'CTS', shape: 'frame' })));
        d['Noutbuk-A'].badge('NAV ⏳', '#ffb547');
        d['Telefon'].badge('NAV ⏳', '#ffb547');
        ctx.caption('Noutbuk-B ma’lumot yuboradi');
        await ctx.send('Noutbuk-B', 'AP', { color: C.data, label: 'DATA', sub: '1500 B' });
        await ctx.send('AP', 'Noutbuk-B', { color: C.ack, label: 'ACK', shape: 'frame' });
        unbadge(d['Noutbuk-A'], 'NAV ⏳');
        unbadge(d['Telefon'], 'NAV ⏳');
        ctx.caption('Kadr tasdiqlandi — kanal yana bo‘sh', 'ok');
      },
    },
    {
      title: 'Yashirin tugun (hidden node) muammosi',
      simple: 'Ikki noutbuk AP ning ikki tomonida — bir-birini eshitmaydi, xuddi devor ortidagi ikki odam o‘qituvchiga bir vaqtda gapirgandek. Ekranda ikkala xabar AP da to‘qnashib, yo‘qolayotganini ko‘ryapsiz. Yechim: avval AP dan ruxsat so‘rash (RTS/CTS) — AP ni ikkalasi ham eshitadi.',
      text: `<p>Noutbuk-A va Noutbuk-B AP ni eshitadi, lekin bir-biridan <b>juda uzoq</b> — bir-birining signalini eshitmaydi. Ikkalasi kanalni “bo‘sh” deb o‘ylab, bir vaqtda uzatadi → AP da <b>to‘qnashuv</b>.</p>
      <p>Yechim — <b>RTS/CTS</b>: AP yuborgan CTS ni ikkalasi ham eshitadi.</p>`,
      async run(ctx) {
        const { THREE } = ctx;
        await ctx.view([0, 10, 15], [0, 1, 1]);
        const a = ctx.d['Noutbuk-A'].antennaWorld(), b = ctx.d['Noutbuk-B'].antennaWorld();
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineDashedMaterial({ color: new THREE.Color(C.bad).multiplyScalar(2), dashSize: 0.3, gapSize: 0.2, toneMapped: false }));
        line.computeLineDistances();
        ctx.add(line);
        ctx.label('✕ bir-birini eshitmaydi', [0, a.y + 0.4, (a.z + b.z) / 2], 'lbl marker down');
        ctx.caption('Ikkala noutbuk bir vaqtda uzatadi…', 'warn');
        await Promise.all([
          ctx.send('Noutbuk-A', 'AP', { color: C.data, label: 'DATA A', stopAt: 0.95, drop: true }),
          ctx.send('Noutbuk-B', 'AP', { color: C.data, label: 'DATA B', stopAt: 0.95, drop: true }),
        ]);
        ctx.d['AP'].pulse(C.bad, 3);
        ctx.caption('💥 AP da <b>to‘qnashuv</b> — ikkala kadr yo‘qoldi', 'bad');
        await ctx.wait(1.2);
        ctx.caption('Yechim: RTS → CTS (hamma eshitadi) → faqat bittasi uzatadi');
        await ctx.send('Noutbuk-A', 'AP', { color: C.rts, label: 'RTS', shape: 'frame' });
        await Promise.all([ctx.send('AP', 'Noutbuk-A', { color: C.cts, label: 'CTS' }), ctx.send('AP', 'Noutbuk-B', { color: C.cts, label: 'CTS → NAV' })]);
        await ctx.send('Noutbuk-A', 'AP', { color: C.data, label: 'DATA A' });
        ctx.caption('Endi to‘qnashuv yo‘q', 'ok');
      },
    },
    {
      title: 'Uyali (cellular) tarmoq tuzilishi',
      simple: 'Shahar xaritada asalari uyasi kabi olti burchakli “hujayralar”ga bo‘lingan, har birining markazida minora bor. Telefon eng kuchli signalli minoraga ulanadi — ekranda shuni ko‘ryapsiz.',
      text: `<p>Mobil tarmoq hududi <b>hujayralarga (cell)</b> bo‘linadi — har birida tayanch stansiya (<b>BTS / eNodeB / gNodeB</b>). Qo‘shni hujayralar turli chastotalardan foydalanadi, uzoqdagilar esa chastotani <b>qayta ishlatadi</b>.</p>
      <p>Tayanch stansiyalar optik tola orqali <b>yadro tarmog‘iga</b> (GSM: MSC, LTE: EPC, 5G: 5GC) ulanadi.</p>`,
      async run(ctx) {
        await ctx.view([24, 13, 17], [24, 1.5, 0], 1.6);
        ctx.caption('Mobil qurilma eng kuchli signalli BTS-1 ga ulanadi');
        ctx.radio('Mobil', C.cell1);
        await ctx.send('Mobil', 'BTS-1', { color: C.data, label: 'RRC ulanish' });
        await ctx.route(['BTS-1', 'Yadro'], { color: C.data, label: 'Ro‘yxatdan o‘tish', sub: 'IMSI · autentifikatsiya' });
        await ctx.route(['Yadro', 'BTS-1'], { color: C.ack, label: 'Tasdiq' });
        await ctx.send('BTS-1', 'Mobil', { color: C.ack, label: 'OK' });
        ctx.d['Mobil'].badge('BTS-1', '#4aa3ff');
      },
    },
    {
      title: 'Handover: hujayradan hujayraga o‘tish',
      simple: 'Telefon bilan gaplashib ketyapsiz. Birinchi minoradan uzoqlashib, ikkinchisiga yaqinlashasiz — telefon “Ikkinchi minora yaxshiroq eshitilyapti” deb xabar beradi va tarmoq sizni ikkinchisiga ulaydi. Estafeta tayoqchasini uzatgandek — suhbat uzilmaydi.',
      text: `<p>Foydalanuvchi harakatlanganda signal kuchi o‘zgaradi. Telefon muntazam <b>o‘lchov hisobotini</b> (Measurement Report) yuboradi. Qo‘shni BTS signali kuchliroq bo‘lganda tarmoq <b>handover</b> buyrug‘ini beradi — qo‘ng‘iroq uzilmaydi.</p>
      <p>Boshqa operator tarmog‘iga o‘tish esa <b>roaming</b> deyiladi.</p>`,
      async run(ctx) {
        const { THREE, d } = ctx;
        const ph = d['Mobil'];
        const sig = ctx.note('sig', 'Signal kuchi (RSRP)', '', '📶');
        meters(sig, 92, 25);
        await ctx.view([24, 11, 15], [23, 1.5, 1], 1.2);
        // faol radio bog'lanish chizig'i
        const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
        const mat = new THREE.LineBasicMaterial({ color: new THREE.Color(C.cell1).multiplyScalar(2.2), toneMapped: false });
        const line = ctx.add(new THREE.Line(geo, mat));
        ctx.s.serving = 'BTS-1';
        ctx.loop(() => {
          const a = ph.antennaWorld(), b = d[ctx.s.serving].antennaWorld();
          geo.setFromPoints([a, b]);
        });
        const p0 = ph.pos.clone(), p1 = new THREE.Vector3(T2[0] + 1.2, 0, T2[1] + 1.5);
            await ctx.tween(5, (k) => {
          ph.pos.lerpVectors(p0, p1, k);
          const a = Math.round(92 - k * 70), b = Math.round(25 + k * 70);
          meters(sig, a, b);
        }, (k) => k);
        ctx.caption('📋 Telefon xabar beradi: “BTS-2 signali kuchliroq” (Measurement Report)');
        await ctx.send('Mobil', 'BTS-1', { color: C.mgmt, label: 'Meas. Report', sub: 'BTS-2: −58 dBm' });
        await ctx.route(['BTS-1', 'Yadro', 'BTS-2'], { color: C.mgmt, label: 'HO Request', hopDelay: 0.05 });
        await ctx.send('BTS-1', 'Mobil', { color: C.rts, label: 'HO Command', sub: '→ BTS-2' });
        ctx.s.serving = 'BTS-2';
        mat.color.set(C.cell2).multiplyScalar(2.2);
        unbadge(ph, 'BTS-1');
        ph.badge('BTS-2', '#35e0a1');
        await ctx.send('Mobil', 'BTS-2', { color: C.ack, label: 'HO Complete' });
        ctx.caption('✅ Handover yakunlandi — aloqa uzilmadi', 'ok');
      },
    },
    {
      title: 'Mobil aloqa avlodlari: 1G → 5G',
      simple: '1G — faqat ovoz, 2G — SMS, 3G — telefonda internet, 4G — telefonda video, 5G — juda tez va deyarli kechikishsiz aloqa (masalan, aqlli mashinalar uchun). Har bir avlod oldingisidan ko‘p marta tezroq.',
      text: `<p>Har bir avlod tezlik, kechikish va xizmatlar bo‘yicha sakrash qildi: 1G — analog ovoz, 2G — raqamli ovoz va SMS, 3G — mobil internet, 4G LTE — keng polosali internet, 5G — Gbit/s tezlik va ~1 ms kechikish (IoT, avtonom transport).</p>
      <p>Qisqa masofali texnologiyalar: <b>Bluetooth</b> (≈10 m), <b>Zigbee</b> (IoT, kam quvvat), <b>LoRaWAN</b> (km, juda past tezlik), <b>NFC</b> (bir necha sm).</p>`,
      async run(ctx) {
        ctx.table('gen', 'Mobil aloqa avlodlari', ['Avlod', 'Yil', 'Texnologiya', 'Tezlik'], '📱').rows([
          ['1G', '1980', 'AMPS (analog, FDMA)', '2.4 kbit/s'], ['2G', '1991', 'GSM (TDMA)', '64 kbit/s'],
          ['3G', '2001', 'UMTS (WCDMA)', '2–42 Mbit/s'], ['4G', '2009', 'LTE (OFDMA)', '100 Mbit/s – 1 Gbit/s'],
          ['5G', '2019', '5G NR (OFDMA, mmWave)', '1–20 Gbit/s'],
        ]);
        await ctx.view([16, 16, 24], [16, 1, 0], 1.8);
        for (const t of ['BTS-1', 'BTS-2', 'BTS-3']) ctx.radio(t, 0x4aa3ff);
        ctx.radio('AP', C.beacon);
        await ctx.wait(1.5);
      },
    },
  ],
};
