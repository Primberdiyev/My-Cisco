// 5-ma'ruza: Tarmoqlar tasnifi. Kanal sathi. X.25, Frame Relay, ATM
const C = { frame: 0x4aa3ff, ok: 0x35e0a1, flood: 0xffb547, x25: 0xc38bff, fr: 0xff6bd5, atm: 0x5fd0ff, bad: 0xff5d5d };
const MAC = { 'PC-A': 'AA:01', 'PC-B': 'BB:02', 'PC-C': 'CC:03' };

function ring(ctx, x, z, r, color, text) {
  const { THREE } = ctx;
  const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.06, r, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8), transparent: true, opacity: 0.8, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.03, z);
  ctx.add(m);
  ctx.label(`<b style="color:${'#' + new THREE.Color(color).getHexString()}">${text}</b>`, [x, 0.5, z + r], 'lbl');
  return m;
}

export default {
  kind: 'lecture',
  num: 5,
  title: 'Tarmoqlar tasnifi. Kanal sathi. X.25, Frame Relay, ATM',
  subtitle: 'PAN/LAN/MAN/WAN, kommutatsiya usullari, MAC o‘rganish, virtual kanalli WAN texnologiyalari',
  tags: ['LAN', 'WAN', 'MAC jadval', 'X.25', 'Frame Relay', 'ATM'],
  intro: {
    goal: 'Tarmoqlar o‘lchamiga qarab qanday turlarga bo‘linishini, switch kompyuterlarni qanday “tanib olishini” va eski shaharlararo tarmoqlar (X.25, Frame Relay, ATM) qanday ishlaganini ko‘ramiz.',
    analogy: 'Switch — ofisdagi yangi kotibaga o‘xshaydi: birinchi kuni xatni kimga berishni bilmay, hammaga ko‘rsatib chiqadi, lekin kim qaysi xonada o‘tirishini tezda yodlab oladi va keyin xatni to‘g‘ri egasiga olib boradi.',
    learn: ['LAN (ofis tarmog‘i) va WAN (shaharlararo tarmoq) farqi', 'Switch kompyuterlarni qanday “yodlab oladi”', 'Kadr (ma’lumot bo‘lagi) ichida nimalar bor', 'Eski WAN texnologiyalari qanday rivojlangan'],
  },

  setup(ctx) {
    // LAN
    ctx.dev('pc', 'PC-A', [-14, 4.5], { mac: '00:00:00:00:AA:01', ip: '10.1.1.1' });
    ctx.dev('pc', 'PC-B', [-9, 6.5], { mac: '00:00:00:00:BB:02', ip: '10.1.1.2' });
    ctx.dev('pc', 'PC-C', [-4, 4.5], { mac: '00:00:00:00:CC:03', ip: '10.1.1.3' });
    ctx.dev('switch', 'SW1', [-9, 0]);
    ctx.link('PC-A', 'SW1'); ctx.link('PC-B', 'SW1'); ctx.link('PC-C', 'SW1');
    // WAN
    ctx.dev('router', 'R-HQ', [-1.5, -4], { role: 'Bosh ofis' });
    ctx.link('SW1', 'R-HQ');
    ctx.dev('cloud', 'WAN', [6.5, -5]);
    ctx.dev('router', 'R-B1', [12, 0.5], { role: 'Filial 1' });
    ctx.dev('router', 'R-B2', [13.5, -8], { role: 'Filial 2' });
    ctx.link('R-HQ', 'WAN', { type: 'serial' });
    ctx.link('WAN', 'R-B1', { type: 'serial' });
    ctx.link('WAN', 'R-B2', { type: 'serial' });
    ctx.view([0, 13, 20], [0, 0.5, -1]);
  },

  steps: [
    {
      title: 'Tarmoqlar tasnifi: qamrov hududi bo‘yicha',
      simple: 'Poldagi kichik yashil halqa — bitta ofis tarmog‘i (LAN), katta ko‘k halqa — shaharlarni bog‘lovchi tarmoq (WAN). Ekranda ma’lumot ofisdagi kompyuterdan chiqib, boshqa shahardagi filialga ketyapti.',
      text: `<ul><li><b>PAN</b> — shaxsiy, 1–10 m (Bluetooth).</li><li><b>LAN</b> — lokal, bino ≤ 1–2 km (Ethernet, Wi-Fi).</li><li><b>CAN/MAN</b> — kampus, shahar 10–100 km (Metro Ethernet).</li><li><b>WAN</b> — hudud, mamlakat (X.25, Frame Relay, ATM, MPLS).</li><li><b>GAN</b> — global (Internet, sun’iy yo‘ldosh).</li></ul><p>Shuningdek topologiya (shina, yulduz, halqa, to‘rli, daraxt) va arxitektura (peer-to-peer, mijoz–server) bo‘yicha tasniflanadi.</p>`,
      async run(ctx) {
        ring(ctx, -9, 3, 7.2, 0x35e0a1, 'LAN — bitta ofis');
        ring(ctx, 1, -2, 17, 0x4aa3ff, 'WAN — shaharlar orasida');
        ctx.table('cls', 'Qamrov bo‘yicha', ['Tur', 'Masofa', 'Misol']).rows([
          ['PAN', '1–10 m', 'Bluetooth'], ['LAN', '≤ 2 km', 'Ofis Ethernet'], ['CAN', 'bir necha km', 'Universitet'], ['MAN', '10–100 km', 'Shahar provayderi'], ['WAN', '100–1000+ km', 'Frame Relay, MPLS'], ['GAN', 'dunyo', 'Internet'],
        ]);
        await ctx.view([0, 15, 21], [0, 0.5, -1]);
        await ctx.route(['PC-A', 'SW1', 'R-HQ', 'WAN', 'R-B1'], { color: C.frame, label: 'LAN → WAN', hopDelay: 0.05 });
      },
    },
    {
      title: 'Kommutatsiya usullari',
      simple: 'Ikki usul: telefon qo‘ng‘irog‘idagidek butun yo‘lni oldindan band qilish yoki ma’lumotni bo‘laklarga bo‘lib, umumiy yo‘ldan navbat bilan jo‘natish. Ekranda ikkinchi usulda bitta yo‘l bir nechta oqimga bo‘linib ishlatilayotganini ko‘ryapsiz — bu ancha tejamkor.',
      text: `<p><b>Kanallar kommutatsiyasi</b> (telefon): avval butun yo‘l ajratiladi, kechikish kafolatli, lekin kanal bo‘sh turganda ham band.</p>
      <p><b>Xabarlar kommutatsiyasi</b>: butun xabar har uzelda saqlanib uzatiladi (store-and-forward). <b>Paketlar kommutatsiyasi</b>: xabar paketlarga bo‘linadi; <b>datagramma</b> (IP) yoki <b>virtual kanal</b> (X.25, FR, ATM: avval PVC/SVC, keyin qisqa identifikator).</p>`,
      async run(ctx) {
        await ctx.view([5, 10, 13], [6, 0.5, -3.5]);
        ctx.caption('Kanallar kommutatsiyasi: yo‘l band qilindi');
        ctx.linkOf('R-HQ', 'WAN').state('up', 'band');
        ctx.linkOf('WAN', 'R-B1').state('up', 'band');
        await ctx.route(['R-HQ', 'WAN', 'R-B1'], { color: C.flood, label: 'ovoz oqimi', scale: 1.4 });
        ctx.linkOf('R-HQ', 'WAN').state('up');
        ctx.linkOf('WAN', 'R-B1').state('up');
        ctx.caption('Paket usuli: bitta yo‘ldan bir nechta oqim navbat bilan foydalanadi');
        await Promise.all([0, 1, 2, 3].map(async (i) => {
          await ctx.wait(i * 0.3);
          await ctx.route(['R-HQ', 'WAN', i % 2 ? 'R-B2' : 'R-B1'], { color: i % 2 ? C.fr : C.frame, label: `P${i + 1}` });
        }));
        ctx.caption('Paket kommutatsiyasi — yuqori samaradorlik', 'ok');
      },
    },
    {
      title: 'Kanal sathi va Ethernet kadri',
      simple: 'Kadr — bu “konvert”: ustida kimdan va kimga (MAC manzillar), ichida esa ma’lumot, oxirida esa “nazorat summasi” bor. Switch konvert yo‘lda shikastlanmaganini shu summa orqali tekshiradi — ekranda “kadr butun ✓” deb chiqdi.',
      text: `<p><b>Kanal sathi</b> (OSI 2) qo‘shni uzellar orasida <b>kadrlarni</b> uzatadi: fizik manzillash (<b>MAC</b>, 48 bit), kadrlash, xatolarni aniqlash (<b>FCS/CRC</b>), muhitga kirishni boshqarish.</p>
      <p>IEEE 802 da ikki osti sath: <b>LLC</b> (802.2) va <b>MAC</b> (802.3 Ethernet, 802.11 Wi-Fi).</p>`,
      async run(ctx) {
        const parts = [['Preambula+SFD', 8, '#3a4a60'], ['DA (MAC)', 6, '#4aa3ff'], ['SA (MAC)', 6, '#35e0a1'], ['Type', 2, '#ffb547'], ['Ma’lumot 46–1500', 30, '#c38bff'], ['FCS', 4, '#ff5d5d']];
        ctx.note('eth', 'Ethernet II kadri (baytlar)', `<div style="display:flex;height:44px;border-radius:6px;overflow:hidden;font:700 9.5px monospace;color:#04101d">${parts.map(([n, w, c]) => `<div style="flex:${w};background:${c};display:grid;place-items:center;text-align:center;padding:0 2px">${n}<br>${w === 30 ? '' : w}</div>`).join('')}</div><p style="margin-top:8px">Kadr hajmi: <b>64–1518 bayt</b>. FCS — CRC-32 nazorat yig‘indisi.</p>`, '▭');
        await ctx.focus('SW1', 11, 7);
        await ctx.send('PC-A', 'SW1', { color: C.frame, label: 'Kadr', sub: 'DA CC:03 · SA AA:01', shape: 'frame' });
        ctx.caption('Switch FCS ni tekshiradi: kadr butun ✓', 'ok');
        await ctx.wait(0.8);
      },
    },
    {
      title: 'Kommutator MAC manzillarni o‘rganadi',
      simple: 'Ekranda switch birinchi xatni kimga berishni bilmagani uchun hammaga yuboryapti, lekin har gal kim qaysi portda “o‘tirishini” jadvalga yozib boryapti (o‘ngdagi jadval). Keyingi xatlar endi faqat to‘g‘ri egasiga ketyapti.',
      text: `<p>Kommutator kelgan kadrning <b>manba MAC</b>ini qaysi portdan kelganini <b>MAC jadvaliga</b> yozadi. Qabul qiluvchi MAC jadvalda bo‘lmasa — kadr barcha portlarga <b>tarqatiladi</b> (unknown unicast flooding).</p>
      <p>Javob kelganda ikkinchi MAC ham o‘rganiladi va keyingi kadrlar <b>faqat kerakli portga</b> yuboriladi (filtrlash).</p>`,
      async run(ctx) {
        const t = ctx.table('mac', 'SW1 — MAC jadvali (show mac address-table)', ['VLAN', 'MAC manzil', 'Port']);
        await ctx.focus('SW1', 11, 7);
        ctx.caption('PC-A → PC-C: switch PC-A qayerdaligini yodladi, PC-C ni hali bilmaydi → hammaga yuboradi');
        await ctx.send('PC-A', 'SW1', { color: C.frame, label: 'AA:01 → CC:03', shape: 'frame' });
        t.add(['1', '0000.0000.aa01', 'Fa0/1']);
        await ctx.flood('SW1', { color: C.flood, label: 'flood', shape: 'frame' }, ['PC-A']);
        ctx.d['PC-B'].badge('tashladi', '#6b7c92');
        ctx.d['R-HQ'].badge('tashladi', '#6b7c92');
        ctx.caption('PC-C javob berdi — switch endi PC-C qaysi portda ekanini ham biladi');
        await ctx.send('PC-C', 'SW1', { color: C.ok, label: 'CC:03 → AA:01', shape: 'frame' });
        t.add(['1', '0000.0000.cc03', 'Fa0/3']);
        ctx.d['PC-B'].clearBadges(); ctx.d['R-HQ'].clearBadges();
        ctx.caption('PC-A jadvalda bor → xat faqat unga boradi, boshqalarni bezovta qilmaydi', 'ok');
        await ctx.send('SW1', 'PC-A', { color: C.ok, label: 'CC:03 → AA:01', shape: 'frame' });
        t.flash(0);
        await ctx.route(['PC-A', 'SW1', 'PC-C'], { color: C.frame, label: 'faqat Fa0/3', shape: 'frame' });
        t.flash(1);
      },
    },
    {
      title: 'X.25: ishonchli, lekin sekin',
      simple: 'X.25 eski, sifatsiz telefon liniyalari uchun yaratilgan: har bir bekatda xat tekshiriladi va “oldim” deb tasdiqlanadi. Ekranda bir paket buzilib qoldi va qayta yuborildi — ishonchli, ammo har bekatda to‘xtash vaqt oladi.',
      text: `<p><b>X.25</b> (ITU-T, 1976) — birinchi ommaviy paketli WAN. Sifatsiz analog liniyalar uchun yaratilgan, shuning uchun <b>har bir uzelda</b> xatolar tekshiriladi va tasdiqlanadi (<b>LAPB</b>), yo‘qolgan paket qayta yuboriladi.</p>
      <p>Tezlik: <b>9,6–64 kbit/s</b> (keyinroq 2 Mbit/s). Virtual kanal raqami — <b>LCN</b>. Bankomatlar va to‘lov terminallarida uzoq ishlatilgan.</p>`,
      async run(ctx) {
        await ctx.view([5, 10, 13], [6, 0.5, -3.5]);
        ctx.linkOf('R-HQ', 'WAN').setLabel('X.25 · LCN 5');
        ctx.caption('Har bir sakrashda: paket → tekshiruv → tasdiq (ACK)');
        await ctx.send('R-HQ', 'WAN', { color: C.x25, label: 'X.25 paket', sub: 'LCN 5' });
        await ctx.send('WAN', 'R-HQ', { color: C.ok, label: 'RR (ACK)', scale: 0.7 });
        await ctx.send('WAN', 'R-B1', { color: C.bad, label: 'X.25 paket', drop: true });
        ctx.caption('Xato! FCS mos emas — paket tashlandi, uzel qayta yuboradi', 'bad');
        await ctx.send('WAN', 'R-B1', { color: C.x25, label: 'qayta (REJ)' });
        await ctx.send('R-B1', 'WAN', { color: C.ok, label: 'RR (ACK)', scale: 0.7 });
        ctx.caption('Ishonchli, lekin har uzelda kechikish katta', 'warn');
      },
    },
    {
      title: 'Frame Relay: DLCI va doimiy virtual kanallar',
      simple: 'Frame Relay — shaharlar orasida oldindan kelishilgan “virtual yo‘laklar”: har bir yo‘lakning o‘z raqami bor (DLCI). Yo‘l tirband bo‘lsa, “keraksiz” deb belgilangan kadrlar tashlanadi va jo‘natuvchiga “sekinlashtir” degan signal yuboriladi.',
      text: `<p><b>Frame Relay</b> (1990-y) — X.25 ning yengillashtirilgan vorisi: raqamli liniyalar sifatli bo‘lgani uchun uzellarda xato tuzatish <b>olib tashlandi</b> (LAPF) — tezlik 56 kbit/s – 45 Mbit/s.</p>
      <p>Har bir <b>PVC</b> (doimiy virtual kanal) <b>DLCI</b> (10 bit, 0–1023) bilan belgilanadi. <b>CIR</b> — kafolatlangan tezlik; tiqilinchda FECN/BECN bitlari o‘rnatiladi, <b>DE</b> belgili kadrlar birinchi tashlanadi.</p>`,
      async run(ctx) {
        const t = ctx.table('dlci', 'R-HQ — show frame-relay map', ['Interfeys', 'Qo‘shni', 'DLCI', 'Holat']);
        await ctx.view([5, 10, 13], [6, 0.5, -3.5]);
        ctx.linkOf('R-HQ', 'WAN').setLabel('FR · DLCI 102, 103');
        ctx.linkOf('WAN', 'R-B1').setLabel('DLCI 201');
        ctx.linkOf('WAN', 'R-B2').setLabel('DLCI 301');
        t.add(['S0/0/0', '10.0.0.2 (Filial 1)', '102', 'ACTIVE']);
        t.add(['S0/0/0', '10.0.0.3 (Filial 2)', '103', 'ACTIVE']);
        await Promise.all([
          ctx.route(['R-HQ', 'WAN', 'R-B1'], { color: C.fr, label: 'DLCI 102', shape: 'frame' }),
          (async () => { await ctx.wait(0.4); await ctx.route(['R-HQ', 'WAN', 'R-B2'], { color: C.frame, label: 'DLCI 103', shape: 'frame' }); })(),
        ]);
        ctx.caption('Tirbandlik! Ortiqcha kadr tashlandi, jo‘natuvchiga “sekinlashtir” (BECN) xabari ketdi', 'warn');
        await ctx.send('R-HQ', 'WAN', { color: C.bad, label: 'DE=1', shape: 'frame', drop: true });
        await ctx.send('WAN', 'R-HQ', { color: C.flood, label: 'BECN', scale: 0.7 });
      },
    },
    {
      title: 'ATM: 53 baytli kataklar',
      simple: 'ATM ma’lumotni bir xil kichik “qutichalar”ga (53 bayt) bo‘ladi. Ekranda ovoz, video va oddiy ma’lumot qutichalari bitta yo‘lda aralashib, lekin tartib bilan ketyapti — bir xil o‘lchamli qutilar konveyerda tez yuradi.',
      text: `<p><b>ATM</b> (Asynchronous Transfer Mode) — ma’lumot, ovoz va videoni bitta tarmoqda uzatish uchun. Barcha ma’lumot <b>53 baytli</b> qat’iy o‘lchamli <b>kataklarga</b> (cell) bo‘linadi: <b>5 bayt</b> sarlavha (VPI/VCI) + <b>48 bayt</b> yuk.</p>
      <p>Qat’iy o‘lcham apparat kommutatsiyani juda tez qiladi va <b>QoS</b> (CBR, VBR, ABR, UBR) beradi. Tezlik: 155 Mbit/s – 2,5 Gbit/s; SONET/SDH ustida ishlaydi.</p>`,
      async run(ctx) {
        ctx.note('cell', 'ATM katagi (53 bayt)', `<div style="display:flex;height:36px;border-radius:6px;overflow:hidden;font:700 10px monospace;color:#04101d"><div style="flex:5;background:#ffb547;display:grid;place-items:center">5 B<br>VPI/VCI</div><div style="flex:48;background:#5fd0ff;display:grid;place-items:center">48 bayt yuk (payload)</div></div>`, '▪');
        ctx.linkOf('R-HQ', 'WAN').setLabel('ATM · VPI 1 / VCI 100');
        ctx.linkOf('WAN', 'R-B1').setLabel('OC-3 155 Mbit/s');
        await ctx.view([5, 10, 13], [6, 0.5, -3.5]);
        const types = [[C.atm, 'ma’lumot'], [C.ok, 'ovoz'], [C.fr, 'video']];
        await Promise.all([...Array(9)].map(async (_, i) => {
          await ctx.wait(i * 0.18);
          const [c, n] = types[i % 3];
          await ctx.route(['R-HQ', 'WAN', 'R-B1'], { color: c, label: 'cell', sub: n, shape: 'bit', scale: 0.8, hopDelay: 0.02, dur: 0.9 });
        }));
        ctx.caption('Ovoz, video va ma’lumot kataklari bitta kanalda aralashib, kafolatlangan sifat bilan', 'ok');
      },
    },
    {
      title: 'Taqqoslash va xulosa',
      simple: 'Yo‘llar sifati yaxshilangani sari texnologiyalar soddalashib, tezlashdi: X.25 → Frame Relay → ATM. Ekranda ofis ma’lumoti va Frame Relay kadri bir vaqtda WAN orqali ketyapti. Bugun ularning o‘rnini zamonaviy MPLS va Metro Ethernet egallagan.',
      text: `<p>X.25 → Frame Relay → ATM evolyutsiyasi: liniyalar sifati oshgan sari protokol <b>soddalashdi</b> va <b>tezlashdi</b>. Bugun bu texnologiyalar o‘rnini asosan <b>MPLS</b> va <b>Metro Ethernet</b> egallagan, lekin virtual kanal, DLCI, QoS g‘oyalari saqlanib qolgan.</p>`,
      async run(ctx) {
        ctx.table('cmp', 'WAN texnologiyalari', ['', 'X.25', 'Frame Relay', 'ATM']).rows([
          ['Yil', '1976', '1990', '1990-y'], ['Birlik', 'paket (≤128 B)', 'kadr (o‘zgaruvchan)', 'katak 53 B'], ['Identifikator', 'LCN', 'DLCI', 'VPI/VCI'],
          ['Xato tuzatish', 'har uzelda', 'faqat aniqlash', 'oxirgi uzelda'], ['Tezlik', '≤ 64 kbit/s', '≤ 45 Mbit/s', '155 Mbit/s+'], ['QoS', 'yo‘q', 'CIR', 'to‘liq'],
        ]);
        await ctx.view([0, 13, 20], [0, 0.5, -1]);
        await Promise.all([
          ctx.route(['PC-B', 'SW1', 'R-HQ', 'WAN', 'R-B2'], { color: C.frame, label: 'ma’lumot', hopDelay: 0.05 }),
          ctx.route(['R-B1', 'WAN', 'R-HQ'], { color: C.fr, label: 'DLCI 201', shape: 'frame' }),
        ]);
      },
    },
  ],
};
