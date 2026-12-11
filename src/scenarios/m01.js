// 1-ma'ruza: Kompyuter tarmoqlari — rivojlanish tarixi
const C = { data: 0x4aa3ff, ok: 0x35e0a1, warn: 0xffb547, bad: 0xff5d5d, dns: 0xc38bff, http: 0xff6bd5 };
const ZONES = [-24, -12, 0, 12, 24, 36, 48];
const ERAS = [
  ['Ta’rif', 'Kompyuter tarmog‘i tushunchasi'],
  ['1961–1965', 'Paket kommutatsiyasi g‘oyasi: L. Kleinrock, P. Baran, D. Davies'],
  ['1969', 'ARPANET: UCLA, SRI, UCSB, Utah — 4 ta uzel'],
  ['1973–1983', 'Ethernet (R. Metcalfe), TCP/IP (V. Cerf, R. Kahn); 1.01.1983 — ARPANET TCP/IP ga o‘tdi'],
  ['1983–1986', 'DNS (P. Mockapetris), NSFNET magistrali'],
  ['1989–1995', 'World Wide Web (T. Berners-Lee, CERN), internet tijoratlashuvi'],
  ['1997 – hozir', 'Wi-Fi (802.11), mobil 1G→5G, bulutli hisoblash, IoT'],
];

function history(ctx, cur) {
  ctx.note('hist', 'Tarixiy bosqichlar', ERAS.map(([y, t], i) =>
    `<p style="opacity:${i <= cur ? 1 : 0.4}"><span class="chip" style="--c:${i === cur ? '#35e0a1' : '#4aa3ff'}">${y}</span> ${i === cur ? `<b>${t}</b>` : t}</p>`).join(''), '⏳');
}

async function moveMarker(ctx, i) {
  const m = ctx.s.marker;
  const x0 = m.position.x, x1 = ZONES[i];
  await ctx.tween(0.8, (k) => (m.position.x = x0 + (x1 - x0) * k));
  ctx.s.ticks.forEach((t, j) => t.material.color.set(j === i ? 0x35e0a1 : 0x4aa3ff).multiplyScalar(j === i ? 2.5 : 1.2));
}

const zview = (ctx, i, dur) => ctx.view([ZONES[i] + 1, 8, 13.5], [ZONES[i], 0.8, -0.5], dur);

