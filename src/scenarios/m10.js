// 10-ma'ruza: Oqimni boshqarish, buferlash, multiplekslash va demultiplekslash
const C = { data: 0x4aa3ff, ack: 0x35e0a1, bad: 0xff5d5d, buf: 0xc38bff, probe: 0xffb547, a: 0x4aa3ff, b: 0x35e0a1, c: 0xffb547 };
const P = ['Jo‘natuvchi', 'R1', 'Qabul qiluvchi'];
const RP = [...P].reverse();
const ST = { idle: 0x2a3340, sent: 0x4aa3ff, ack: 0x35e0a1, lost: 0xff5d5d, buf: 0xc38bff, discard: 0x7a3434 };
const N = 12, SP = 1.05, ROWZ = -5, ROWY = 3.2;

function makeBuffer(ctx, x, y, z, n, title) {
  const { THREE } = ctx;
  const g = new THREE.Group();
  const fills = [];
  for (let i = 0; i < n; i++) {
    const px = (i - (n - 1) / 2) * 0.42;
    const fr = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.36, 0.36, 0.36)), new THREE.LineBasicMaterial({ color: 0x5a7090 }));
    fr.position.x = px;
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshStandardMaterial({ color: C.buf, emissive: C.buf, emissiveIntensity: 0.8 }));
    f.position.x = px;
    f.visible = false;
    g.add(fr, f);
    fills.push(f);
  }
  g.position.set(x, y, z);
  ctx.add(g);
  const lbl = ctx.label(`${title}: 0/${n}`, [x, y + 0.55, z], 'lbl plain');
  let cnt = 0;
  const api = {
    get count() { return cnt; },
    set(k, color) {
      cnt = Math.max(0, Math.min(n, k));
      fills.forEach((f, i) => { f.visible = i < cnt; if (color) { f.material.color.set(color); f.material.emissive.set(color); } });
      lbl.set(`${title}: <b>${cnt}/${n}</b>${cnt === n ? ' — <span style="color:#ff5d5d">TO‘LA</span>' : ''}`);
    },
    paint(i, color) { const f = fills[i]; if (f) { f.visible = true; f.material.color.set(color); f.material.emissive.set(color); } },
  };
  return api;
}

function makeRow(ctx) {
  const { THREE } = ctx;
  const cubes = [];
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshStandardMaterial({ color: ST.idle, roughness: 0.4, metalness: 0.2 }));
    m.position.set((i - (N - 1) / 2) * SP, ROWY, ROWZ);
    m.castShadow = true;
    ctx.add(m);
    ctx.label(String(i + 1), [m.position.x, ROWY + 0.65, ROWZ], 'lbl plain');
    cubes.push(m);
  }
  const win = new THREE.Mesh(new THREE.BoxGeometry(1, 1.1, 1.1), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.12, depthWrite: false }));
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1.1, 1.1)), new THREE.LineBasicMaterial({ color: new THREE.Color(0xffd23f).multiplyScalar(2), toneMapped: false }));
  const wg = new THREE.Group();
  wg.add(win, edge);
  wg.visible = false;
  ctx.add(wg);
  const wl = ctx.label('', [0, ROWY + 1.25, ROWZ], 'lbl float');
  wl.obj.visible = false;
  const api = {
    set(i, s) { // i — 1 dan boshlanadi
      const m = cubes[i - 1];
      if (!m) return;
      m.material.color.set(ST[s]);
      m.material.emissive.set(s === 'idle' ? 0x000000 : ST[s]);
      m.material.emissiveIntensity = 0.55;
    },
    reset() { for (let i = 1; i <= N; i++) api.set(i, 'idle'); api.win(0); },
    win(start, w = 4) {
      if (!start) { wg.visible = false; wl.obj.visible = false; return; }
      const x0 = (start - 1 - (N - 1) / 2) * SP, x1 = (start - 1 + w - 1 - (N - 1) / 2) * SP;
      wg.visible = true;
      wg.scale.set(x1 - x0 + 0.95, 1, 1);
      wg.position.set((x0 + x1) / 2, ROWY, ROWZ);
      wl.obj.visible = true;
      wl.obj.position.set((x0 + x1) / 2, ROWY + 1.25, ROWZ);
      wl.set(`oyna: ${start}…${start + w - 1}`);
    },
  };
  return api;
}

