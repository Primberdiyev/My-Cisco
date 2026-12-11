// 4-ma'ruza: Ma'lumotlar uzatishning fizik muhiti. Fizik sath
const LANE = { cu: -4.5, fo: 0.5, wl: 5.5 };
const BITS = '10110010';

/** Signal "osillograf"i: havoda chiziq, har kadrda yangilanadi */
function scope(ctx, z, color, y = 3.3) {
  const { THREE } = ctx;
  const N = 320, X0 = -5, X1 = 5;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2), toneMapped: false }));
  ctx.add(line);
  // fon paneli
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 1.9), new THREE.MeshBasicMaterial({ color: 0x050a12, transparent: true, opacity: 0.75, depthWrite: false }));
  bg.position.set(0, y, z - 0.02);
  ctx.add(bg);
  const axis = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(X0, y, z - 0.01), new THREE.Vector3(X1, y, z - 0.01)]), new THREE.LineBasicMaterial({ color: 0x2a3a52 }));
  ctx.add(axis);
  const st = { mode: 'sine', atten: false, noise: false, repeater: false, amp: 0.65 };
  ctx.loop((dt, t) => {
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), x = X0 + u * (X1 - X0);
      const ph = u * 4 - t * 0.6;
      let v;
      if (st.mode === 'sine') v = Math.sin(ph * Math.PI * 2);
      else {
        const k = ((Math.floor(ph * 2) % 16) + 16) % 16;
        const bit = +BITS[Math.floor(k / 2) % 8];
        if (st.mode === 'nrz') v = bit ? 1 : -1;
        else { const half = ((ph * 2) % 1 + 1) % 1 < 0.5; v = bit ? (half ? -1 : 1) : (half ? 1 : -1); } // Manchester (IEEE 802.3)
      }
      let a = st.amp;
      if (st.atten) a *= st.repeater && u > 0.5 ? Math.exp(-(u - 0.5) * 2.2) : Math.exp(-u * 2.2);
      if (st.noise) v += (Math.random() - 0.5) * (st.atten ? 0.9 * (st.repeater && u > 0.5 ? (u - 0.5) : u) : 0.15);
      pos[i * 3] = x; pos[i * 3 + 1] = y + v * a; pos[i * 3 + 2] = z;
    }
    geo.attributes.position.needsUpdate = true;
  });
  return st;
}

/** o'ralgan juftlik: ikki spiral sim */
function twistedPair(ctx, z) {
  const { THREE } = ctx;
  for (const [ph, col] of [[0, 0xff8a1e], [Math.PI, 0xa9b0b8]]) {
    const pts = [];
    for (let i = 0; i <= 400; i++) {
      const u = i / 400, x = -5 + u * 10, a = u * Math.PI * 2 * 28 + ph;
      pts.push(new THREE.Vector3(x, 1.75 + Math.sin(a) * 0.07, z + Math.cos(a) * 0.07));
    }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 900, 0.045, 8), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.4, clearcoat: 0.6 }));
    m.castShadow = true;
    ctx.add(m);
  }
}

/** optik tola: shisha o'zak, ichida to'liq ichki qaytish bilan yorug'lik */
function fiber(ctx, z) {
  const { THREE } = ctx;
  const y = 2.0, R = 0.32;
  const clad = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 10, 32, 1, true).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.22, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
  clad.position.set(0, y, z);
  ctx.add(clad);
  const zig = [];
  for (let i = 0; i <= 20; i++) zig.push(new THREE.Vector3(-5 + i * 0.5, y + (i % 2 ? R * 0.85 : -R * 0.85), z));
  const path = new THREE.CurvePath();
  for (let i = 0; i < zig.length - 1; i++) path.add(new THREE.LineCurve3(zig[i], zig[i + 1]));
  const ray = new THREE.Line(new THREE.BufferGeometry().setFromPoints(zig), new THREE.LineBasicMaterial({ color: new THREE.Color(0xff8a1e).multiplyScalar(1.2), transparent: true, opacity: 0.35, toneMapped: false }));
  ctx.add(ray);
  const pulses = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb347).multiplyScalar(3), toneMapped: false }));
    ctx.add(p);
    pulses.push(p);
  }
  const st = { on: true };
  ctx.loop((dt, t) => {
    pulses.forEach((p, i) => {
      p.visible = st.on && BITS[i % 8] === '1';
      const u = ((t * 0.18 + i / pulses.length) % 1);
      p.position.copy(path.getPointAt(u));
    });
  });
  return st;
}

