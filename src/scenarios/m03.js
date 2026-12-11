// 3-ma'ruza: OSI va TCP/IP qatlamli arxitektura modellari
const LAYERS = [
  // [raqam, nomi, PDU, protokollar, qurilma, rang]
  [7, 'Ilova', 'Ma’lumot', 'HTTP, DNS, SMTP, FTP', 'Shlyuz, ilova', '#e2585a'],
  [6, 'Taqdimot', 'Ma’lumot', 'TLS, JPEG, ASCII, UTF-8', '—', '#e88a3a'],
  [5, 'Seans', 'Ma’lumot', 'NetBIOS, RPC, PPTP', '—', '#e2c23a'],
  [4, 'Transport', 'Segment', 'TCP, UDP', 'Firewall (L4)', '#4fc76a'],
  [3, 'Tarmoq', 'Paket', 'IP, ICMP, OSPF', 'Router, L3 switch', '#3ab0e0'],
  [2, 'Kanal', 'Kadr', 'Ethernet, Wi-Fi, PPP', 'Switch, ko‘prik', '#5a7be0'],
  [1, 'Fizik', 'Bit', 'RJ-45, optika, radio', 'Hub, kabel, repiter', '#a05ae0'],
];
const ENC = {
  7: ['Ma’lumot', 'HTTP GET /index.html', 1.0],
  6: ['Ma’lumot', 'kodlash · TLS shifrlash', 1.0],
  5: ['Ma’lumot', 'seans #42', 1.05],
  4: ['TCP | Ma’lumot', 'SEGMENT · port 49152→80', 1.2],
  3: ['IP | TCP | Ma’lumot', 'PAKET · 192.168.1.10→10.0.0.5', 1.4],
  2: ['Eth | IP | TCP | Ma’lumot | FCS', 'KADR · MAC A→MAC B', 1.6],
  1: ['0110 1011 0010…', 'BITLAR · elektr signal', 1.0],
};
const SX = -12.8, RX = 12.8, SZ = 1;
const ly = (L) => 0.45 + (L - 1) * 0.64;

function buildStack(ctx, x, name) {
  const { THREE } = ctx;
  const slabs = {};
  for (const [L, n, , , , col] of LAYERS) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.5, 1.5),
      new THREE.MeshPhysicalMaterial({ color: col, transparent: true, opacity: 0.6, emissive: col, emissiveIntensity: 0.12, roughness: 0.25, clearcoat: 1 })
    );
    m.position.set(x, ly(L), SZ);
    m.castShadow = true;
    ctx.add(m);
    ctx.label(`<b>${L} · ${n}</b>`, [x, ly(L), SZ + 0.95], 'lbl');
    slabs[L] = m;
  }
  ctx.label(`<b>${name}</b>`, [x, ly(7) + 0.75, SZ], 'lbl big plain');
  return slabs;
}

function glow(ctx, slabs, L, on) {
  for (const k in slabs) slabs[k].material.emissiveIntensity = 0.12;
  if (on && slabs[L]) slabs[L].material.emissiveIntensity = 1.3;
}