export default {
  kind: 'lecture',
  num: 1,
  title: 'Kompyuter tarmoqlari: rivojlanish tarixi',
  subtitle: 'Paket kommutatsiyasidan ARPANET, TCP/IP, WWW va 5G gacha — 3D vaqt chizig‘ida',
  tags: ['ARPANET', 'TCP/IP', 'Ethernet', 'DNS', 'WWW', '5G'],
  intro: {
    goal: 'Kompyuter tarmoqlari qanday paydo bo‘lgani va 60 yil ichida qanday o‘sganini vaqt chizig‘i bo‘ylab “sayohat” qilib ko‘ramiz.',
    analogy: 'Tarmoqlar tarixi — yo‘llar tarixi kabi: avval ikki qishloq orasida so‘qmoq bo‘lgan, keyin shaharlar orasida yo‘llar, so‘ng butun dunyoni bog‘lagan avtomagistrallar paydo bo‘lgan.',
    learn: ['Nega kompyuterlarni bir-biriga ulash kerak bo‘ldi', 'Birinchi tarmoq (ARPANET) qanday ishlagan', 'Internet, veb-saytlar va Wi-Fi qachon paydo bo‘lgan', 'Bugungi 5G va bulut xizmatlari qayerdan kelgan'],
  },

  setup(ctx) {
    const { THREE } = ctx;
    // vaqt chizig'i
    const bar = new THREE.Mesh(new THREE.BoxGeometry(84, 0.06, 0.14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4aa3ff).multiplyScalar(1.6), toneMapped: false }));
    bar.position.set(12, 0.05, 6.2);
    ctx.add(bar);
    ctx.s.ticks = ZONES.map((x, i) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4aa3ff).multiplyScalar(1.2), toneMapped: false }));
      t.position.set(x, 0.08, 6.2);
      ctx.add(t);
      ctx.label(`<b>${ERAS[i][0]}</b>`, [x, 0.6, 6.9], 'lbl big');
      return t;
    });
    const marker = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x35e0a1).multiplyScalar(2.5), toneMapped: false }));
    marker.position.set(ZONES[0], 0.4, 6.2);
    ctx.add(marker);
    ctx.s.marker = marker;

    // 0: tarmoq tushunchasi
    ctx.dev('pc', 'PC-1', [-27, 2.5]);
    ctx.dev('pc', 'PC-2', [-21, 2.5]);
    ctx.dev('switch', 'SW', [-24, -2]);
    ctx.dev('printer', 'Printer', [-24, -5.2]);
    ctx.link('PC-1', 'SW'); ctx.link('PC-2', 'SW'); ctx.link('Printer', 'SW');
    // 1: paket kommutatsiyasi
    ctx.dev('pc', 'Manba', [-16.5, 3]);
    ctx.dev('router', 'U1', [-14, -1.5]);
    ctx.dev('router', 'U2', [-10, -4.5]);
    ctx.dev('router', 'U3', [-9.5, 1.5]);
    ctx.dev('server', 'Qabul', [-6.5, -1.5]);
    ctx.link('Manba', 'U1'); ctx.link('U1', 'U2'); ctx.link('U1', 'U3'); ctx.link('U2', 'Qabul'); ctx.link('U3', 'Qabul');
    // 2: ARPANET
    ctx.dev('router', 'UCLA', [-3.5, 2.5], { role: 'IMP · 1969' });
    ctx.dev('router', 'SRI', [-2.5, -3.5], { role: 'IMP' });
    ctx.dev('router', 'UCSB', [3.5, 2.5], { role: 'IMP' });
    ctx.dev('router', 'Utah', [4, -3.5], { role: 'IMP' });
    for (const [a, b] of [['UCLA', 'SRI'], ['UCLA', 'UCSB'], ['SRI', 'UCSB'], ['SRI', 'Utah']]) ctx.link(a, b, { type: 'serial', label: '50 kbit/s' });
    // 3: Ethernet
    ctx.dev('switch', 'Hub', [12, -2], { role: 'koaksial shina' });
    ctx.dev('pc', 'Alto-1', [8.5, 3]);
    ctx.dev('pc', 'Alto-2', [15.5, 3]);
    ctx.link('Alto-1', 'Hub', { type: 'coax' }); ctx.link('Alto-2', 'Hub', { type: 'coax' });
    // 4: DNS / NSFNET
    ctx.dev('pc', 'Host', [20.5, 3]);
    ctx.dev('router', 'Gateway', [23.5, -1.5]);
    ctx.dev('server', 'DNS', [28, 2], { role: 'DNS · 1983' });
    ctx.dev('cloud', 'NSFNET', [25, -6]);
    ctx.link('Host', 'Gateway'); ctx.link('Gateway', 'DNS'); ctx.link('Gateway', 'NSFNET', { type: 'fiber', label: 'T1 1.5 Mbit/s' });
    // 5: WWW
    ctx.dev('pc', 'Brauzer', [32.5, 3]);
    ctx.dev('cloud', 'Internet', [36, -4.5]);
    ctx.dev('server', 'info.cern.ch', [40, 1.5], { role: 'Birinchi veb-sayt' });
    ctx.link('Brauzer', 'Internet'); ctx.link('Internet', 'info.cern.ch', { type: 'fiber' });
    // 6: simsiz va bulut
    ctx.dev('ap', 'Wi-Fi AP', [45, 0]);
    ctx.dev('laptop', 'Noutbuk', [44, 4]);
    ctx.dev('tower', '5G BTS', [51, -1.5]);
    ctx.dev('phone', 'Smartfon', [52.5, 3.5]);
    ctx.dev('cloud', 'Bulut', [48, -6]);
    ctx.link('Noutbuk', 'Wi-Fi AP', { type: 'wireless' }); ctx.link('Smartfon', '5G BTS', { type: 'wireless' });
    ctx.link('Wi-Fi AP', 'Bulut'); ctx.link('5G BTS', 'Bulut', { type: 'fiber' });

    zview(ctx, 0, 0);
  },

  steps: [
    {
      title: 'Kompyuter tarmog‘i nima?',
      simple: 'Hozir ekranda bir ofisdagi kompyuterlar bitta umumiy printerga hujjat yuborayotganini ko‘ryapsiz. Tarmoq — bu kompyuterlarning “bir-biri bilan gaplasha olishi”: har bir kompyuterga alohida printer sotib olish shart emas, hammasi bittasidan foydalanadi.',
      text: `<p><b>Kompyuter tarmog‘i</b> — resurslarni birgalikda ishlatish va axborot almashish maqsadida kabel yoki radio kanal orqali o‘zaro bog‘langan kompyuterlar va qurilmalar majmuasi.</p>
      <p>Masalan, ikki kompyuter bitta printerdan foydalanadi. Pastdagi <b>vaqt chizig‘i</b> bo‘ylab tarmoqlarning yarim asrlik tarixini ko‘rib chiqamiz.</p>`,
      async run(ctx) {
        history(ctx, 0);
        await moveMarker(ctx, 0);
        await zview(ctx, 0);
        ctx.caption('PC-1 hujjatni umumiy printerga yuboradi');
        await ctx.route(['PC-1', 'SW', 'Printer'], { color: C.data, label: 'Hujjat' });
        await ctx.route(['PC-2', 'SW', 'PC-1'], { color: C.ok, label: 'Fayl' });
        ctx.caption('Resurslar bo‘linadi: printer, fayllar, internet', 'ok');
      },
    },
    {
      title: '1960-yillar: paket kommutatsiyasi g‘oyasi',
      simple: 'Eski telefon aloqasida suhbat davomida butun yo‘l faqat sizga band bo‘lgan (yo‘lni “ijaraga olish”). Yangi g‘oya: xabarni kichik bo‘laklarga (paketlarga) bo‘lib, har birini bo‘sh yo‘ldan jo‘natish — xuddi katta yukni bir nechta mashinaga bo‘lib, turli ko‘chalardan yuborib, manzilda qayta yig‘ish kabi. Ekranda aynan shu bo‘laklar harakatlanyapti.',
      text: `<p>Telefon tarmog‘i <b>kanallar kommutatsiyasi</b>dan foydalanadi: aloqa davomida butun yo‘l band qilinadi. <b>Kleinrock</b> (1961), <b>Baran</b> (1964) va <b>Davies</b> (1965) yangi g‘oyani taklif etdi: xabarni kichik <b>paketlarga</b> bo‘lib, har birini mustaqil yuborish.</p>
      <p>Paketlar turli yo‘llardan borib, manzilda qayta yig‘iladi — bitta uzel ishdan chiqsa ham aloqa saqlanadi.</p>`,
      async run(ctx) {
        history(ctx, 1);
        await moveMarker(ctx, 1);
        await zview(ctx, 1);
        ctx.caption('Eski usul: butun yo‘l oldindan faqat bitta suhbat uchun band qilinadi');
        ctx.linkOf('U1', 'U2').state('up', 'band');
        ctx.linkOf('U2', 'Qabul').state('up', 'band');
        await ctx.route(['Manba', 'U1', 'U2', 'Qabul'], { color: C.warn, label: 'Butun xabar', scale: 1.5 });
        ctx.linkOf('U1', 'U2').state('up');
        ctx.linkOf('U2', 'Qabul').state('up');
        ctx.caption('Yangi usul: xabar 4 bo‘lakka (paketga) bo‘linib, turli yo‘llardan ketadi');
        await Promise.all([1, 2, 3, 4].map(async (n) => {
          await ctx.wait((n - 1) * 0.35);
          const via = n % 2 ? 'U2' : 'U3';
          await ctx.route(['Manba', 'U1', via, 'Qabul'], { color: C.data, label: `#${n}` });
        }));
        ctx.d['Qabul'].badge('1·2·3·4 yig‘ildi', '#35e0a1');
        ctx.caption('Paketlar manzilda tartib bilan qayta yig‘ildi', 'ok');
      },
    },
    {
      title: '1969: ARPANET — birinchi paketli tarmoq',
      simple: 'Hozir ekranda AQShdagi 4 ta universitet kompyuterlari birinchi marta ulanganini ko‘ryapsiz. Ular “LOGIN” so‘zini yubormoqchi bo‘lishgan, lekin tizim “LO” harflaridan keyin osilib qolgan — internetning birinchi xabari shunchaki “LO” bo‘lgan!',
      text: `<p>AQSh Mudofaa vazirligining <b>ARPA</b> agentligi loyihasi. 1969-yil oxirida 4 ta uzel ulandi: <b>UCLA, SRI, UCSB</b> va <b>Utah</b>. Har bir uzelda <b>IMP</b> (Interface Message Processor) — zamonaviy routerning ajdodi.</p>
      <p>29-oktabr 1969: UCLA dan SRI ga “LOGIN” yuborildi, lekin tizim <b>“LO”</b> dan keyin osilib qoldi — bu internetning birinchi xabari bo‘ldi.</p>`,
      async run(ctx) {
        history(ctx, 2);
        await moveMarker(ctx, 2);
        await zview(ctx, 2);
        const t = ctx.term('arpa', 'UCLA terminali — 1969');
        await t.cmd('UCLA>', 'LOGIN', null, 'SRI ga yuborilmoqda');
        for (const ch of ['L', 'O']) {
          await ctx.send('UCLA', 'SRI', { color: C.data, label: ch });
          t.out(`SRI: "${ch}" qabul qilindi`, 'ok');
        }
        await ctx.send('UCLA', 'SRI', { color: C.bad, label: 'G', drop: true });
        t.out('!! SRI tizimi osilib qoldi', 'err');
        ctx.caption('Birinchi xabar: “LO” — bir soatdan keyin to‘liq LOGIN muvaffaqiyatli o‘tdi', 'warn');
        await ctx.wait(0.8);
        await ctx.route(['UCLA', 'SRI', 'Utah'], { color: C.ok, label: 'LOGIN ✓' });
        await ctx.route(['UCSB', 'SRI', 'UCLA'], { color: C.ok, label: 'xabar' });
      },
    },
    {
      title: '1970-yillar: Ethernet va TCP/IP',
      simple: 'Bitta kabelga ulangan kompyuterlar bir xonadagi odamlarga o‘xshaydi: ikki kishi bir vaqtda gapirsa, hech kim hech narsani tushunmaydi (to‘qnashuv). Ekranda ikki kompyuter bir vaqtda “gapirib” yuborganini, keyin biroz kutib, navbat bilan qayta uzatganini ko‘ryapsiz.',
      text: `<p><b>1973</b> — Robert Metcalfe (Xerox PARC) <b>Ethernet</b>ni yaratdi: barcha kompyuterlar umumiy koaksial kabelga ulangan, kirish usuli — <b>CSMA/CD</b>. Ikki stansiya bir vaqtda uzatsa — <b>to‘qnashuv</b> bo‘ladi va tasodifiy kutishdan so‘ng qayta yuboriladi.</p>
      <p><b>1974</b> — Vint Cerf va Robert Kahn <b>TCP/IP</b> protokolini taklif qildi; <b>1983-yil 1-yanvar</b>dan ARPANET to‘liq TCP/IP ga o‘tdi — bu internetning “tug‘ilgan kuni”.</p>`,
      async run(ctx) {
        history(ctx, 3);
        await moveMarker(ctx, 3);
        await zview(ctx, 3);
        ctx.caption('Ikki stansiya bir vaqtda uzatmoqda…');
        await Promise.all([
          ctx.send('Alto-1', 'Hub', { color: C.data, label: 'Kadr A', drop: true }),
          ctx.send('Alto-2', 'Hub', { color: C.warn, label: 'Kadr B', drop: true }),
        ]);
        ctx.d['Hub'].pulse(C.bad, 3);
        ctx.caption('💥 To‘qnashuv (collision)! Ikkalasi tasodifiy vaqt kutadi (backoff)', 'bad');
        await ctx.wait(1.2);
        ctx.caption('Alto-1 birinchi bo‘lib qayta uzatadi');
        await ctx.route(['Alto-1', 'Hub', 'Alto-2'], { color: C.data, label: 'Kadr A' });
        await ctx.route(['Alto-2', 'Hub', 'Alto-1'], { color: C.warn, label: 'Kadr B' });
        ctx.caption('Qoida (<b>CSMA/CD</b>): avval tingla, jim bo‘lsa gapir, to‘qnashsa — kutib qayta urin', 'ok');
      },
    },
    {
      title: '1980-yillar: DNS va NSFNET',
      simple: 'Odamlar raqamlarni eslab qololmaydi, shuning uchun “telefon kitobi” — DNS ixtiro qilindi: siz saytning nomini yozasiz, DNS uning raqamli manzilini (IP) topib beradi. Ekranda kompyuter aynan shunday “bu nomning raqami qanday?” deb so‘rayapti.',
      text: `<p>Uzellar soni ortgach, manzillarni eslab qolish qiyinlashdi. <b>1983</b> — Paul Mockapetris <b>DNS</b> (Domain Name System) ni yaratdi: nomlar (masalan, <code>ucla.edu</code>) IP manzillarga aylantiriladi.</p>
      <p><b>1986</b> — <b>NSFNET</b> ilmiy magistral tarmog‘i (56 kbit/s → T1 1,5 Mbit/s) universitetlarni birlashtirdi va ARPANET o‘rnini egalladi. OSI va TCP/IP etalon modellari shakllandi.</p>`,
      async run(ctx) {
        history(ctx, 4);
        await moveMarker(ctx, 4);
        await zview(ctx, 4);
        ctx.caption('Host: “ucla.edu ning IP manzili qanday?”');
        await ctx.route(['Host', 'Gateway', 'DNS'], { color: C.dns, label: 'DNS ?', sub: 'ucla.edu' });
        await ctx.route(['DNS', 'Gateway', 'Host'], { color: C.ok, label: 'DNS ✓', sub: '128.97.27.37' });
        ctx.caption('Endi so‘rov NSFNET magistrali orqali boradi');
        await ctx.route(['Host', 'Gateway', 'NSFNET'], { color: C.data, label: '→ 128.97.27.37' });
        ctx.caption('Nom → IP: DNS bugun ham internetning “telefon kitobi”', 'ok');
      },
    },
    {
      title: '1990-yillar: World Wide Web',
      simple: 'Hozir ekranda brauzer (sayt ochuvchi dastur) serverdan sahifa so‘rayapti va server unga sahifani yuboryapti — bu dunyodagi birinchi veb-sayt. Do‘kondan katalog so‘rasangiz, sotuvchi uni sizga berganiga o‘xshaydi.',
      text: `<p><b>1989–1991</b> — CERN olimi <b>Tim Berners-Lee</b> <b>HTML</b>, <b>HTTP</b> va <b>URL</b> ni ixtiro qildi. Birinchi veb-sayt: <code>info.cern.ch</code>. 1993 — Mosaic grafik brauzeri, 1995 — NSFNET yopildi, internet <b>tijoratlashdi</b>.</p>
      <p>Mijoz (brauzer) serverga <b>HTTP GET</b> so‘rovini yuboradi, server HTML sahifani qaytaradi.</p>`,
      async run(ctx) {
        history(ctx, 5);
        await moveMarker(ctx, 5);
        await zview(ctx, 5);
        const b = ctx.d['Brauzer'];
        b.screen.term(['> http://info.cern.ch/', 'Ulanmoqda...'], 'WorldWideWeb');
        await ctx.route(['Brauzer', 'Internet', 'info.cern.ch'], { color: C.http, label: 'HTTP GET /' });
        await ctx.route(['info.cern.ch', 'Internet', 'Brauzer'], { color: C.ok, label: '200 OK', sub: 'HTML sahifa' });
        b.screen.term(['> http://info.cern.ch/', 'World Wide Web', 'The WorldWideWeb (W3) is a', 'wide-area hypermedia', 'information retrieval', 'initiative...'], 'WorldWideWeb');
        ctx.caption('Birinchi veb-sahifa ochildi — internet ommalashdi', 'ok');
      },
    },
    {
      title: 'Simsiz va zamonaviy tarmoqlar',
      simple: 'Endi kabel shart emas: noutbuk Wi-Fi orqali, telefon esa 5G minorasi orqali ulanib, “bulut”dan (uzoqdagi kuchli serverlardan) video va ilovalarni olyapti. Ekranda ikkalasi bir vaqtda ishlayotganini ko‘ryapsiz.',
      text: `<p><b>1997</b> — IEEE <b>802.11</b> (Wi-Fi) standarti; mobil aloqa avlodlari: <b>1G</b> (analog ovoz) → <b>2G</b> (GSM, SMS) → <b>3G</b> (mobil internet) → <b>4G LTE</b> → <b>5G</b> (Gbit/s, past kechikish).</p>
      <p><b>Bulutli hisoblash</b> va <b>IoT</b> — milliardlab qurilmalar tarmoqqa ulangan; bu IPv6 ga o‘tishni talab qilmoqda.</p>`,
      async run(ctx) {
        history(ctx, 6);
        await moveMarker(ctx, 6);
        await zview(ctx, 6);
        await Promise.all([
          ctx.route(['Noutbuk', 'Wi-Fi AP', 'Bulut'], { color: C.data, label: 'Wi-Fi 6' }),
          ctx.route(['Smartfon', '5G BTS', 'Bulut'], { color: C.http, label: '5G' }),
        ]);
        await Promise.all([
          ctx.route(['Bulut', 'Wi-Fi AP', 'Noutbuk'], { color: C.ok, label: 'video' }),
          ctx.route(['Bulut', '5G BTS', 'Smartfon'], { color: C.ok, label: 'ilova' }),
        ]);
        ctx.caption('Har qanday joydan, har qanday qurilmadan — bulut xizmatlariga', 'ok');
      },
    },
    {
      title: 'Xulosa: yarim asrlik yo‘l',
      simple: 'Ekranda uch davr bir vaqtda “gaplashyapti”: 1969-yilgi ARPANET, 1990-yillardagi veb va bugungi 5G. Bir necha kompyuterli tajribadan butun sayyorani bog‘lagan tarmoqqacha atigi 50 yil ketgan.',
      text: `<ul><li><b>1960-y</b> — paket kommutatsiyasi nazariyasi.</li><li><b>1969</b> — ARPANET.</li><li><b>1970-y</b> — Ethernet, TCP/IP.</li><li><b>1980-y</b> — DNS, NSFNET, etalon modellar.</li><li><b>1990-y</b> — WWW, internet tijoratlashuvi.</li><li><b>2000+</b> — Wi-Fi, 4G/5G, bulut, IoT.</li></ul><p>Sichqoncha bilan sahnani aylantirib, har bir davr qurilmalarini ko‘ring.</p>`,
      async run(ctx) {
        history(ctx, 6);
        await ctx.view([12, 30, 42], [12, 0, -1], 2);
        await Promise.all([
          ctx.route(['UCLA', 'SRI', 'Utah'], { color: C.data, label: '1969' }),
          ctx.route(['Brauzer', 'Internet', 'info.cern.ch'], { color: C.http, label: 'WWW' }),
          ctx.route(['Smartfon', '5G BTS', 'Bulut'], { color: C.ok, label: '5G' }),
        ]);
      },
    },
  ],
};
