// 9-ma'ruza: Transport sathi — TCP, UDP, SCTP, QUIC
const C = { syn: 0xffb547, ack: 0x35e0a1, data: 0x4aa3ff, fin: 0xff6bd5, udp: 0xc38bff, bad: 0xff5d5d, quic: 0x39ffd2 };
const P = ['Mijoz', 'R1', 'Internet', 'Server'];
const RP = [...P].reverse();

function states(ctx) {
  const t = ctx.table('st', 'TCP holatlari (netstat)', ['Tomon', 'Soket', 'Holat'], '⇄');
  if (!t.size) t.rows([['Mijoz', '192.168.1.10:51000', 'CLOSED'], ['Server', '93.184.216.34:80', 'LISTEN']]);
  return {
    c: (s) => t.set(0, ['Mijoz', '192.168.1.10:51000', s]),
    s: (s) => t.set(1, ['Server', '93.184.216.34:80', s]),
  };
}

function cwndSvg(points, n) {
  // points: [[round, cwnd]], n — chizilgan nuqtalar soni
  const W = 340, H = 170, X = (r) => 28 + r * 14, Y = (c) => H - 22 - c * 6.2;
  const vis = points.slice(0, Math.max(1, n));
  const poly = vis.map(([r, c]) => `${X(r)},${Y(c)}`).join(' ');
  const last = vis[vis.length - 1];
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">
    <line x1="28" y1="${H - 22}" x2="${W - 6}" y2="${H - 22}" stroke="#3a4656"/><line x1="28" y1="8" x2="28" y2="${H - 22}" stroke="#3a4656"/>
    <line x1="28" y1="${Y(16)}" x2="${W - 6}" y2="${Y(16)}" stroke="#ffb547" stroke-dasharray="4 3" opacity=".7"/>
    <text x="${W - 8}" y="${Y(16) - 4}" fill="#ffb547" font-size="10" text-anchor="end">ssthresh = 16</text>
    <line x1="28" y1="${Y(12)}" x2="${W - 6}" y2="${Y(12)}" stroke="#ff6bd5" stroke-dasharray="2 3" opacity="${n > 13 ? 0.7 : 0}"/>
    <text x="${W - 8}" y="${Y(12) + 12}" fill="#ff6bd5" font-size="10" text-anchor="end" opacity="${n > 13 ? 1 : 0}">yangi ssthresh = 12</text>
    <polyline points="${poly}" fill="none" stroke="#4aa3ff" stroke-width="2.5"/>
    ${vis.map(([r, c]) => `<circle cx="${X(r)}" cy="${Y(c)}" r="2.6" fill="#4aa3ff"/>`).join('')}
    <circle cx="${X(last[0])}" cy="${Y(last[1])}" r="5" fill="#35e0a1"/>
    <text x="${W / 2}" y="${H - 6}" fill="#6b7c92" font-size="10" text-anchor="middle">RTT davralari →</text>
    <text x="10" y="14" fill="#6b7c92" font-size="10">cwnd</text>
  </svg><p style="margin:2px 0 0">Joriy cwnd: <b>${last[1]}</b> segment</p>`;
}

const CWND = (() => {
  const a = [];
  let c = 1, r = 0;
  while (c < 16) { a.push([r++, c]); c *= 2; }
  while (c < 24) { a.push([r++, c]); c += 1; }
  a.push([r++, 24]);
  a.push([r++, 12]); // 3 dup ACK → yarmiga (TCP Reno)
  for (let i = 0; i < 5; i++) a.push([r++, 13 + i]);
  return a;
})();

export default {
  kind: 'lecture',
  num: 9,
  title: 'Transport sathi: TCP, UDP, SCTP, QUIC',
  subtitle: 'Portlar va soketlar, uch bosqichli qo‘l siqish, ishonchli uzatish, tiqilishni boshqarish',
  tags: ['TCP', 'UDP', 'Portlar', '3-way handshake', 'cwnd', 'QUIC'],
  intro: {
    goal: 'Ma’lumot kompyuterga yetib kelgach, aynan kerakli dasturga (brauzer, messenjer…) qanday yetkazilishini va yo‘qolib qolmasligi qanday ta’minlanishini ko‘ramiz.',
    analogy: 'IP manzil — ko‘p qavatli uyning manzili bo‘lsa, port — xonadon raqami. TCP — imzo bilan topshiriladigan buyurtma xat: yetib kelganini tasdiqlaydi, yo‘qolsa qayta yuboradi. UDP — oddiy reklama varaqasi: tez tarqatiladi, yetib keldimi — hech kim tekshirmaydi.',
    learn: ['Port nima va bitta kompyuterda ko‘p dastur qanday birga ishlaydi', 'TCP ulanishi qanday “qo‘l siqish” bilan boshlanadi va yopiladi', 'Yo‘qolgan ma’lumot qanday qayta yuboriladi', 'UDP qachon TCP’dan yaxshiroq'],
  },

  setup(ctx) {
    ctx.dev('pc', 'Mijoz', [-10, 2], { ip: '192.168.1.10', prefix: 24 });
    ctx.dev('router', 'R1', [-4, -1.5], { role: 'NAT' });
    ctx.dev('cloud', 'Internet', [2.5, -3.5]);
    ctx.dev('server', 'Server', [9, 1], { ip: '93.184.216.34', role: 'Web :80' });
    ctx.link('Mijoz', 'R1');
    ctx.link('R1', 'Internet', { type: 'fiber' });
    ctx.link('Internet', 'Server', { type: 'fiber' });
    ctx.s.sockC = ctx.label('soket <b>192.168.1.10:51000</b>', [-10, 4.1, 2], 'lbl float');
    ctx.s.sockS = ctx.label('soket <b>93.184.216.34:80</b>', [9, 4.0, 1], 'lbl float');
    ctx.view([-0.5, 10, 16], [-0.5, 0.8, 0]);
    ctx.legend([
      { color: '#ffb547', text: 'SYN' }, { color: '#35e0a1', text: 'ACK' }, { color: '#4aa3ff', text: 'Ma’lumot (TCP)' },
      { color: '#ff6bd5', text: 'FIN' }, { color: '#c38bff', text: 'UDP' }, { color: '#39ffd2', text: 'QUIC' },
    ]);
  },

  steps: [
    {
      title: 'Transport sathi: portlar va soketlar',
      simple: 'Kompyuterda bir vaqtda brauzer, Telegram, musiqa ishlaydi. Kelgan ma’lumot qaysi dasturga tegishli ekanini port raqami aytadi — uy manzilidagi xonadon raqami kabi. Masalan, veb-sayt — 80 yoki 443-“xonadon”.',
      text: `<p>Tarmoq sathi paketni <b>kompyuterga</b> yetkazadi, transport sathi esa — <b>dasturga (jarayonga)</b>. Buning uchun <b>port</b> raqamlari (0–65535) ishlatiladi.</p>
      <p><b>Soket</b> = IP manzil + port. TCP ulanish 4 ta qiymat bilan aniqlanadi: manba IP:port va manzil IP:port. Ma’lumot birligi — <b>segment</b> (TCP) yoki <b>datagramma</b> (UDP).</p>`,
      async run(ctx) {
        ctx.table('ports', 'Mashhur portlar', ['Port', 'Protokol', 'Transport'], '#').rows([
          ['20/21', 'FTP', 'TCP'], ['22', 'SSH', 'TCP'], ['25', 'SMTP', 'TCP'], ['53', 'DNS', 'UDP / TCP'],
          ['67/68', 'DHCP', 'UDP'], ['80', 'HTTP', 'TCP'], ['443', 'HTTPS / HTTP/3', 'TCP / UDP'],
        ]);
        await ctx.view([-0.5, 10, 16], [-0.5, 0.8, 0], 1.2);
        await ctx.route(P, { color: C.data, label: '51000 → 80', sub: 'segment', shape: 'seg', hopDelay: 0.03 });
      },
    },
    {
      title: 'TCP: uch bosqichli qo‘l siqish (3-way handshake)',
      simple: 'Telefon qilganda: “Allo?” — “Allo, eshitaman!” — “Yaxshi, gapiraman”. TCP ham ma’lumot yuborishdan oldin xuddi shunday 3 ta xabar almashadi: SYN → SYN-ACK → ACK. Ekranda shu uch xabarni ko‘ryapsiz.',
      text: `<p>TCP — <b>ulanishga asoslangan</b> protokol. Ma’lumot yuborishdan oldin tomonlar ketma-ketlik raqamlarini (<b>seq</b>) kelishib oladi:</p>
      <p><b>SYN</b> (seq=100) → <b>SYN-ACK</b> (seq=300, ack=101) → <b>ACK</b> (ack=301). Shundan keyin ulanish <span class="hl">ESTABLISHED</span> holatiga o‘tadi.</p>`,
      async run(ctx) {
        const s = states(ctx);
        ctx.note('hdr', 'TCP sarlavhasi (20 bayt)', `<div class="kv"><span>Source port</span><span>51000</span><span>Dest. port</span><span>80</span><span>Sequence №</span><span>100</span><span>Ack №</span><span>0</span><span>Flags</span><span>SYN</span><span>Window</span><span>65535</span><span>Checksum</span><span>0x3f2a</span><span>Options</span><span>MSS 1460, SACK</span></div>`, '⧉');
        await ctx.view([-0.5, 10, 16], [-0.5, 0.8, 0]);
        s.c('SYN_SENT');
        await ctx.route(P, { color: C.syn, label: 'SYN', sub: 'seq=100', hopDelay: 0.03 });
        s.s('SYN_RCVD');
        await ctx.route(RP, { color: C.syn, label: 'SYN-ACK', sub: 'seq=300 ack=101', hopDelay: 0.03 });
        s.c('ESTABLISHED');
        await ctx.route(P, { color: C.ack, label: 'ACK', sub: 'ack=301', hopDelay: 0.03 });
        s.s('ESTABLISHED');
        ctx.caption('Ulanish o‘rnatildi — buning uchun bir marta borib-kelish vaqti (1 RTT) ketdi', 'ok');
      },
    },
    {
      title: 'Ma’lumot uzatish va tasdiqlash (ACK)',
      simple: 'Katta fayl bo‘laklarga bo‘linib, har biriga tartib raqami (seq) yoziladi. Qabul qiluvchi “Shu joygacha hammasini oldim” deb tasdiq (ACK) qaytaradi — kitob sahifalarini raqamlab yuborib, “30-betgacha keldi” deyilgandek.',
      text: `<p>Har bir segment <b>seq</b> raqamiga ega; qabul qiluvchi <b>kumulyativ ACK</b> qaytaradi — “keyingi kutilayotgan bayt”. Masalan, 3 ta 1000 baytli segmentdan keyin <b>ack=3101</b>.</p>
      <p>Yuboruvchi ACK kelmaguncha nusxani buferda saqlaydi.</p>`,
      async run(ctx) {
        states(ctx);
        await ctx.view([-0.5, 10, 16], [-0.5, 0.8, 0]);
        await Promise.all([0, 1, 2].map((i) => ctx.wait(i * 0.45).then(() => ctx.route(P, { color: C.data, label: `seq=${101 + i * 1000}`, sub: '1000 B', shape: 'seg', hopDelay: 0.03 }))));
        await ctx.route(RP, { color: C.ack, label: 'ACK', sub: 'ack=3101', hopDelay: 0.03 });
        ctx.caption('Server 3000 baytni qabul qilganini tasdiqladi', 'ok');
      },
    },
    {
      title: 'Segment yo‘qolishi va qayta uzatish',
      simple: 'Ekranda bitta bo‘lak yo‘lda yo‘qolib qoldi (portladi). Yuboruvchi tasdiq kutadi, kelmasa — taymer tugagach o‘sha bo‘lakni qaytadan yuboradi. Buyurtma pochta yetib bormasa, qayta jo‘natilgandek. Natijada hech narsa yo‘qolmaydi.',
      text: `<p>Tarmoqda segment yo‘qolishi mumkin (tiqilish, xato). Yuboruvchi <b>RTO taymerini</b> ishga tushiradi; ACK kelmasa, segment <b>qayta uzatiladi</b>. Tezkor usul — <b>3 ta takroriy ACK</b> (fast retransmit).</p>
      <p>Aynan shu mexanizm TCP ni <b>ishonchli</b> qiladi.</p>`,
      async run(ctx) {
        states(ctx);
        await ctx.view([-0.5, 10, 16], [-0.5, 0.8, 0]);
        ctx.caption('seq=3101 yo‘lda yo‘qoldi…', 'warn');
        await ctx.route(['Mijoz', 'R1', 'Internet'], { color: C.data, label: 'seq=3101', shape: 'seg', stopAt: 0.5, drop: true, hopDelay: 0.03 });
        const tm = ctx.label('RTO', [-10, 5.1, 2], 'lbl big');
        for (let i = 3; i > 0; i--) { tm.set(`⏱ RTO: <b>${i * 200} ms</b>`); await ctx.wait(0.45); }
        tm.set('⏱ Timeout! qayta uzatish');
        ctx.caption('Taymer tugadi — segment qayta yuboriladi');
        await ctx.route(P, { color: C.data, label: 'seq=3101', sub: 'qayta', shape: 'seg', hopDelay: 0.03 });
        tm.remove();
        await ctx.route(RP, { color: C.ack, label: 'ACK', sub: 'ack=4101', hopDelay: 0.03 });
        ctx.caption('Ma’lumot yo‘qolmadi ✓', 'ok');
      },
    },
    {
      title: 'Ulanishni yopish: FIN / ACK',
      simple: 'Suhbat oxirida: “Mening gapim tugadi” — “Tushundim”, keyin ikkinchi tomon ham: “Meniki ham tugadi” — “Xayr”. TCP ulanishni shunday 4 ta xabar bilan odobli yopadi.',
      text: `<p>TCP ulanish ikki tomonlama yopiladi — <b>4 bosqich</b>: FIN → ACK → FIN → ACK. Yopishni boshlagan tomon <b>TIME_WAIT</b> holatida 2×MSL kutadi — kechikkan segmentlar yangi ulanishga aralashmasligi uchun.</p>`,
      async run(ctx) {
        const s = states(ctx);
        await ctx.view([-0.5, 10, 16], [-0.5, 0.8, 0]);
        s.c('FIN_WAIT_1');
        await ctx.route(P, { color: C.fin, label: 'FIN', hopDelay: 0.03 });
        s.s('CLOSE_WAIT');
        await ctx.route(RP, { color: C.ack, label: 'ACK', hopDelay: 0.03 });
        s.c('FIN_WAIT_2');
        s.s('LAST_ACK');
        await ctx.route(RP, { color: C.fin, label: 'FIN', hopDelay: 0.03 });
        s.c('TIME_WAIT');
        await ctx.route(P, { color: C.ack, label: 'ACK', hopDelay: 0.03 });
        s.s('CLOSED');
        await ctx.wait(0.8);
        s.c('CLOSED');
        ctx.caption('Ulanish yopildi', 'ok');
      },
    },
    {
      title: 'UDP: tez, lekin kafolatsiz',
      simple: 'UDP salomlashmaydi va tasdiq so‘ramaydi — shunchaki yuboradi, shuning uchun tez. Video qo‘ng‘iroqda bitta kadr yo‘qolsa, uni qayta yuborishning ma’nosi yo‘q — rasm biroz “sakraydi”, xolos. Ekranda ba’zi paketlar yo‘qolsa ham oqim davom etayotganini ko‘ryapsiz.',
      text: `<p><b>UDP</b> ulanish o‘rnatmaydi, tasdiq va qayta uzatish yo‘q. Sarlavhasi atigi <b>8 bayt</b>. Shuning uchun u tez — DNS, VoIP, video striming, onlayn o‘yinlar uchun qulay.</p>
      <p>Video oqimda bir-ikki paket yo‘qolsa, qayta yuborilmaydi — tasvirda kichik nuqson bo‘ladi, lekin kechikish oshmaydi.</p>`,
      async run(ctx) {
        await ctx.view([-0.5, 10, 16], [-0.5, 0.8, 0]);
        ctx.caption('DNS so‘rovi: bitta datagramma — bitta javob (UDP 53)');
        await ctx.route(P, { color: C.udp, label: 'DNS ?', sub: 'UDP 53', hopDelay: 0.03 });
        await ctx.route(RP, { color: C.udp, label: 'DNS A', sub: '93.184.216.34', hopDelay: 0.03 });
        ctx.caption('Video oqim (UDP/RTP): yo‘qolgan paketlar qayta yuborilmaydi', 'warn');
        await Promise.all([0, 1, 2, 3, 4, 5].map((i) => ctx.wait(i * 0.3).then(() => {
          const lost = i === 2 || i === 4;
          return ctx.route(lost ? ['Server', 'Internet'] : RP, { color: C.udp, label: `RTP #${i + 1}`, shape: 'bit', drop: lost, stopAt: lost ? 0.5 : undefined, hopDelay: 0.02 });
        })));
        ctx.table('cmp', 'TCP va UDP', ['Xususiyat', 'TCP', 'UDP'], '⚖').rows([
          ['Ulanish', 'bor (handshake)', 'yo‘q'], ['Ishonchlilik', 'ACK, qayta uzatish', 'yo‘q'], ['Tartib', 'kafolatlangan', 'kafolatsiz'],
          ['Oqim/tiqilish nazorati', 'bor', 'yo‘q'], ['Sarlavha', '20–60 B', '8 B'], ['Misol', 'HTTP, SSH, SMTP', 'DNS, VoIP, video'],
        ]);
      },
    },
    {
      title: 'Tiqilishni boshqarish: cwnd',
      simple: 'Yangi yo‘lda haydovchi avval sekin yuradi, yo‘l bo‘sh bo‘lsa tezlikni oshiradi, tirbandlik ko‘rsa — keskin sekinlashadi. TCP ham shunday: bir yo‘la yuboradigan paketlar sonini 1, 2, 4, 8… deb oshiradi, paket yo‘qolsa — yarmiga tushiradi. Grafikda shu “arra” shaklini ko‘ryapsiz.',
      text: `<p>TCP tarmoqni ortiqcha yuklamaslik uchun <b>tiqilish oynasi (cwnd)</b>dan foydalanadi. <b>Slow start</b>: har RTT da cwnd ikki baravar oshadi (1, 2, 4, 8…) — <b>ssthresh</b> gacha. Keyin <b>congestion avoidance</b>: +1 segment/RTT.</p>
      <p>Yo‘qotish aniqlansa (3 dup ACK), TCP Reno cwnd ni <b>yarmiga</b> kamaytiradi — <b>AIMD</b>.</p>`,
      async run(ctx) {
        const el = ctx.note('cwnd', 'cwnd grafigi (TCP Reno)', cwndSvg(CWND, 1), '📈');
        await ctx.view([-0.5, 10, 16], [-0.5, 0.8, 0]);
        for (const n of [1, 2, 4, 8]) {
          ctx.caption(`Sekin boshlash: endi bir yo‘la <b>${n}</b> ta segment yuboriladi (cwnd = ${n})`);
          el.innerHTML = cwndSvg(CWND, Math.log2(n) + 1);
          await Promise.all(Array.from({ length: Math.min(n, 6) }, (_, i) => ctx.wait(i * 0.12).then(() => ctx.route(['Mijoz', 'R1', 'Internet'], { color: C.data, shape: 'bit', hopDelay: 0.01, dur: 0.8, pulse: false }))));
        }
        ctx.caption('Chegaraga (ssthresh) yetdi → endi asta-sekin oshadi; paket yo‘qolsa — tezlik yarmiga tushadi');
        await ctx.tween(3, (k) => { el.innerHTML = cwndSvg(CWND, Math.round(5 + k * (CWND.length - 5))); }, (k) => k);
        ctx.caption('Qoida: sekin oshir, muammo bo‘lsa — keskin kamaytir (AIMD)', 'ok');
      },
    },
    {
      title: 'SCTP va QUIC',
      simple: 'QUIC — yangi, tezroq protokol: salomlashish va shifrlashni bitta qadamda bajaradi, qayta ulanganda esa umuman kutmasdan birinchi xabarning o‘zida so‘rov yuboradi. YouTube va Google xizmatlari shundan foydalanadi.',
      text: `<p><b>SCTP</b> — ko‘p oqimli (multi-streaming) va ko‘p manzilli (multi-homing) transport protokoli; telekom signalizatsiyasida (SIGTRAN) ishlatiladi, 4 bosqichli cookie handshake bilan.</p>
      <p><b>QUIC</b> (HTTP/3 asosi) — <b>UDP</b> ustida ishlaydi, TLS 1.3 ichiga qurilgan. Ulanish va shifrlash <b>1 RTT</b> da, qayta ulanishda esa <b>0-RTT</b>. TCP+TLS 1.2 uchun 3 RTT kerak edi.</p>`,
      async run(ctx) {
        await ctx.view([-0.5, 10, 16], [-0.5, 0.8, 0]);
        const rtt = ctx.label('RTT: 0', [-0.5, 4.8, 0], 'lbl big');
        ctx.caption('QUIC: salomlashish va shifrlash kalitlari bitta xabarda (Initial)');
        await ctx.route(P, { color: C.quic, label: 'QUIC Initial', sub: 'ClientHello', hopDelay: 0.03 });
        await ctx.route(RP, { color: C.quic, label: 'Handshake', sub: 'ServerHello + sertifikat', hopDelay: 0.03 });
        rtt.set('QUIC: <b>1 RTT</b> · TCP+TLS1.2: 3 RTT');
        ctx.caption('Birinchi RTT dan keyin shifrlangan HTTP/3 so‘rov');
        await ctx.route(P, { color: C.quic, label: 'HTTP/3 GET 🔒', hopDelay: 0.03 });
        ctx.caption('Qayta ulanishda 0-RTT: so‘rov birinchi paketning o‘zida', 'ok');
        await ctx.route(P, { color: C.quic, label: '0-RTT GET 🔒', hopDelay: 0.03 });
        rtt.set('QUIC qayta ulanish: <b>0 RTT</b>');
        await ctx.wait(1);
      },
    },
    {
      title: 'Xulosa',
      simple: 'Port — dastur “xonadon raqami”. TCP — ishonchli, tasdiqli, lekin biroz sekinroq (veb, pochta, fayllar). UDP — tez, lekin kafolatsiz (video, ovoz, o‘yinlar). QUIC — ikkalasining yaxshi tomonlarini birlashtiradi.',
      text: `<ul><li>Transport sathi — jarayonlar orasidagi <b>end-to-end</b> aloqa; portlar va soketlar orqali multiplekslash.</li><li><b>TCP</b>: handshake, seq/ack, qayta uzatish, oqim (rwnd) va tiqilish (cwnd) nazorati.</li><li><b>UDP</b>: tez, oddiy, kafolatsiz.</li><li><b>SCTP</b> va <b>QUIC</b> — zamonaviy alternativalar.</li></ul>`,
      async run(ctx) {
        ctx.table('all', 'Transport protokollari', ['Protokol', 'Ulanish', 'Ishonchli', 'Xususiyat'], '⚖').rows([
          ['TCP', 'ha', 'ha', 'bayt oqimi'], ['UDP', 'yo‘q', 'yo‘q', 'datagramma'], ['SCTP', 'ha', 'ha', 'multi-stream, multi-home'], ['QUIC', 'ha (UDP ustida)', 'ha', 'TLS 1.3, 0-RTT'],
        ]);
        await ctx.view([-0.5, 11, 18], [-0.5, 0.8, 0], 1.4);
        await ctx.route(P, { color: C.data, label: 'TCP', shape: 'seg', hopDelay: 0.03 });
      },
    },
  ],
};