async function slideWin(ctx, from, to, w) {
  const row = ctx.s.row;
  await ctx.tween(0.4, (k) => row.win(Math.round(from + (to - from) * k), w));
}

export default {
  kind: 'lecture',
  num: 10,
  title: 'Oqimni boshqarish, buferlash, multiplekslash',
  subtitle: 'Stop-and-Wait, sliding window, Go-Back-N va Selective Repeat, rwnd, RED, TDM/FDM/WDM, portlar',
  tags: ['Flow control', 'Sliding window', 'GBN / SR', 'rwnd', 'RED', 'TDM/WDM'],
  intro: {
    goal: 'Tez yuboruvchi sekin qabul qiluvchini “bosib qo‘ymasligi” uchun ma’lumot oqimi qanday tartibga solinishini va bitta kabel orqali ko‘p oqim qanday birga uzatilishini ko‘ramiz.',
    analogy: 'Konveyerda qutilarni tez tashlasangiz-u, qabul qiluvchi ularni olishga ulgurmasa, qutilar polga tushadi. Oqimni boshqarish — “Sekinroq, men ulgurmayapman!” deb aytish imkoniyati. Multiplekslash esa bitta avtomagistralda ko‘p mashinaning bo‘laklar bo‘yicha birga yurishiga o‘xshaydi.',
    learn: ['Bufer nima va u to‘lib qolsa nima bo‘ladi', '“Kutib-yuborish” va “oyna” usullarining farqi', 'Yo‘qolgan ma’lumotni qayta yuborishning ikki usuli', 'Bitta kabelda bir nechta oqim qanday birga ketadi va qayerda ajratiladi'],
  },

  setup(ctx) {
    ctx.dev('pc', 'Jo‘natuvchi', [-9, 3], { ip: '10.0.0.1', role: 'tez (1 Gbit/s)' });
    ctx.dev('router', 'R1', [0, -0.5]);
    ctx.dev('pc', 'Qabul qiluvchi', [9, 3], { ip: '10.0.1.1', role: 'sekin' });
    ctx.link('Jo‘natuvchi', 'R1');
    ctx.link('R1', 'Qabul qiluvchi');
    ctx.s.rb = makeBuffer(ctx, 9, 3.5, 3, 8, 'Qabul buferi');
    ctx.s.q = makeBuffer(ctx, 0, 2.6, -0.5, 8, 'R1 navbati');
    ctx.s.row = makeRow(ctx);
    ctx.view([0, 10.5, 18], [0, 1.5, -0.5]);
    ctx.legend([
      { color: '#2a3340', text: 'Yuborilmagan' }, { color: '#4aa3ff', text: 'Yuborilgan, ACK kutilmoqda' }, { color: '#35e0a1', text: 'Tasdiqlangan' },
      { color: '#ff5d5d', text: 'Yo‘qolgan' }, { color: '#c38bff', text: 'Buferda' }, { color: '#ffd23f', text: 'Yuborish oynasi' },
    ]);
  },

  steps: [
    {
      title: 'Oqimni boshqarish nima uchun kerak?',
      simple: 'Ekranda qabul qiluvchi ustidagi “bufer” (kutish xonasi) qutilarini ko‘ryapsiz. Yuboruvchi 10 ta paketni to‘xtovsiz yubordi, bufer to‘lib qoldi — oxirgi paketlar joy topolmay yo‘qoldi. Stakanga suvni juda tez quysangiz, toshib ketganiga o‘xshaydi.',
      text: `<p>Tez jo‘natuvchi sekin qabul qiluvchini “bosib qo‘yishi” mumkin: qabul buferi to‘ladi va yangi kelgan ma’lumot <b>tashlab yuboriladi</b>.</p>
      <p><b>Oqimni boshqarish (flow control)</b> — jo‘natuvchi tezligini <b>qabul qiluvchining</b> imkoniyatiga moslash. (Tiqilishni boshqarish esa <b>tarmoq</b> imkoniyatiga moslaydi.)</p>`,
      async run(ctx) {
        const { rb } = ctx.s;
        rb.set(0);
        await ctx.view([0, 10.5, 18], [0, 1.5, -0.5], 1.2);
        ctx.caption('Jo‘natuvchi to‘xtovsiz 10 ta paket yuboradi…');
        await Promise.all(Array.from({ length: 10 }, (_, i) => ctx.wait(i * 0.3).then(async () => {
          const over = i >= 8;
          await ctx.route(P, { color: over ? C.bad : C.data, label: `#${i + 1}`, shape: 'bit', drop: over, hopDelay: 0.02, pulse: false });
          if (!over) rb.set(rb.count + 1);
        })));
        rb.set(8);
        ctx.caption('❌ Bufer to‘ldi — #9 va #10 yo‘qoldi', 'bad');
        await ctx.wait(1);
      },
    },
    {
      title: 'Buferlash va BDP',
      simple: 'Bufer — ma’lumot vaqtincha kutib turadigan joy, poliklinikadagi kutish zaliga o‘xshaydi. Zal juda kichik bo‘lsa — odamlar sig‘maydi, juda katta bo‘lsa — navbat uzoq kutiladi. To‘g‘ri o‘lcham kanal tezligi va masofaga bog‘liq.',
      text: `<p><b>Bufer</b> — ma’lumotni vaqtincha saqlovchi xotira. Turlari: <b>kirish/chiqish buferi</b>, <b>halqasimon (ring) bufer</b>, <b>jitter buferi</b> (VoIP), ilova buferi.</p>
      <p>Kanalni to‘liq band qilish uchun oyna ≥ <b>BDP = kenglik × RTT</b> bo‘lishi kerak. Masalan: 100 Mbit/s × 0.05 s = 5 Mbit = <b>625 000 bayt</b> “yo‘lda” bo‘ladi.</p>`,
      async run(ctx) {
        const { rb } = ctx.s;
        rb.set(8);
        ctx.note('bdp', 'BDP kalkulyatori', `<div class="kv"><span>Kanal kengligi</span><span>100 Mbit/s</span><span>RTT</span><span>50 ms</span><span>BDP</span><span>5 Mbit = 625 000 B</span><span>MSS</span><span>1460 B</span><span>Optimal oyna</span><span>≈ 428 segment</span></div>`, '∑');
        await ctx.focus('Qabul qiluvchi', 8, 4);
        const app = ctx.label('📄 Ilova buferdan o‘qiydi', [9, 5.2, 3], 'lbl float');
        for (let k = 7; k >= 0; k--) { rb.set(k); await ctx.wait(0.35); }
        app.set('Bufer bo‘shadi — yana qabul qilish mumkin');
        await ctx.wait(0.8);
        app.remove();
      },
    },
    {
      title: 'Stop-and-Wait (to‘xtab kutish)',
      simple: 'Eng oddiy usul: bitta xat yubor — javob kelguncha kut — keyingisini yubor. Ishonchli, lekin juda sekin: ekranda kanal ko‘p vaqt bo‘sh turganini ko‘ryapsiz, xuddi bitta qutini olib borib, qaytib kelib, keyin ikkinchisini olgandek.',
      text: `<p>Eng oddiy usul: bitta kadr yuboriladi va <b>ACK kelguncha kutiladi</b>. Ishonchli, lekin samarasiz — kanal ko‘p vaqt bo‘sh turadi.</p>
      <p>Samaradorlik: <b>U = 1 / (1 + 2a)</b>, bu yerda a = tarqalish vaqti / uzatish vaqti. Uzun kanallarda U juda kichik.</p>`,
      async run(ctx) {
        const { row, rb } = ctx.s;
        rb.set(0);
        row.reset();
        await ctx.view([0, 9.5, 15.5], [0, 2, -1.5]);
        for (let i = 1; i <= 3; i++) {
          row.set(i, 'sent');
          row.win(i, 1);
          await ctx.route(P, { color: C.data, label: `DATA ${i}`, shape: 'seg', hopDelay: 0.02 });
          await ctx.route(RP, { color: C.ack, label: `ACK ${i}`, hopDelay: 0.02 });
          row.set(i, 'ack');
        }
        row.win(0);
        ctx.caption('Har bir kadr uchun to‘liq RTT kutildi — kanal bo‘sh turdi', 'warn');
      },
    },
    {
      title: 'Sliding Window (siljuvchi oyna)',
      simple: 'Endi yuboruvchi javobni kutmasdan bir nechta xatni ketma-ket yuboradi (“oyna” ichidagilar). Har bir tasdiq kelganda oyna bir qadam suriladi va yangi xat yuboriladi. Ekranda ramka raqamlangan qutilar ustida siljib borishini ko‘ring — ish ancha tez bitadi.',
      text: `<p>Jo‘natuvchi ACK kutmasdan <b>W ta</b> kadrni ketma-ket yuboradi (konveyer). Har bir ACK kelganda oyna <b>bir qadam suriladi</b> va yangi kadr yuboriladi.</p>
      <p>W = 4 bo‘lganda kanal deyarli doimo band — samaradorlik keskin oshadi.</p>`,
      async run(ctx) {
        const { row } = ctx.s;
        row.reset();
        await ctx.view([0, 9.5, 15.5], [0, 2, -1.5]);
        row.win(1, 4);
        const pending = [];
        for (let i = 1; i <= 4; i++) { row.set(i, 'sent'); pending.push(ctx.wait((i - 1) * 0.35).then(() => ctx.route(P, { color: C.data, label: `${i}`, shape: 'seg', hopDelay: 0.02, pulse: false }))); }
        await pending[0];
        for (let k = 1; k <= 4; k++) {
          await ctx.route(RP, { color: C.ack, label: `ACK ${k}`, hopDelay: 0.02, pulse: false });
          row.set(k, 'ack');
          await slideWin(ctx, k, k + 1, 4);
          row.set(k + 4, 'sent');
          pending.push(ctx.route(P, { color: C.data, label: `${k + 4}`, shape: 'seg', hopDelay: 0.02, pulse: false }));
        }
        await Promise.all(pending);
        for (let k = 5; k <= 8; k++) row.set(k, 'ack');
        row.win(9, 4);
        ctx.caption('8 ta kadr ~3 RTT da yetkazildi (Stop-and-Wait da 8 RTT)', 'ok');
      },
    },
    {
      title: 'Go-Back-N: yo‘qotishda hammasini qayta',
      simple: '3-quti yo‘qoldi. Bu usulda qabul qiluvchi faqat tartib bilan oladi, shuning uchun 4-qutini ham qaytaradi. Natijada yuboruvchi 3-dan boshlab hammasini qayta yuboradi — bir sahifa tushib qolgani uchun bobni boshidan qayta ko‘chirgandek.',
      text: `<p><b>Go-Back-N</b> da qabul qiluvchi faqat <b>tartib bilan</b> qabul qiladi. 3-kadr yo‘qolsa, 4-kadr ham <b>tashlab yuboriladi</b> va qayta-qayta “ACK 2” yuboriladi.</p>
      <p>Taymer tugagach, jo‘natuvchi <b>3 dan boshlab hammasini</b> qayta yuboradi.</p>`,
      async run(ctx) {
        const { row } = ctx.s;
        row.reset();
        await ctx.view([0, 9.5, 15.5], [0, 2, -1.5]);
        row.win(1, 4);
        await Promise.all([1, 2, 3, 4].map((i) => ctx.wait((i - 1) * 0.35).then(async () => {
          row.set(i, 'sent');
          if (i === 3) { await ctx.route(['Jo‘natuvchi', 'R1'], { color: C.bad, label: '3', shape: 'seg', drop: true }); row.set(3, 'lost'); return; }
          await ctx.route(P, { color: C.data, label: `${i}`, shape: 'seg', hopDelay: 0.02, pulse: false });
          if (i === 4) row.set(4, 'discard');
        })));
        ctx.caption('3-kadr yo‘q, shuning uchun 4-kadr ham tashlanadi; qabul qiluvchi: “2 gacha oldim” (ACK 2)', 'warn');
        ctx.d['Qabul qiluvchi'].badge('4 tashlandi', '#ff5d5d');
        await ctx.route(RP, { color: C.ack, label: 'ACK 2', sub: '(dup)', hopDelay: 0.02 });
        row.set(1, 'ack'); row.set(2, 'ack');
        await slideWin(ctx, 1, 3, 4);
        ctx.caption('⏱ Timeout → 3 va 4 qayta yuboriladi (Go back to 3)');
        await Promise.all([3, 4].map((i) => ctx.wait((i - 3) * 0.35).then(() => { row.set(i, 'sent'); return ctx.route(P, { color: C.data, label: `${i}`, sub: 'qayta', shape: 'seg', hopDelay: 0.02, pulse: false }); })));
        await ctx.route(RP, { color: C.ack, label: 'ACK 4', hopDelay: 0.02 });
        row.set(3, 'ack'); row.set(4, 'ack');
        ctx.d['Qabul qiluvchi'].clearBadges();
        ctx.caption('2 ta kadr qayta uzatildi (biri allaqachon yetib kelgan edi!)', 'warn');
      },
    },
    {
      title: 'Selective Repeat: faqat yo‘qolganini qayta',
      simple: 'Aqlliroq usul: qabul qiluvchi 4-qutini saqlab qo‘yadi va “1, 2, 4 keldi, faqat 3 yo‘q” deydi. Yuboruvchi faqat 3-qutini qayta yuboradi. Kamroq ish, kanal tejaladi.',
      text: `<p><b>Selective Repeat</b> da qabul qiluvchi tartibdan tashqari kadrlarni ham <b>buferda saqlaydi</b> va har birini alohida tasdiqlaydi. Jo‘natuvchi faqat <b>yo‘qolgan kadrni</b> qayta yuboradi.</p>
      <p>TCP da bunga <b>SACK</b> (Selective ACK) opsiyasi mos keladi.</p>`,
      async run(ctx) {
        const { row, rb } = ctx.s;
        row.reset();
        rb.set(0);
        await ctx.view([0, 9.5, 15.5], [0, 2, -1.5]);
        row.win(1, 4);
        await Promise.all([1, 2, 3, 4].map((i) => ctx.wait((i - 1) * 0.35).then(async () => {
          row.set(i, 'sent');
          if (i === 3) { await ctx.route(['Jo‘natuvchi', 'R1'], { color: C.bad, label: '3', shape: 'seg', drop: true }); row.set(3, 'lost'); return; }
          await ctx.route(P, { color: C.data, label: `${i}`, shape: 'seg', hopDelay: 0.02, pulse: false });
          if (i === 4) { row.set(4, 'buf'); rb.paint(0, C.buf); }
        })));
        ctx.caption('4-kadr saqlab qo‘yildi; qabul qiluvchi: “1, 2 va 4 keldi” (har biri alohida tasdiqlanadi)');
        await ctx.route(RP, { color: C.ack, label: 'ACK 2 · SACK 4', hopDelay: 0.02 });
        row.set(1, 'ack'); row.set(2, 'ack'); row.set(4, 'ack');
        ctx.caption('Faqat 3-kadr qayta yuboriladi');
        row.set(3, 'sent');
        await ctx.route(P, { color: C.data, label: '3', sub: 'qayta', shape: 'seg', hopDelay: 0.02 });
        rb.set(0);
        await ctx.route(RP, { color: C.ack, label: 'ACK 4', hopDelay: 0.02 });
        row.set(3, 'ack');
        await slideWin(ctx, 1, 5, 4);
        ctx.caption('Bitta kadr qayta uzatildi — kanal tejaldi', 'ok');
      },
    },
    {
      title: 'TCP: rwnd va nol oyna (zero window)',
      simple: 'Qabul qiluvchi har bir javobda “Menda yana shuncha joy bor” deb aytadi. Ekranda bufer to‘lib, u “Joyim qolmadi!” (0) deganini ko‘ryapsiz — yuboruvchi to‘xtab, vaqti-vaqti bilan “Joy bo‘shadimi?” deb so‘rab turadi. Dastur ma’lumotni o‘qigach, yuborish davom etadi.',
      text: `<p>TCP da qabul qiluvchi har bir ACK da bufferdagi bo‘sh joyni — <b>rwnd</b> (receive window) ni e’lon qiladi. rwnd = 0 bo‘lsa, jo‘natuvchi <b>to‘xtaydi</b> va <b>persist taymer</b> bilan vaqti-vaqti bilan 1 baytli “oyna zondi” (window probe) yuboradi.</p>
      <p><b>SWS</b> (Silly Window Syndrome) — juda kichik oynalar bilan ishlash; Nagle va Clark algoritmlari bilan oldi olinadi.</p>`,
      async run(ctx) {
        const { rb } = ctx.s;
        rb.set(0);
        await ctx.view([2, 8, 13], [3, 1.8, 0]);
        for (const [n, w] of [[4, 4000], [6, 2000], [8, 0]]) {
          await Promise.all([0, 1].map((i) => ctx.wait(i * 0.3).then(() => ctx.route(P, { color: C.data, shape: 'seg', label: 'DATA', hopDelay: 0.02, pulse: false }))));
          rb.set(n);
          await ctx.route(RP, { color: w ? C.ack : C.bad, label: 'ACK', sub: `rwnd=${w}`, hopDelay: 0.02 });
        }
        const st = ctx.label('⏸ rwnd = 0 — yuborish to‘xtatildi', [-9, 4.6, 3], 'lbl big');
        ctx.caption('Qabul qiluvchi: “Joyim qolmadi!” (oyna = 0) → jo‘natuvchi kutib, vaqti-vaqti bilan so‘raydi', 'warn');
        await ctx.wait(1);
        await ctx.route(P, { color: C.probe, label: 'Window probe', sub: '1 bayt', hopDelay: 0.02 });
        await ctx.route(RP, { color: C.bad, label: 'ACK', sub: 'rwnd=0', hopDelay: 0.02 });
        ctx.caption('Dastur buferdagi ma’lumotni o‘qidi → joy bo‘shadi, yuborish davom etadi');
        for (let k = 7; k >= 2; k--) { rb.set(k); await ctx.wait(0.2); }
        await ctx.route(RP, { color: C.ack, label: 'Window update', sub: 'rwnd=6000', hopDelay: 0.02 });
        st.set('▶ rwnd = 6000 — yuborish davom etadi');
        await ctx.route(P, { color: C.data, shape: 'seg', label: 'DATA', hopDelay: 0.02 });
        st.remove();
      },
    },
    {
      title: 'Navbat boshqaruvi: Tail Drop, RED, bufferbloat',
      simple: 'Router oldida paketlar navbatga turadi — tor ko‘prik oldidagi mashinalar kabi: kirish keng (1 Gbit/s), chiqish tor (100 Mbit/s). RED usuli navbat to‘lib ketishini kutmay, bir-ikkita paketni oldindan tashlaydi — bu yuboruvchilarga “sekinlashing” degan ishora.',
      text: `<p>Router chiqish porti band bo‘lsa, paketlar <b>navbatga</b> turadi. <b>Tail drop</b>: navbat to‘lganda yangi kelganlar tashlanadi — barcha TCP oqimlari bir vaqtda sekinlashadi (global sinxronlash).</p>
      <p><b>RED</b> navbat o‘rtacha uzunligi min_th dan oshganda paketlarni <b>ehtimoliy</b> erta tashlaydi. Juda katta buferlar esa kechikishni oshiradi — <b>bufferbloat</b> (yechim: CoDel, FQ-CoDel).</p>`,
      async run(ctx) {
        const { q } = ctx.s;
        q.set(0);
        ctx.note('red', 'RED: tashlash ehtimoli', `<svg viewBox="0 0 300 130" width="100%"><line x1="30" y1="105" x2="290" y2="105" stroke="#3a4656"/><line x1="30" y1="10" x2="30" y2="105" stroke="#3a4656"/>
          <polyline points="30,105 110,105 210,70 210,15 285,15" fill="none" stroke="#ff5d5d" stroke-width="2.5"/>
          <text x="110" y="120" fill="#6b7c92" font-size="10" text-anchor="middle">min_th</text><text x="210" y="120" fill="#6b7c92" font-size="10" text-anchor="middle">max_th</text>
          <text x="216" y="66" fill="#ffb547" font-size="10">max_p</text><text x="8" y="18" fill="#6b7c92" font-size="10">1.0</text><text x="160" y="128" fill="#6b7c92" font-size="9" text-anchor="middle">o‘rtacha navbat uzunligi →</text></svg>`, '📉');
        await ctx.focus('R1', 9, 4.5);
        ctx.caption('Kirish 1 Gbit/s, chiqish 100 Mbit/s — navbat o‘sadi');
        const drops = [5, 7];
        let n = 0;
        await Promise.all(Array.from({ length: 9 }, (_, i) => ctx.wait(i * 0.3).then(async () => {
          const drop = drops.includes(i);
          await ctx.send('Jo‘natuvchi', 'R1', { color: drop ? C.bad : C.data, label: drop ? 'RED drop' : '', shape: 'bit', drop, pulse: false });
          if (!drop) q.set(++n);
        })));
        ctx.caption('RED: navbat to‘lishini kutmay 2 ta paket oldindan tashlandi → yuboruvchilar sekinlashadi', 'warn');
        for (let k = n; k >= 0; k--) {
          q.set(k);
          if (k > 0) ctx.send('R1', 'Qabul qiluvchi', { color: C.data, shape: 'bit', pulse: false }).catch(() => {});
          await ctx.wait(0.4);
        }
      },
    },
    {
      title: 'Multiplekslash: TDM, FDM, WDM',
      simple: 'Bitta kabel — ko‘p yo‘lli avtomagistral. TDM — mashinalar navbat bilan bitta yo‘lakdan o‘tadi; WDM — har bir oqim o‘z “rangida” (yorug‘lik to‘lqinida) bir vaqtda ketadi. Ekranda A, B, C oqimlari bitta tolada birlashib, oxirida yana ajralayotganini ko‘ryapsiz.',
      text: `<p><b>Multiplekslash</b> — bir nechta signalni bitta kanal orqali uzatish. <b>TDM</b> — har bir manbaga navbat bilan vaqt oralig‘i; <b>FDM</b> — har biriga alohida chastota; <b>WDM</b> — optik tolada har biriga alohida to‘lqin uzunligi (rang). <b>Statistik TDM</b> — vaqt faqat ma’lumoti borlarga beriladi.</p>
      <p>Qabul tomonda <b>demultiplekser</b> signallarni qayta ajratadi.</p>`,
      async run(ctx) {
        const { THREE } = ctx;
        const Z = -22;
        const cols = [C.a, C.b, C.c];
        const glow = (c, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
        const mux = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 1.4), new THREE.MeshStandardMaterial({ color: 0x2b3038, metalness: 0.7, roughness: 0.35 }));
        mux.position.set(-4, 1, Z);
        const demux = mux.clone();
        demux.position.x = 4;
        ctx.add(mux); ctx.add(demux);
        ctx.label('MUX', [-4, 2.1, Z], 'lbl'); ctx.label('DEMUX', [4, 2.1, Z], 'lbl');
        const fib = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 7.4, 12).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xff8a1e, emissive: 0xff8a1e, emissiveIntensity: 0.2, transparent: true, opacity: 0.6 }));
        fib.position.set(0, 1, Z);
        ctx.add(fib);
        const srcs = [];
        cols.forEach((c, i) => {
          const dz = Z + (i - 1) * 1.6;
          for (const sx of [-9, 9]) {
            const s = new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 14), glow(c, 1.6));
            s.position.set(sx, 1, dz);
            ctx.add(s);
            const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(sx, 1, dz), new THREE.Vector3(sx < 0 ? -4.6 : 4.6, 1, Z)]), new THREE.LineBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.4), toneMapped: false }));
            ctx.add(ln);
          }
          srcs.push(dz);
          ctx.label(['A', 'B', 'C'][i], [-9.8, 1, dz], 'lbl plain');
        });
        const modeL = ctx.label('TDM', [0, 2.5, Z], 'lbl big');
        // zarrachalar oqimi
        const parts = [];
        for (let i = 0; i < 18; i++) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.22), glow(cols[i % 3], 2.2));
          ctx.add(m);
          parts.push(m);
        }
        ctx.s.mux = 'TDM';
        ctx.loop((dt, t) => {
          parts.forEach((m, i) => {
            const ch = i % 3;
            let u;
            if (ctx.s.mux === 'TDM') u = ((t * 0.12 + i / parts.length) % 1);
            else u = ((t * 0.12 + Math.floor(i / 3) / 6) % 1);
            // 0..0.3 kirish, 0.3..0.7 tola, 0.7..1 chiqish
            const dz = srcs[ch];
            let x, y = 1, z;
            if (u < 0.3) { const k = u / 0.3; x = -9 + k * 4.4; z = dz + (Z - dz) * k; }
            else if (u < 0.7) { const k = (u - 0.3) / 0.4; x = -4.6 + k * 9.2; z = Z; y = ctx.s.mux === 'TDM' ? 1 : 1 + (ch - 1) * 0.06; }
            else { const k = (u - 0.7) / 0.3; x = 4.6 + k * 4.4; z = Z + (dz - Z) * k; }
            m.position.set(x, y, z);
          });
        });
        ctx.table('mux', 'Multiplekslash turlari', ['Tur', 'Resurs', 'Qo‘llanilishi'], '⫶').rows([
          ['TDM', 'vaqt oralig‘i', 'E1/T1, SDH, GSM'], ['FDM', 'chastota', 'radio, kabel TV, ADSL'], ['WDM / DWDM', 'to‘lqin uzunligi', 'magistral optika'], ['Statistik TDM', 'talab bo‘yicha', 'paketli tarmoqlar'],
        ]);
        await ctx.view([0, 7.5, Z + 10], [0, 1, Z], 1.6);
        ctx.caption('TDM: A, B, C navbat bilan bitta kanalda');
        await ctx.wait(3);
        ctx.s.mux = 'WDM';
        modeL.set('WDM — turli ranglar bir vaqtda');
        ctx.caption('WDM: har bir manba o‘z to‘lqin uzunligida — bir vaqtda uzatiladi', 'ok');
        await ctx.wait(3);
      },
    },
    {
      title: 'Demultiplekslash: portlar bo‘yicha',
      simple: 'Kompyuterga kelgan paketlar port raqamiga qarab tegishli dasturga tarqatiladi: 443 — brauzerga, 53 — DNS’ga, 22 — SSH’ga. Uy pochtasi qutisidan xatlarni oila a’zolariga ismi bo‘yicha tarqatgandek.',
      text: `<p>Transport sathida qabul qilingan segmentlar <b>port raqami</b> bo‘yicha kerakli ilovaga (soketga) yetkaziladi: 443 → brauzer, 53 → DNS mijoz, 22 → SSH. UDP soketi (IP, port) juftligi, TCP soketi esa 4 qiymat bilan aniqlanadi.</p>
      <p>Zamonaviy protokollar (<b>HTTP/2</b>, <b>QUIC</b>) bitta ulanish ichida ko‘plab oqimlarni multiplekslaydi.</p>`,
      async run(ctx) {
        ctx.s.mux = 'WDM';
        const apps = [['🌐 Brauzer :443', [7.2, 5.4, 3.2], C.a, 443], ['🔎 DNS :53', [9, 6.1, 3.2], C.c, 53], ['⌨ SSH :22', [10.8, 5.4, 3.2], C.b, 22]];
        apps.forEach(([n, p]) => ctx.label(n, p, 'lbl float'));
        ctx.table('sock', 'Qabul qiluvchi soketlari', ['Port', 'Proto', 'Jarayon'], '⇉').rows([['443', 'TCP', 'chrome.exe'], ['53', 'UDP', 'dns-client'], ['22', 'TCP', 'ssh']]);
        await ctx.view([4, 8, 13], [6, 2.5, 1]);
        for (let r = 0; r < 2; r++) {
          await Promise.all(apps.map(([, pos, color, port], i) => ctx.wait(i * 0.4).then(async () => {
            const pkt = await ctx.route(P, { color, label: `dst :${port}`, shape: 'seg', keep: true, hopDelay: 0.02, pulse: false });
            await pkt.to(new ctx.THREE.Vector3(pos[0], pos[1] - 0.5, pos[2]), 0.6);
            pkt.remove();
          })));
        }
        ctx.caption('Har bir segment port bo‘yicha o‘z ilovasiga yetkazildi', 'ok');
      },
    },
  ],
};