export default {
  kind: 'lecture',
  num: 3,
  title: 'OSI va TCP/IP modellari',
  subtitle: 'Qatlamli arxitektura, 7 qatlamli OSI, inkapsulyatsiya va dekapsulyatsiya, TCP/IP bilan taqqoslash',
  tags: ['OSI', 'TCP/IP', 'PDU', 'Inkapsulyatsiya'],
  intro: {
    goal: 'Ma’lumot bir kompyuterdan ikkinchisiga borishda qanday “qadoqlanishi” va manzilda qanday “ochilishini” 3D qavatlar ko‘rinishida ko‘ramiz.',
    analogy: 'Sovg‘a yuborishni tasavvur qiling: sovg‘ani qutiga solasiz, qutini o‘raysiz, ustiga manzil yozasiz, pochtaga topshirasiz. Qabul qiluvchi teskari tartibda ochadi. Har bir qavat (qatlam) — ana shu bosqichlardan biri.',
    learn: ['Nega tarmoq ishini 7 ta qatlamga bo‘lishgan', 'Har bir qatlam nima ish qiladi', 'Ma’lumot qanday o‘raladi (inkapsulyatsiya) va ochiladi', 'OSI va TCP/IP modellari orasidagi farq'],
  },

  setup(ctx) {
    ctx.dev('pc', 'Yuboruvchi', [-7, 3.5], { ip: '192.168.1.10', mac: 'AA:AA:AA:00:00:01' });
    ctx.dev('switch', 'SW', [0, -1.5]);
    ctx.dev('server', 'Qabul qiluvchi', [7, 3], { ip: '10.0.0.5', mac: 'BB:BB:BB:00:00:02', role: 'Veb-server' });
    ctx.link('Yuboruvchi', 'SW');
    ctx.link('SW', 'Qabul qiluvchi');
    ctx.s.A = buildStack(ctx, SX, 'Yuboruvchi OSI');
    ctx.s.B = buildStack(ctx, RX, 'Qabul qiluvchi OSI');
    ctx.view([0, 6.2, 19], [0, 2.4, 0]);
  },

  steps: [
    {
      title: 'Nega tarmoq modellari kerak?',
      simple: 'Tarmoq orqali xabar yuborish — juda murakkab ish, shuning uchun uni bo‘laklarga bo‘lishgan: har bir “qavat” o‘z vazifasini qiladi. Xuddi zavoddagi konveyer kabi — har bir ishchi faqat o‘z ishini biladi. Ekranda yuboruvchi va qabul qiluvchi yonida 7 qavatli “minora” turibdi.',
      text: `<p>Tarmoq aloqasi — o‘nlab muammolar yig‘indisi: signal, manzil, marshrut, xatolar, ishonchlilik, xavfsizlik. Ularni bitta dasturda hal qilish mumkin emas.</p>
      <p><b>Qatlamli arxitektura</b>: vazifa qatlamlarga bo‘linadi, har bir qatlam faqat qo‘shni qatlamlar bilan <b>interfeys</b> orqali, boshqa qurilmadagi o‘z “hamkasbi” bilan esa <b>protokol</b> orqali ishlaydi. Natijada turli ishlab chiqaruvchilar qurilmalari bir-biriga mos keladi.</p>`,
      async run(ctx) {
        await ctx.view([0, 6.2, 19], [0, 2.4, 0]);
        for (let L = 7; L >= 1; L--) {
          glow(ctx, ctx.s.A, L, true); glow(ctx, ctx.s.B, L, true);
          await ctx.wait(0.25);
        }
        glow(ctx, ctx.s.A, 0); glow(ctx, ctx.s.B, 0);
        ctx.caption('Har bir qavat (qatlam) faqat o‘z ishini qiladi va yuqoridagisiga yordam beradi');
      },
    },
    {
      title: 'OSI etalon modeli: 7 qatlam',
      simple: 'Hozir qavatlar birma-bir yonyapti: eng yuqorida dasturlar (masalan, brauzer), eng pastda esa kabel va elektr signallari. Har bir qavat o‘zidan pastdagisiga ishonib, faqat o‘z ishini bajaradi.',
      text: `<p><b>OSI</b> (Open Systems Interconnection) — ISO tomonidan 1984-yilda qabul qilingan etalon model. Yuqoridan pastga: <b>Ilova, Taqdimot, Seans, Transport, Tarmoq, Kanal, Fizik</b>.</p>
      <p>Eslab qolish uchun (pastdan): <i>“<b>P</b>lease <b>D</b>o <b>N</b>ot <b>T</b>hrow <b>S</b>ausage <b>P</b>izza <b>A</b>way”</i>. O‘ng jadvalda har bir qatlamning PDU, protokol va qurilmalari.</p>`,
      async run(ctx) {
        const t = ctx.table('osi', 'OSI qatlamlari', ['№', 'Qatlam', 'PDU', 'Protokollar', 'Qurilmalar']);
        await ctx.view([-7.5, 4.2, 10.5], [-10.5, 2.4, 0.5]);
        for (const [L, n, pdu, pr, dev, col] of LAYERS) {
          glow(ctx, ctx.s.A, L, true);
          t.add([`<b style="color:${col}">${L}</b>`, n, pdu, pr, dev]);
          ctx.caption(`<b style="color:${col}">${L}. ${n}</b> — ${pr}`);
          await ctx.wait(0.7);
        }
        glow(ctx, ctx.s.A, 0);
      },
    },
    {
      title: 'Inkapsulyatsiya: ma’lumot pastga tushadi',
      simple: 'Ekranda xabar yuboruvchi minorasidan pastga tushib, har bir qavatda yangi “o‘ram” olyapti: avval manzil-portlar, keyin IP manzillar, so‘ng MAC manzillar yoziladi. Xuddi xatni konvertga, konvertni qutiga, qutini yashikka solgandek.',
      text: `<p>Yuboruvchida ma’lumot yuqoridan pastga harakatlanadi. Har bir qatlam o‘z <b>sarlavhasini</b> (header) qo‘shadi — bu <b>inkapsulyatsiya</b>:</p>
      <p>Ma’lumot → <b>Segment</b> (TCP sarlavha, portlar) → <b>Paket</b> (IP manzillar) → <b>Kadr</b> (MAC manzillar + FCS) → <b>Bitlar</b>.</p>`,
      async run(ctx) {
        await ctx.view([-8, 4.2, 10.5], [-10.8, 2.4, 0.5]);
        const pkt = ctx.packet({ color: 0xe2585a, label: ENC[7][0], sub: ENC[7][1] });
        pkt.group.position.set(SX + 2.6, ly(7) + 0.1, SZ);
        for (let L = 7; L >= 1; L--) {
          const [lab, sub, sc] = ENC[L];
          glow(ctx, ctx.s.A, L, true);
          await pkt.to([SX + 2.6, ly(L) + 0.1, SZ], 0.6);
          pkt.setLabel(lab, sub);
          pkt.core.material.color.set(LAYERS[7 - L][5]).multiplyScalar(2.2);
          await ctx.tween(0.3, (k) => pkt.group.scale.setScalar(pkt.group.scale.x + (sc - pkt.group.scale.x) * k));
          ctx.caption(`${L}-qatlam: <b>${LAYERS[7 - L][2]}</b> — ${sub}`);
          await ctx.wait(0.45);
        }
        pkt.remove();
        glow(ctx, ctx.s.A, 0);
        ctx.caption('Qadoqlangan xabar 0 va 1 larga aylanib, kabelga chiqdi', 'ok');
      },
    },
    {
      title: 'Fizik uzatish: bitlar kabel bo‘ylab',
      simple: 'Eng pastki qavatda qadoqlangan xabar 0 va 1 lardan iborat signallarga aylanib, kabel bo‘ylab yugurmoqda (ekrandagi nuqtalar). Yo‘lda switch uni qabul qilib, kerakli kompyuterga yo‘naltiryapti.',
      text: `<p>Fizik qatlam bitlarni <b>elektr, yorug‘lik yoki radio signal</b>ga aylantiradi. Kommutator (switch) <b>2-qatlam</b> qurilmasi: kadrni qabul qilib, faqat <b>MAC manzilni</b> o‘qiydi va kerakli portga uzatadi. Router esa 3-qatlamda IP manzilga qaraydi.</p>`,
      async run(ctx) {
        await ctx.view([0, 7, 14], [0, 1, 0.5]);
        glow(ctx, ctx.s.A, 1, true);
        const bits = '01101011'.split('');
        await Promise.all(bits.map(async (b, i) => {
          await ctx.wait(i * 0.18);
          await ctx.send('Yuboruvchi', 'SW', { color: b === '1' ? 0xa05ae0 : 0x5a3a90, shape: 'bit', label: b, pulse: false });
        }));
        ctx.d['SW'].badge('L2: MAC BB:BB…02 → Fa0/2', '#5a7be0');
        ctx.caption('Switch kadrni yig‘di, MAC manzil bo‘yicha Fa0/2 ga uzatadi');
        await ctx.wait(1);
        await Promise.all(bits.map(async (b, i) => {
          await ctx.wait(i * 0.18);
          await ctx.send('SW', 'Qabul qiluvchi', { color: b === '1' ? 0xa05ae0 : 0x5a3a90, shape: 'bit', label: b, pulse: false });
        }));
        ctx.d['SW'].clearBadges();
        glow(ctx, ctx.s.A, 0);
      },
    },
    {
      title: 'Dekapsulyatsiya: ma’lumot yuqoriga ko‘tariladi',
      simple: 'Endi qabul qiluvchi tomonda teskari jarayon: har bir qavat o‘ziga tegishli “o‘ram”ni ochib tashlaydi va xabar yuqoriga ko‘tariladi. Oxirida veb-server dasturi asl so‘rovni — “sahifani ber” degan xabarni oladi.',
      text: `<p>Qabul qiluvchida jarayon teskari: har bir qatlam <b>o‘z sarlavhasini o‘qiydi va olib tashlaydi</b>, qolganini yuqoriga uzatadi. Kanal qatlami FCS ni tekshiradi, tarmoq qatlami IP ni, transport qatlami portni (80 → veb-server ilovasi).</p>`,
      async run(ctx) {
        await ctx.view([8, 4.2, 10.5], [10.8, 2.4, 0.5]);
        const pkt = ctx.packet({ color: 0xa05ae0, label: ENC[1][0], sub: ENC[1][1] });
        pkt.group.position.set(RX - 2.6, ly(1) + 0.1, SZ);
        for (let L = 1; L <= 7; L++) {
          const [lab, sub, sc] = ENC[L];
          glow(ctx, ctx.s.B, L, true);
          await pkt.to([RX - 2.6, ly(L) + 0.1, SZ], 0.55);
          pkt.setLabel(lab, sub);
          pkt.core.material.color.set(LAYERS[7 - L][5]).multiplyScalar(2.2);
          await ctx.tween(0.25, (k) => pkt.group.scale.setScalar(pkt.group.scale.x + (sc - pkt.group.scale.x) * k));
          ctx.caption(`${L}-qatlam sarlavhani olib tashladi → <b>${LAYERS[7 - L][2]}</b>`);
          await ctx.wait(0.35);
        }
        ctx.d['Qabul qiluvchi'].badge('HTTP so‘rov qabul qilindi', '#35e0a1');
        await ctx.wait(0.6);
        pkt.remove();
        glow(ctx, ctx.s.B, 0);
        ctx.caption('Veb-server ilovasi “GET /index.html” ni oldi', 'ok');
      },
    },
    {
      title: 'TCP/IP modeli: 4 qatlam',
      simple: 'Internet amalda soddaroq, 4 qavatli model bilan ishlaydi: OSI ning yuqori uchta qavati bittaga birlashtirilgan. Ekranda qaysi qavatlar birlashganini ko‘ryapsiz — mazmun o‘sha, faqat qavatlar soni kamroq.',
      text: `<p><b>TCP/IP</b> (DoD modeli) — internetning amaldagi modeli. U amaliyotdan kelib chiqqan va 4 qatlamdan iborat:</p>
      <ul><li><b>Ilova</b> = OSI 7+6+5 (HTTP, DNS, SMTP)</li><li><b>Transport</b> = OSI 4 (TCP, UDP)</li><li><b>Internet</b> = OSI 3 (IP, ICMP, ARP)</li><li><b>Tarmoq interfeysi</b> = OSI 2+1 (Ethernet, Wi-Fi)</li></ul>`,
      async run(ctx) {
        const { THREE } = ctx;
        await ctx.view([-10, 4.2, 10.5], [-13.5, 2.4, 0.5]);
        const groups = [['Ilova', 5, 7, '#e2585a'], ['Transport', 4, 4, '#4fc76a'], ['Internet', 3, 3, '#3ab0e0'], ['Tarmoq interfeysi', 1, 2, '#5a7be0']];
        const t = ctx.table('map', 'OSI ↔ TCP/IP', ['TCP/IP', 'OSI qatlamlari', 'Protokollar']);
        for (const [n, a, b, col] of groups) {
          const h = ly(b) - ly(a) + 0.5;
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, h, 1.5), new THREE.MeshPhysicalMaterial({ color: col, transparent: true, opacity: 0.75, emissive: col, emissiveIntensity: 0.5, roughness: 0.3 }));
          m.position.set(SX - 2.0, (ly(a) + ly(b)) / 2, SZ);
          ctx.add(m);
          await ctx.tween(0.4, (k) => m.scale.set(1, Math.max(0.01, k), 1));
          ctx.label(`<b>${n}</b>`, [SX - 3.6, (ly(a) + ly(b)) / 2, SZ], 'lbl');
          t.add([`<b style="color:${col}">${n}</b>`, a === b ? `${a}` : `${a}–${b}`, LAYERS.filter((l) => l[0] >= a && l[0] <= b).map((l) => l[3].split(',')[0]).join(', ')]);
          await ctx.wait(0.3);
        }
        ctx.caption('TCP/IP yuqori uch OSI qatlamini bitta “Ilova” qatlamiga birlashtiradi');
      },
    },
    {
      title: 'OSI va TCP/IP taqqoslash',
      simple: 'OSI — darslik uchun batafsil “xarita”, TCP/IP — haqiqiy Internetda ishlatiladigan “yo‘l”. Ekranda brauzer serverdan sahifa so‘rab, javob olyapti — bu barcha qavatlardan o‘tib, qaytib keldi.',
      text: `<p><b>OSI</b> — nazariy etalon, o‘qitish va nosozliklarni tahlil qilish uchun qulay (“muammo 2-qatlamda”). <b>TCP/IP</b> — amaliy standart, internet aynan shu asosda ishlaydi.</p>
      <p>Ikkalasida ham quyi qatlam yuqori qatlamga <b>xizmat ko‘rsatadi</b>, ma’lumot esa inkapsulyatsiya orqali o‘tadi.</p>`,
      async run(ctx) {
        ctx.table('cmp', 'Taqqoslash', ['Mezon', 'OSI', 'TCP/IP']).rows([
          ['Qatlamlar', '7', '4'], ['Yaratilgan', 'ISO, 1984', 'DoD, 1970-y'], ['Yondashuv', 'nazariy → amaliy', 'amaliy → nazariy'],
          ['Transport', 'faqat ulanishli', 'TCP va UDP'], ['Qo‘llanishi', 'o‘qitish, tahlil', 'internet'],
        ]);
        await ctx.view([0, 6.2, 19], [0, 2.4, 0]);
        await ctx.route(['Yuboruvchi', 'SW', 'Qabul qiluvchi'], { color: 0x4aa3ff, label: 'HTTP so‘rov', sub: 'L7→L1 … L1→L7' });
        await ctx.route(['Qabul qiluvchi', 'SW', 'Yuboruvchi'], { color: 0x35e0a1, label: '200 OK' });
      },
    },
    {
      title: 'Xulosa',
      simple: 'Ekranda ikkala minora yuqoridan pastga va pastdan yuqoriga yonib o‘chyapti — bu xabarning to‘liq yo‘li. Asosiy fikr: yuborishda o‘raladi, qabul qilishda ochiladi.',
      text: `<ul><li>Qatlamli model murakkab vazifani oddiy qismlarga bo‘ladi va standartlashtiradi.</li><li><b>OSI</b>: 7 qatlam, PDU — ma’lumot, segment, paket, kadr, bit.</li><li><b>Inkapsulyatsiya</b> — sarlavha qo‘shish, <b>dekapsulyatsiya</b> — olib tashlash.</li><li><b>TCP/IP</b>: Ilova, Transport, Internet, Tarmoq interfeysi.</li></ul>`,
      async run(ctx) {
        await ctx.view([0, 6.2, 19], [0, 2.4, 0]);
        for (let L = 7; L >= 1; L--) { glow(ctx, ctx.s.A, L, true); await ctx.wait(0.15); }
        for (let L = 1; L <= 7; L++) { glow(ctx, ctx.s.B, L, true); await ctx.wait(0.15); }
        glow(ctx, ctx.s.A, 0); glow(ctx, ctx.s.B, 0);
      },
    },
  ],
};
