// 7-ma'ruza: Tarmoq sathi — IP, ICMP, ARP, DHCP, NAT
const C = { dhcp: 0xc38bff, arp: 0xffb547, icmp: 0x4aa3ff, reply: 0x35e0a1, nat: 0xff6bd5, ttl: 0xff5d5d };

export default {
  kind: 'lecture',
  num: 7,
  title: 'Tarmoq protokollari. Tarmoq sathi',
  subtitle: 'IPv4 sarlavhasi, DHCP, ARP, ICMP (ping, traceroute) va NAT jonli ko‘rinishda',
  tags: ['IPv4', 'DHCP', 'ARP', 'ICMP', 'NAT', 'TTL'],
  intro: {
    goal: 'Kompyuter Internetga ulanib, boshqa kompyuterga xabar yuborguncha “sahna ortida” nimalar bo‘lishini qadamma-qadam ko‘ramiz.',
    analogy: 'Tarmoq — bu pochta tizimi. Kompyuter — uy, IP manzil — uy manzili, router — pochta saralash markazi, paket — konvertdagi xat.',
    learn: ['Kompyuter IP manzilni qayerdan oladi (DHCP)', 'Qo‘shni kompyuterni qanday topadi (ARP)', '“Aloqa bormi?” deb qanday tekshiriladi (ping)', 'Uy tarmog‘idan Internetga qanday chiqiladi (shlyuz va NAT)'],
  },

  setup(ctx) {
    ctx.dev('pc', 'PC-A', [-8, 5], { mac: '00:1A:2B:AA:00:01' });
    ctx.dev('pc', 'PC-B', [-2, 7.5], { ip: '192.168.1.20', prefix: 24, mac: '00:1A:2B:BB:00:02', gw: '192.168.1.1' });
    ctx.dev('switch', 'SW1', [-4.5, 0.5]);
    ctx.dev('router', 'R1', [2.5, -1.5], { ip: '192.168.1.1', info: { 'G0/1': '203.0.113.5' }, mac: '00:1A:2B:RR:00:01', role: 'Shlyuz · DHCP · NAT' });
    ctx.dev('cloud', 'Internet', [9, -5]);
    ctx.dev('server', 'Web-Server', [13, 2], { ip: '8.8.8.8', role: 'Tashqi server' });
    ctx.link('PC-A', 'SW1');
    ctx.link('PC-B', 'SW1');
    ctx.link('SW1', 'R1', { label: '192.168.1.0/24' });
    ctx.link('R1', 'Internet', { type: 'serial', label: '203.0.113.4/30' });
    ctx.link('Internet', 'Web-Server', { type: 'fiber' });
    ctx.view([1, 9, 15], [2, 0.5, 0]);
    ctx.legend([
      { color: '#c38bff', text: 'DHCP' }, { color: '#ffb547', text: 'ARP' },
      { color: '#4aa3ff', text: 'ICMP so‘rov' }, { color: '#35e0a1', text: 'ICMP javob' }, { color: '#ff6bd5', text: 'NAT' },
    ]);
  },

  steps: [
    {
      title: 'Tarmoq sathining vazifasi',
      simple: 'Tarmoq sathi — pochtachi. Uning ishi: xatni (paketni) manzil bo‘yicha boshqa shahar yoki mahallaga to‘g‘ri yetkazish. Konvert ustida “kimdan” va “kimga” yozilgan — bu IP sarlavhasi (o‘ngdagi jadval).',
      text: `<p>OSI modelining <b>3-sathi</b> paketlarni <b>turli tarmoqlar orasida</b> yetkazadi. Asosiy vazifalari: <span class="hl">mantiqiy manzillash (IP)</span>, <span class="hl">marshrutlash</span>, fragmentatsiya. Ma’lumot birligi — <b>paket</b>.</p>
      <p>Bizning tarmoq: ikki kompyuter, kommutator, marshrutizator (R1) va Internetdagi server. PC-A hali IP manzilga ega emas.</p>`,
      async run(ctx) {
        ctx.note('ipv4', 'IPv4 sarlavhasi (20 bayt)', `
          <div class="kv">
            <span>Version</span><span>4</span><span>IHL</span><span>5 (20 B)</span><span>ToS / DSCP</span><span>0x00</span>
            <span>Total Length</span><span>84</span><span>Identification</span><span>0x1c46</span><span>Flags / Offset</span><span>DF / 0</span>
            <span>TTL</span><span>64</span><span>Protocol</span><span>1 (ICMP) · 6 (TCP) · 17 (UDP)</span><span>Checksum</span><span>0xb1e6</span>
            <span>Source IP</span><span>192.168.1.10</span><span>Destination IP</span><span>8.8.8.8</span>
          </div>`, '⧉');
        await ctx.view([1, 9, 15], [2, 0.5, 0], 1.5);
      },
    },
    {
      title: 'DHCP: manzilni avtomatik olish (DORA)',
      simple: 'Mehmonxonaga keldingiz, lekin xonangiz yo‘q. Zalga qarab “Resepshn qayerda?” deb baqirasiz (Discover). Resepshn: “10-xona bo‘sh” (Offer). Siz: “Mayli, 10-xonani olaman” (Request). Resepshn kalitni beradi (Ack). Endi kompyuterning “xona raqami” — IP manzili bor.',
      text: `<p>PC-A yoqildi, lekin IP manzili yo‘q. U <b>DHCP</b> (UDP 67/68) orqali so‘raydi — 4 bosqich: <b>D</b>iscover → <b>O</b>ffer → <b>R</b>equest → <b>A</b>ck.</p>
      <p>Discover va Request — <span class="hl">broadcast</span> (255.255.255.255): kommutator ularni barcha portlarga tarqatadi.</p>`,
      async run(ctx) {
        const { d } = ctx;
        const t = ctx.table('dhcp', 'R1 — DHCP bindings', ['IP manzil', 'MAC', 'Muddat']);
        await ctx.focus('SW1', 13, 7);
        ctx.caption('1️⃣ DHCP <b>Discover</b>: “Tarmoqda DHCP server bormi?”');
        await ctx.send('PC-A', 'SW1', { color: C.dhcp, label: 'DISCOVER', sub: '0.0.0.0 → 255.255.255.255' });
        await ctx.flood('SW1', { color: C.dhcp, label: 'DISCOVER' }, ['PC-A']);
        d['PC-B'].badge('e’tiborsiz', '#6b7c92');
        ctx.caption('2️⃣ DHCP <b>Offer</b>: R1 bo‘sh manzil taklif qiladi — 192.168.1.10');
        await ctx.route(['R1', 'SW1', 'PC-A'], { color: C.dhcp, label: 'OFFER', sub: '192.168.1.10/24' });
        ctx.caption('3️⃣ DHCP <b>Request</b>: “Men 192.168.1.10 ni olaman”');
        await ctx.send('PC-A', 'SW1', { color: C.dhcp, label: 'REQUEST', sub: 'broadcast' });
        await ctx.flood('SW1', { color: C.dhcp, label: 'REQUEST' }, ['PC-A']);
        ctx.caption('4️⃣ DHCP <b>Ack</b>: server tasdiqlaydi — manzil, maska, shlyuz, DNS');
        await ctx.route(['R1', 'SW1', 'PC-A'], { color: C.dhcp, label: 'ACK', sub: 'GW 192.168.1.1 · DNS 8.8.8.8' });
        d['PC-B'].clearBadges();
        d['PC-A'].set({ ip: '192.168.1.10', prefix: 24, gw: '192.168.1.1', dns: '8.8.8.8' });
        d['PC-A'].badge('DHCP ✓', '#c38bff');
        t.add(['192.168.1.10', '00:1A:2B:AA:00:01', '24 soat']);
        ctx.caption('PC-A endi <b>192.168.1.10/24</b> manzilga ega', 'ok');
      },
    },
    {
      title: 'ARP: IP → MAC manzilni aniqlash',
      simple: 'Sinfda o‘qituvchi “Alisher kim?” deb so‘raydi — hamma eshitadi, lekin faqat Alisher qo‘l ko‘taradi. Kompyuter ham shunday: IP manzilni biladi, lekin aynan qaysi qurilma ekanini (MAC) bilmaydi, shuning uchun hammadan so‘raydi.',
      text: `<p>PC-A PC-B ga (192.168.1.20) paket yubormoqchi. Kadr hosil qilish uchun unga PC-B ning <b>MAC manzili</b> kerak. <b>ARP so‘rovi</b> broadcast tarzida yuboriladi: “192.168.1.20 kimda?”.</p>
      <p>Faqat egasi — PC-B — <b>unicast</b> javob qaytaradi. Natija ARP keshida saqlanadi.</p>`,
      async run(ctx) {
        const { d } = ctx;
        const arp = ctx.table('arp', 'PC-A — ARP keshi (arp -a)', ['IP manzil', 'MAC manzil', 'Turi'], '⇄');
        await ctx.focus('SW1', 12, 6);
        ctx.caption('ARP Request: “<b>192.168.1.20</b> kimda? MAC manzilingizni ayting” → FF:FF:FF:FF:FF:FF');
        await ctx.send('PC-A', 'SW1', { color: C.arp, label: 'ARP ?', sub: 'who-has 192.168.1.20', shape: 'frame' });
        await ctx.flood('SW1', { color: C.arp, label: 'ARP ?', shape: 'frame' }, ['PC-A']);
        d['R1'].badge('men emas', '#6b7c92');
        ctx.caption('ARP Reply: “192.168.1.20 — bu men, MAC: <b>00:1A:2B:BB:00:02</b>”');
        await ctx.route(['PC-B', 'SW1', 'PC-A'], { color: C.reply, label: 'ARP ✓', sub: 'is-at 00:1A:2B:BB:00:02', shape: 'frame' });
        d['R1'].clearBadges();
        arp.add(['192.168.1.20', '00:1A:2B:BB:00:02', 'dynamic']);
        ctx.caption('ARP keshi yangilandi — endi kadr yuborish mumkin', 'ok');
      },
    },
    {
      title: 'ICMP: ping buyrug‘i',
      simple: 'Ping — telefonda “Allo, eshityapsizmi?” deyish. Javob kelsa — aloqa bor, va javob qancha tez kelganini ham bilamiz (ms — millisekund).',
      text: `<p><b>ICMP</b> — tarmoq holatini tekshirish va xatolarni xabar qilish protokoli. <code>ping</code> <b>Echo Request</b> (tur 8) yuboradi va <b>Echo Reply</b> (tur 0) kutadi.</p>
      <p>Natijada javob vaqti (RTT) va TTL ko‘rinadi.</p>`,
      async run(ctx) {
        const { d } = ctx;
        ctx.table('arp', 'PC-A — ARP keshi (arp -a)', ['IP manzil', 'MAC manzil', 'Turi'], '⇄');
        const term = ctx.term('pca', 'PC-A — Command Prompt');
        await ctx.focus('SW1', 12, 6);
        await term.cmd('C:\\>', 'ping 192.168.1.20', 'Pinging 192.168.1.20 with 32 bytes of data:');
        const lines = [];
        for (let i = 0; i < 3; i++) {
          await ctx.route(['PC-A', 'SW1', 'PC-B'], { color: C.icmp, label: 'Echo Req', sub: `seq=${i + 1}`, hopDelay: 0.02 });
          await ctx.route(['PC-B', 'SW1', 'PC-A'], { color: C.reply, label: 'Echo Reply', sub: 'TTL=128', hopDelay: 0.02 });
          const l = `Reply from 192.168.1.20: bytes=32 time<1ms TTL=128`;
          term.out(l, 'ok');
          lines.push(l);
          d['PC-A'].screen.term(['C:\\> ping 192.168.1.20', ...lines]);
        }
        term.out('Packets: Sent = 3, Received = 3, Lost = 0 (0% loss)', 'info');
        ctx.caption('Ping muvaffaqiyatli: 0% yo‘qotish', 'ok');
      },
    },
    {
      title: 'Boshqa tarmoqqa: shlyuz va marshrutlash',
      simple: 'Xat boshqa shaharga ketayotgan bo‘lsa, uni o‘zingiz olib bormaysiz — mahalladagi pochta bo‘limiga (shlyuzga, R1 ga) topshirasiz. Pochta bo‘limi esa xatni keyingi bo‘limga uzatadi. Har bir bo‘limdan o‘tganda xatga “1 bekat o‘tdi” belgisi qo‘yiladi (TTL kamayadi).',
      text: `<p>Endi PC-A <b>8.8.8.8</b> ga murojaat qiladi. PC-A maskani qo‘llaydi: 8.8.8.8 <b>o‘z tarmog‘ida emas</b> (192.168.1.0/24). Shuning uchun paket <b>standart shlyuz</b> — R1 ga (192.168.1.1) yuboriladi.</p>
      <p>Kadrning MAC manzili — R1 niki, lekin IP manzil — oxirgi qabul qiluvchiniki. Har bir marshrutizator <b>TTL</b> ni 1 ga kamaytiradi.</p>`,
      async run(ctx) {
        const arp = ctx.table('arp', 'PC-A — ARP keshi (arp -a)', ['IP manzil', 'MAC manzil', 'Turi'], '⇄');
        await ctx.view([4, 13, 18], [3, 0.5, 0]);
        ctx.caption('192.168.1.10 AND 255.255.255.0 ≠ 8.8.8.8 AND 255.255.255.0 → <b>shlyuzga</b>');
        await ctx.wait(1.2);
        ctx.caption('Avval shlyuzning MAC manzili: ARP 192.168.1.1');
        await ctx.send('PC-A', 'SW1', { color: C.arp, label: 'ARP ?', sub: 'who-has 192.168.1.1', shape: 'frame' });
        await ctx.flood('SW1', { color: C.arp, label: 'ARP ?', shape: 'frame' }, ['PC-A']);
        await ctx.route(['R1', 'SW1', 'PC-A'], { color: C.reply, label: 'ARP ✓', shape: 'frame' });
        arp.add(['192.168.1.1', '00:1A:2B:RR:00:01', 'dynamic']);
        ctx.caption('Paket: <b>src 192.168.1.10 → dst 8.8.8.8</b>, TTL 128');
        await ctx.route(['PC-A', 'SW1', 'R1'], { color: C.icmp, label: 'TTL 128', sub: '192.168.1.10 → 8.8.8.8' });
        ctx.caption('R1 marshrut jadvaliga qaraydi: 0.0.0.0/0 → Serial (Internet). TTL 128 → 127');
        await ctx.wait(1.0);
      },
    },
    {
      title: 'NAT: xususiy manzilni ommaviyga almashtirish',
      simple: 'Ofisda 50 kishi ishlaydi, lekin tashqariga hammasi bitta umumiy raqamdan qo‘ng‘iroq qiladi. Kotiba kim qo‘ng‘iroq qilganini daftarga yozib qo‘yadi va javob kelganda aynan o‘sha xodimga ulaydi. Router (R1) ana shu kotiba vazifasini bajaradi.',
      text: `<p>192.168.x.x — <b>xususiy (private)</b> manzil, u Internetda marshrutlanmaydi. R1 da <b>NAT/PAT</b> ishlaydi: chiquvchi paketning manba manzilini <b>203.0.113.5</b> ga almashtiradi va port bo‘yicha jadvalda eslab qoladi.</p>
      <p>Javob kelganda R1 jadvalga qarab manzilni teskari tiklaydi.</p>`,
      async run(ctx) {
        const nat = ctx.table('nat', 'R1 — NAT jadvali (show ip nat translations)', ['Ichki lokal', 'Ichki global', 'Tashqi'], '⇆');
        await ctx.view([6, 12, 17], [6, 0.5, -1]);
        ctx.caption('R1: src <b>192.168.1.10</b> → <b>203.0.113.5</b>');
        const pkt = ctx.packet({ color: C.nat, label: '192.168.1.10', sub: '→ 8.8.8.8' });
        await ctx.send('SW1', 'R1', { packet: pkt, keep: true, color: C.nat });
        await ctx.wait(0.4);
        pkt.setLabel('203.0.113.5:1025', '→ 8.8.8.8');
        nat.add(['192.168.1.10:1025', '203.0.113.5:1025', '8.8.8.8:0']);
        ctx.d['R1'].pulse(C.nat, 2);
        await ctx.wait(0.6);
        await ctx.route(['R1', 'Internet', 'Web-Server'], { packet: pkt, keep: true, color: C.nat });
        pkt.remove();
        ctx.caption('Javob 203.0.113.5 ga qaytadi → NAT orqali 192.168.1.10 ga');
        const back = ctx.packet({ color: C.reply, label: '8.8.8.8 → 203.0.113.5' });
        await ctx.route(['Web-Server', 'Internet', 'R1'], { packet: back, keep: true });
        nat.flash(0);
        back.setLabel('8.8.8.8 → 192.168.1.10');
        await ctx.wait(0.5);
        await ctx.route(['R1', 'SW1', 'PC-A'], { packet: back, keep: true });
        back.remove();
        ctx.caption('NAT bitta ommaviy manzil ortida ko‘plab qurilmalarni yashiradi', 'ok');
      },
    },
    {
      title: 'Traceroute: TTL yordamida yo‘lni aniqlash',
      simple: 'Do‘stingiz uyiga qaysi ko‘chalardan o‘tib borishni bilmoqchisiz. Birinchi xatga “1 bekatdan keyin qaytar”, ikkinchisiga “2 bekatdan keyin qaytar” deb yozasiz. Har biri qaytib kelganda qaysi bekatda to‘xtaganini aytadi — shunday qilib butun yo‘l xaritasi chiqadi.',
      text: `<p><code>tracert</code> paketlarni <b>TTL=1, 2, 3…</b> bilan yuboradi. TTL 0 ga yetgan marshrutizator paketni tashlaydi va <b>ICMP Time Exceeded</b> (tur 11) qaytaradi — shu orqali yo‘ldagi har bir sakrash (hop) aniqlanadi.</p>`,
      async run(ctx) {
        const term = ctx.term('pca', 'PC-A — Command Prompt');
        await ctx.view([4, 13, 19], [3, 0.5, 0]);
        await term.cmd('C:\\>', 'tracert 8.8.8.8', 'Tracing route to 8.8.8.8 over a maximum of 30 hops:');
        ctx.caption('TTL = 1 → R1 da 0 bo‘ladi');
        await ctx.route(['PC-A', 'SW1', 'R1'], { color: C.ttl, label: 'TTL=1', drop: true });
        await ctx.route(['R1', 'SW1', 'PC-A'], { color: C.arp, label: 'Time Exceeded', sub: 'from 192.168.1.1' });
        term.out('  1    <1 ms    <1 ms    <1 ms  192.168.1.1');
        ctx.caption('TTL = 2 → Internet (provayder) marshrutizatorida tugaydi');
        await ctx.route(['PC-A', 'SW1', 'R1', 'Internet'], { color: C.ttl, label: 'TTL=2', drop: true, hopDelay: 0.05 });
        await ctx.route(['Internet', 'R1', 'SW1', 'PC-A'], { color: C.arp, label: 'Time Exceeded', sub: 'from 203.0.113.6', hopDelay: 0.05 });
        term.out('  2    12 ms    11 ms    12 ms  203.0.113.6');
        ctx.caption('TTL = 3 → manzilga yetib keladi');
        await ctx.route(['PC-A', 'SW1', 'R1', 'Internet', 'Web-Server'], { color: C.icmp, label: 'TTL=3', hopDelay: 0.05 });
        await ctx.route(['Web-Server', 'Internet', 'R1', 'SW1', 'PC-A'], { color: C.reply, label: 'Echo Reply', hopDelay: 0.05 });
        term.out('  3    24 ms    23 ms    24 ms  8.8.8.8', 'ok');
        term.out('Trace complete.', 'info');
        ctx.caption('Yo‘l: 192.168.1.1 → 203.0.113.6 → 8.8.8.8', 'ok');
      },
    },
    {
      title: 'Xulosa',
      simple: 'Kompyuter avval manzil oladi (DHCP), qo‘shnisini topadi (ARP), aloqani tekshiradi (ping), tashqariga esa router orqali chiqadi va router uning manzilini almashtirib beradi (NAT). Hammasi bir necha millisekundda bo‘ladi!',
      text: `<ul><li><b>IP</b> — mantiqiy manzillash, paketni tarmoqlar orasida yetkazish.</li><li><b>DHCP</b> — manzilni avtomatik berish (DORA).</li><li><b>ARP</b> — IP → MAC (bitta segment ichida).</li><li><b>ICMP</b> — diagnostika: ping, traceroute, xato xabarlari.</li><li><b>NAT</b> — xususiy ↔ ommaviy manzil almashtirish.</li></ul><p>Qurilmalar ustiga bosib, ularning sozlamalarini ko‘ring.</p>`,
      async run(ctx) {
        await ctx.view([2, 16, 23], [2, 0.5, 0], 1.6);
        await ctx.route(['PC-A', 'SW1', 'R1', 'Internet', 'Web-Server'], { color: C.icmp, label: 'IP', hopDelay: 0.05 });
      },
    },
  ],
};