export default {
  kind: 'lecture',
  num: 4,
  title: 'Fizik sath: ma’lumot uzatish muhiti',
  subtitle: 'Mis kabel, optik tola, radio; signal kodlash (NRZ, Manchester), so‘nish va shovqin',
  tags: ['Fizik sath', 'UTP', 'Optika', 'Wi-Fi', 'NRZ', 'Manchester'],
  intro: {
    goal: '0 va 1 lar haqiqatda qanday qilib simdan, shishadan yoki havodan o‘tishini — elektr, yorug‘lik va radio signallar ko‘rinishida ko‘ramiz.',
    analogy: 'Do‘stingizga xabar yuborishning uch yo‘li: arqonni silkitish (mis kabel — elektr), fonar bilan yoqib-o‘chirish (optik tola — yorug‘lik) yoki baqirish (radio — havo orqali). Hammasida “ha/yo‘q” (1/0) uzatiladi.',
    learn: ['Ma’lumot qanday signallarga aylanadi', 'Mis kabel, optik tola va Wi-Fi qanday ishlaydi', 'Nega uzoq masofada signal kuchsizlanadi va buni qanday tuzatishadi', 'Qaysi muhit qayerda ishlatiladi'],
  },

  setup(ctx) {
    ctx.dev('switch', 'SW-A', [-8.5, LANE.cu], { role: 'mis (UTP)' });
    ctx.dev('switch', 'SW-B', [8.5, LANE.cu]);
    ctx.dev('switch', 'OPT-A', [-8.5, LANE.fo], { role: 'optika' });
    ctx.dev('switch', 'OPT-B', [8.5, LANE.fo]);
    ctx.dev('ap', 'AP', [-8, LANE.wl], { role: 'radio' });
    ctx.dev('laptop', 'Noutbuk', [8.5, LANE.wl + 0.5]);
    ctx.link('SW-A', 'SW-B', { type: 'eth', label: 'Cat 6 UTP' });
    ctx.link('OPT-A', 'OPT-B', { type: 'fiber', label: 'Optik tola' });
    ctx.link('AP', 'Noutbuk', { type: 'wireless' });
    twistedPair(ctx, LANE.cu);
    ctx.s.cu = scope(ctx, LANE.cu, 0x4aa3ff);
    ctx.s.fo = fiber(ctx, LANE.fo);
    ctx.s.wl = scope(ctx, LANE.wl, 0x5fd0ff, 3.6);
    ctx.label('<b>Mis: o‘ralgan juftlik</b>', [0, 4.55, LANE.cu], 'lbl');
    ctx.label('<b>Optik tola: yorug‘lik</b>', [0, 2.75, LANE.fo], 'lbl');
    ctx.label('<b>Radio: elektromagnit to‘lqin</b>', [0, 4.85, LANE.wl], 'lbl');
    ctx.view([0, 10, 17], [0, 1.6, 0.5]);
    ctx.legend([{ color: '#4aa3ff', text: 'Elektr signal', line: true }, { color: '#ffb347', text: 'Yorug‘lik impulsi' }, { color: '#5fd0ff', text: 'Radio to‘lqin', line: true }]);
  },

  steps: [
    {
      title: 'Fizik sath (OSI 1-qatlam)',
      simple: 'Eng pastki qavat ma’noni bilmaydi — u faqat 0 va 1 larni signalga aylantiradi. Ekranda bir xil bitlar uch xil yo‘l bilan ketyapti: mis kabelda elektr, optik tolada yorug‘lik, havoda radio to‘lqin bo‘lib.',
      text: `<p>Fizik sath bitlarni fizik muhit orqali <b>signal</b> ko‘rinishida uzatadi: <span class="hl">elektr</span> (mis), <span class="hl">yorug‘lik</span> (optika) yoki <span class="hl">radio</span>. PDU — <b>bit</b>. U ma’noni bilmaydi: faqat 0 va 1 ni signalga aylantiradi.</p>
      <p>Mexanik (ulagich), elektr (kuchlanish), funksional va protsedura tavsiflari shu sathda belgilanadi.</p>`,
      async run(ctx) {
        await ctx.view([0, 10, 17], [0, 1.6, 0.5]);
        ctx.caption('Bir xil bitlar <b>10110010</b> uch xil muhitda');
        await Promise.all(BITS.split('').map(async (b, i) => {
          await ctx.wait(i * 0.2);
          await Promise.all([
            ctx.send('SW-A', 'SW-B', { shape: 'bit', color: b === '1' ? 0x4aa3ff : 0x1d4a80, label: b, pulse: false }),
            ctx.send('OPT-A', 'OPT-B', { shape: 'bit', color: b === '1' ? 0xffb347 : 0x5a3a10, label: b, pulse: false }),
            ctx.send('AP', 'Noutbuk', { shape: 'bit', color: b === '1' ? 0x5fd0ff : 0x1d5a70, label: b, pulse: false }),
          ]);
        }));
      },
    },
    {
      title: 'Mis kabel: o‘ralgan juftlik (UTP/STP)',
      simple: 'Ekranda bir-biriga o‘ralgan ikki sim va ular ustida yugurayotgan to‘lqinni ko‘ryapsiz. Simlar o‘ralgani uchun tashqi “shovqin” ikkalasiga bir xil ta’sir qiladi va o‘zaro yo‘qolib ketadi — xuddi ikki kishi bir xil shovqinli xonada bir xil gapni aytgandek.',
      text: `<p><b>O‘ralgan juftlik</b> — 4 juft mis sim, har bir juftlik bir-biriga o‘ralgan: bu <b>elektromagnit shovqin</b> va o‘zaro ta’sirni (crosstalk) kamaytiradi. Ulagich — <b>RJ-45</b>, maksimal segment — <b>100 m</b>.</p>
      <p>UTP — ekransiz, STP/FTP — ekranlangan. Yuqori toifa — yuqori chastota va tezlik.</p>`,
      async run(ctx) {
        ctx.s.cu.mode = 'sine';
        ctx.table('cat', 'O‘ralgan juftlik toifalari', ['Toifa', 'Chastota', 'Tezlik', 'Masofa']).rows([
          ['Cat 5e', '100 MHz', '1 Gbit/s', '100 m'], ['Cat 6', '250 MHz', '1 / 10 Gbit/s', '100 / 55 m'], ['Cat 6a', '500 MHz', '10 Gbit/s', '100 m'], ['Cat 7', '600 MHz', '10 Gbit/s', '100 m'], ['Cat 8', '2000 MHz', '25–40 Gbit/s', '30 m'],
        ]);
        await ctx.view([0, 5, 8], [0, 2.2, LANE.cu]);
        ctx.caption('Simlar o‘ralgan — tashqi shovqin ikkalasiga teng tushadi va o‘zaro yo‘qoladi');
        await ctx.wait(2);
      },
    },
    {
      title: 'Signalni kodlash: NRZ va Manchester',
      simple: '1 va 0 ni signalda turlicha ko‘rsatish mumkin: oddiy usulda “yuqori kuchlanish = 1, past = 0”. Manchester usulida esa har bir bitning o‘rtasida signal sakraydi — bu qabul qiluvchiga “ritmni” yo‘qotmaslikka yordam beradi, xuddi qo‘shiq ritmini sanab turgandek.',
      text: `<p>Bitlar kuchlanish darajalari bilan kodlanadi. <b>NRZ-L</b>: 1 — yuqori, 0 — past daraja; oddiy, lekin uzun 0/1 ketma-ketligida <b>sinxronizatsiya yo‘qoladi</b>.</p>
      <p><b>Manchester</b> (IEEE 802.3, 10BASE-T): har bir bit o‘rtasida <b>o‘tish</b> bor (0: ↑, 1: ↓) — signalning o‘zi taktni tashiydi, lekin ikki baravar chastota kerak.</p>`,
      async run(ctx) {
        await ctx.view([0, 5, 8], [0, 2.6, LANE.cu]);
        ctx.note('enc', 'Kodlanayotgan bitlar', `<div class="bits">${BITS.split('').map((b) => `<span class="${b === '1' ? 'n' : 'h'}">${b}</span>`).join('')}</div>`, '⌁');
        ctx.s.cu.mode = 'nrz';
        ctx.caption('<b>NRZ-L</b>: 1 = +V, 0 = −V');
        await ctx.wait(3);
        ctx.s.cu.mode = 'manchester';
        ctx.caption('<b>Manchester</b>: har bit o‘rtasida signal sakraydi — qabul qiluvchi ritmni yo‘qotmaydi');
        await ctx.wait(3);
      },
    },
    {
      title: 'Optik tola: to‘liq ichki qaytish',
      simple: 'Optik tola — juda ingichka shisha ip. Ekranda yorug‘lik ip devorlariga urilib, ichkarida qaytib-qaytib oldinga yugurayotganini ko‘ryapsiz. Yorug‘lik bor — 1, yo‘q — 0. U juda tez va juda uzoqqa boradi.',
      text: `<p>Optik tolada ma’lumot <b>yorug‘lik impulslari</b> bilan uzatiladi. O‘zak (core) sindirish ko‘rsatkichi qobiqnikidan (cladding) katta — nur devorga urilib <b>to‘liq ichki qaytadi</b> va tolaning ichida qoladi.</p>
      <p>Afzalliklari: juda katta tezlik va masofa, elektromagnit shovqinga <b>to‘liq chidamli</b>, eshitib bo‘lmaydi.</p>`,
      async run(ctx) {
        ctx.table('fo', 'Optik tola turlari', ['Tur', 'O‘zak', 'Manba', 'Masofa']).rows([
          ['Single-mode (SMF)', '8–10 µm', 'lazer 1310/1550 nm', '10–100+ km'], ['Multi-mode (MMF)', '50 / 62,5 µm', 'LED/VCSEL 850 nm', '300–550 m'],
        ]);
        await ctx.view([-1, 4.2, 6.5], [0, 2, LANE.fo]);
        ctx.caption('Yorug‘lik impulslari (1) tola devorlaridan qaytib harakatlanadi; 0 — yorug‘lik yo‘q');
        await ctx.wait(3);
      },
    },
    {
      title: 'Simsiz muhit: radio to‘lqinlar',
      simple: 'Wi-Fi da sim umuman yo‘q — ma’lumot havoda radio to‘lqin bo‘lib tarqaladi (ekrandagi kengayayotgan sferalar). Radio stansiya musiqa uzatgani kabi, kirish nuqtasi ham noutbukka ma’lumot “eshittiradi”.',
      text: `<p>Simsiz tarmoqlarda signal <b>elektromagnit to‘lqin</b> sifatida havoda tarqaladi. Wi-Fi 2,4 / 5 / 6 GHz diapazonlarida ishlaydi, bit esa to‘lqinning <b>amplitudasi, chastotasi yoki fazasini</b> o‘zgartirish (modulyatsiya: ASK, FSK, PSK, QAM) orqali kodlanadi.</p>
      <p>Muhit umumiy — shuning uchun to‘qnashuvlar, shovqin va xavfsizlik muhim masala.</p>`,
      async run(ctx) {
        ctx.s.wl.mode = 'sine';
        ctx.table('wl', 'Simsiz texnologiyalar', ['Standart', 'Chastota', 'Tezlik', 'Masofa']).rows([
          ['Bluetooth 5', '2,4 GHz', '2 Mbit/s', '~10–40 m'], ['Wi-Fi 5 (ac)', '5 GHz', '3,5 Gbit/s', '~30 m'], ['Wi-Fi 6/6E (ax)', '2,4/5/6 GHz', '9,6 Gbit/s', '~30 m'], ['5G NR', '0,6–39 GHz', '~10 Gbit/s', 'km'],
        ]);
        await ctx.view([0, 6, 12], [0, 2.4, LANE.wl]);
        for (let i = 0; i < 3; i++) {
          ctx.radio('AP');
          await ctx.send('AP', 'Noutbuk', { color: 0x5fd0ff, label: 'Wi-Fi kadr' });
        }
      },
    },
    {
      title: 'So‘nish, shovqin va repiter',
      simple: 'Uzoq masofada signal xuddi uzoqdan eshitilgan ovoz kabi kuchsizlanadi va shovqin bilan aralashadi — ekrandagi to‘lqin buzilyapti. O‘rtaga repiter (kuchaytirgich) qo‘yilgach, signal yana toza va kuchli bo‘ldi.',
      text: `<p>Masofa ortgan sari signal <b>so‘nadi</b> (attenuation, dB/100 m) va unga <b>shovqin</b> qo‘shiladi — qabul qiluvchi 0 va 1 ni ajrata olmay qoladi.</p>
      <p><b>Repiter</b> (yoki hub, switch porti) signalni qabul qilib, <b>qayta tiklaydi</b> va kuchaytirib uzatadi. Shu sababli UTP segmenti 100 m bilan cheklanadi.</p>`,
      async run(ctx) {
        const st = ctx.s.cu;
        st.mode = 'nrz';
        await ctx.view([0, 5, 8], [0, 2.6, LANE.cu]);
        st.atten = true; st.noise = true;
        ctx.caption('Signal so‘nmoqda va shovqinlanmoqda…', 'warn');
        await ctx.wait(3);
        st.repeater = true;
        ctx.d['SW-A'].badge('repiter o‘rtada', '#35e0a1');
        ctx.caption('Repiter o‘rtada signalni qayta tikladi', 'ok');
        await ctx.wait(3);
      },
    },
    {
      title: 'Muhitlarni taqqoslash',
      simple: 'Ekranda uch muhit bir vaqtda ishlayapti: optik tola eng tez va eng uzoqqa boradi, lekin qimmat; mis kabel arzon va ofislar uchun yetarli; Wi-Fi qulay, lekin to‘siq va shovqinga sezgir.',
      text: `<p>Muhit tanlashda <b>tezlik (o‘tkazuvchanlik)</b>, <b>masofa</b>, <b>shovqinga chidamlilik</b>, <b>narx</b> va o‘rnatish qulayligi hisobga olinadi. Ofislarda — UTP, magistral va binolar orasida — optika, mobil foydalanuvchilar uchun — Wi-Fi.</p>`,
      async run(ctx) {
        Object.assign(ctx.s.cu, { atten: false, noise: false, repeater: false, mode: 'manchester' });
        ctx.d['SW-A'].clearBadges();
        ctx.table('cmp', 'Muhitlar taqqoslanishi', ['Muhit', 'Tezlik', 'Masofa', 'Shovqin', 'Narx']).rows([
          ['Koaksial', '10 Mbit/s', '185–500 m', 'o‘rta', 'past'], ['UTP Cat 6', '1–10 Gbit/s', '100 m', 'o‘rta', 'past'], ['Optika SMF', '10–400 Gbit/s', '100+ km', 'chidamli', 'yuqori'], ['Wi-Fi 6', '≤ 9,6 Gbit/s', '~30 m', 'sezgir', 'o‘rta'],
        ]);
        await ctx.view([0, 10, 17], [0, 1.6, 0.5]);
        await Promise.all([
          ctx.send('SW-A', 'SW-B', { color: 0x4aa3ff, label: '1 Gbit/s' }),
          ctx.send('OPT-A', 'OPT-B', { color: 0xffb347, label: '100 Gbit/s', dur: 0.8 }),
          ctx.send('AP', 'Noutbuk', { color: 0x5fd0ff, label: 'Wi-Fi' }),
        ]);
      },
    },
    {
      title: 'Fizik sath qurilmalari va xulosa',
      simple: 'Ekranda bitlar birin-ketin kabeldan o‘tyapti — bu barcha tarmoq ishining asosi. Kabel, ulagich, repiter va modem — shu eng pastki qavatning “ishchilari”.',
      text: `<ul><li><b>Kabel va ulagichlar</b>: RJ-45, LC/SC (optika), koaksial BNC.</li><li><b>Repiter / hub</b> — signalni qayta tiklaydi, hub barcha portlarga tarqatadi (bitta to‘qnashuv domeni).</li><li><b>Transiver / media-konverter</b> — mis ↔ optika.</li><li><b>Modem</b> — raqamli ↔ analog (modulyatsiya).</li></ul><p>Fizik sath — barcha yuqori sathlar uchun poydevor.</p>`,
      async run(ctx) {
        ctx.s.cu.mode = 'nrz';
        await ctx.view([0, 10, 17], [0, 1.6, 0.5]);
        await Promise.all(BITS.split('').map(async (b, i) => {
          await ctx.wait(i * 0.15);
          await ctx.send('SW-A', 'SW-B', { shape: 'bit', color: b === '1' ? 0x4aa3ff : 0x1d4a80, pulse: false });
        }));
      },
    },
  ],
};
