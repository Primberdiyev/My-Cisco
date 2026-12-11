// 14-ma'ruza: Zamonaviy kompyuter tarmoqlari. IPv6 ga kirish
const C = { ndp: 0xffb547, ra: 0x35e0a1, dhcp: 0xc38bff, v6: 0x4aa3ff, v4: 0x5fd0ff, tun: 0x39ffd2 };

function compress(addr) {
  let g = addr.toLowerCase().split(':');
  if (g.length !== 8 || g.some((x) => !/^[0-9a-f]{1,4}$/.test(x))) return null;
  g = g.map((x) => x.replace(/^0+(?=.)/, ''));
  let best = [-1, 0];
  for (let i = 0; i < 8; i++) {
    if (g[i] !== '0') continue;
    let j = i;
    while (j < 8 && g[j] === '0') j++;
    if (j - i > best[1]) best = [i, j - i];
    i = j;
  }
  if (best[1] < 2) return g.join(':');
  const L = g.slice(0, best[0]).join(':'), R = g.slice(best[0] + best[1]).join(':');
  return `${L}::${R}`;
}

const grp = (s, cls = '') => `<span class="chip" style="--c:${cls || '#4aa3ff'};margin:1px">${s}</span>`;

export default {
  kind: 'lecture',
  num: 14,
  title: 'Zamonaviy kompyuter tarmoqlari. IPv6 ga kirish',
  subtitle: 'IPv4 tugashi, IPv6 manzil tuzilishi va turlari, NDP, SLAAC (EUI-64), DHCPv6, dual-stack va tunnellar',
  tags: ['IPv6', 'NDP', 'SLAAC', 'EUI-64', 'DHCPv6', 'Dual-stack', '6in4'],
  intro: {
    goal: "Nega eski IP manzillar (IPv4) tugab qolganini va yangi IPv6 manzillar qanday ishlashini ko‘ramiz.",
    analogy: "Telefon raqamlari 7 xonali bo‘lgan shahar aholisi ko‘payib ketsa, raqamlar yetmay qoladi — raqamlarni uzaytirish kerak. IPv6 ham xuddi shunday: manzil juda uzun, shuning uchun yer yuzidagi har bir qum zarrasiga ham yetadi.",
    learn: ["Nega IPv4 manzillari yetishmay qoldi", "IPv6 manzil qanday yoziladi va qisqartiriladi", "Kompyuter IPv6 manzilni o‘zi qanday yasab oladi (SLAAC)", "Eski va yangi tarmoqlar birga qanday ishlaydi (dual-stack, tunnel)"],
  },

  setup(ctx) {
    ctx.dev('pc', 'PC-A', [-9, 5], { mac: '00:1A:2B:3C:4D:5E' });
    ctx.dev('pc', 'PC-B', [-3, 7.5], { mac: '00:1A:2B:77:88:99' });
    ctx.dev('switch', 'SW1', [-5.5, 0.5]);
    ctx.dev('router', 'R1', [1, -2.5], { ipv6: '2001:db8:acad:1::1/64', role: 'IPv6 router' });
    ctx.dev('cloud', 'Internet', [7, -7], { role: 'faqat IPv4' });
    ctx.dev('router', 'R2', [12, -1.5], { ip: '198.51.100.2', role: 'filial' });
    ctx.dev('server', 'Server6', [12.5, 5], { ipv6: '2001:db8:beef::80', role: 'IPv6 veb-server' });
    ctx.link('PC-A', 'SW1');
    ctx.link('PC-B', 'SW1');
    ctx.link('SW1', 'R1', { label: '2001:db8:acad:1::/64' });
    ctx.link('R1', 'Internet', { type: 'serial', label: 'IPv4' });
    ctx.link('Internet', 'R2', { type: 'serial', label: 'IPv4' });
    ctx.link('R2', 'Server6', { label: '2001:db8:beef::/64' });
    ctx.view([1.5, 14, 17], [1.5, 0.3, 0]);
    ctx.legend([
      { color: '#ffb547', text: 'NDP (NS/NA)' }, { color: '#35e0a1', text: 'RS / RA' }, { color: '#c38bff', text: 'DHCPv6' },
      { color: '#4aa3ff', text: 'IPv6 paket' }, { color: '#5fd0ff', text: 'IPv4 paket' }, { color: '#39ffd2', text: 'Tunnel', line: true },
    ]);
  },

  steps: [
    {
      title: 'IPv4 manzillari tugadi',
      simple: "IPv4 da jami ~4,3 milliard manzil bor, lekin bugun dunyoda qurilmalar soni undan ancha ko‘p (telefon, kompyuter, televizor, aqlli soat…). Xuddi raqamlar tugagan telefon stansiyasi kabi — yangi tizim kerak bo‘ldi.",
      text: `<p>IPv4 — 32 bit, atigi <b>~4,3 mlrd</b> manzil. IoT, mobil va bulut davrida bu yetmaydi. IANA bo‘sh manzil puli <b>2011-yil fevralda</b> tugadi, mintaqaviy registratorlarda (RIR) ham tugagan.</p>
      <p>Vaqtinchalik choralar — CIDR, <b>NAT/CGNAT</b>, manzil bozori — muammoni hal qilmaydi va end-to-end aloqani buzadi.</p>`,
      async run(ctx) {
        const t = ctx.table('rir', 'IPv4 pulining tugashi', ['Registrator', 'Sana']);
        t.rows([['IANA', '2011 (fevral)'], ['APNIC', '2011'], ['RIPE NCC', '2012'], ['LACNIC', '2014'], ['ARIN', '2015']]);
        ctx.note('cmpv', 'Manzil maydoni', `<div class="meter-row"><span>IPv4: 2³²</span><div class="bar" style="--c:#5fd0ff"><i style="--w:2%"></i></div><b>4.3·10⁹</b></div>
          <div class="meter-row"><span>IPv6: 2¹²⁸</span><div class="bar" style="--c:#4aa3ff"><i style="--w:100%"></i></div><b>3.4·10³⁸</b></div>`, '∞');
        await ctx.view([1.5, 14, 17], [1.5, 0.3, 0], 1.2);
      },
    },
    {
      title: 'IPv6 manzil yozuvi va qisqartirish',
      simple: "IPv6 manzil 8 guruh 16 lik sondan iborat va juda uzun. Yozishni osonlashtirish uchun 2 qoida bor: guruh boshidagi nollar tashlanadi, ketma-ket nol guruhlar esa bir marta “::” bilan almashtiriladi. O‘ngdagi oynada o‘zingiz sinab ko‘ring.",
      text: `<p>IPv6 — <b>128 bit</b>: 16 bitdan <b>8 guruh</b>, o‘n oltilik (hex), “:” bilan ajratiladi.</p>
      <ul><li>Guruh boshidagi nollar tashlanadi: <code>0db8 → db8</code>.</li><li>Ketma-ket nol guruhlar <code>::</code> bilan almashtiriladi — <b>faqat bir marta</b>.</li></ul>
      <p>Tuzilishi: <b>48 bit</b> global prefiks + <b>16 bit</b> subnet ID + <b>64 bit</b> interfeys ID.</p>`,
      async run(ctx) {
        const el = ctx.note('v6', 'IPv6 manzilni qisqartirish', '', '⌗');
        const full = '2001:0db8:0000:0000:0000:ff00:0042:8329'.split(':');
        const show = (gs, note) => (el.innerHTML = `<div style="margin-bottom:6px">${gs.map((g, i) => grp(g, i < 3 ? '#4aa3ff' : i < 4 ? '#c38bff' : '#35e0a1')).join(':')}</div><div style="font-size:12px;color:#9fb0c5">${note}</div>`);
        show(full, 'To‘liq yozuv: 8 × 16 bit');
        await ctx.wait(1);
        show(full.map((g) => g.replace(/^0+(?=.)/, '')), '1-qoida: boshidagi nollar tashlandi');
        await ctx.wait(1);
        el.innerHTML = `<div style="font:700 15px var(--mono);color:#fff;margin-bottom:6px">2001:db8::ff00:42:8329</div><div style="font-size:12px;color:#9fb0c5">2-qoida: 3 ta nol guruh → <code>::</code></div>
          <div style="margin-top:8px;font-size:12px"><span class="chip" style="--c:#4aa3ff">48 bit global prefiks</span> <span class="chip" style="--c:#c38bff">16 bit subnet</span> <span class="chip" style="--c:#35e0a1">64 bit interfeys ID</span></div>
          <div class="form" style="margin-top:10px"><label>O‘zingiz sinab ko‘ring — to‘liq manzil kiriting:<input id="v6in" value="fe80:0000:0000:0000:021a:2bff:fe3c:4d5e"></label><div id="v6out" style="font:600 13px var(--mono);color:#35e0a1"></div></div>`;
        const inp = el.querySelector('#v6in'), out = el.querySelector('#v6out');
        const up = () => { const r = compress(inp.value.trim()); out.textContent = r ? '→ ' + r : '8 ta hex guruh kiriting'; out.style.color = r ? '#35e0a1' : '#ff5d5d'; };
        inp.oninput = up;
        up();
      },
    },
    {
      title: 'IPv6 manzil turlari',
      simple: "Manzillar vazifasiga qarab bo‘linadi: <b>link-local</b> (fe80::) — faqat shu xonadagi qo‘shnilar bilan gaplashish uchun, <b>global</b> (2001:…) — butun Internet uchun, <b>multicast</b> (ff02::) — bir guruhga birdan xabar. Ekranda kompyuterlar yoqilishi bilan o‘zlariga link-local manzil yasab olganini ko‘ryapsiz.",
      text: `<p>IPv6 da <b>broadcast yo‘q</b> — o‘rniga <b>multicast</b> va <b>anycast</b>. Har bir interfeysda bir nechta manzil bo‘ladi:</p>
      <ul><li><b>Link-local</b> <code>fe80::/10</code> — har doim avtomatik, faqat kanal ichida.</li><li><b>Global unicast</b> <code>2000::/3</code> — Internetda marshrutlanadi.</li><li><b>Multicast</b> <code>ff02::1</code> (barcha tugunlar), <code>ff02::2</code> (barcha routerlar).</li></ul>`,
      async run(ctx) {
        const t = ctx.table('types', 'IPv6 manzil turlari', ['Tur', 'Prefiks', 'Ma’nosi']);
        t.rows([['Global unicast', '2000::/3', 'Internetda'], ['Unique local', 'fc00::/7', 'ichki (private)'], ['Link-local', 'fe80::/10', 'bitta kanal'], ['Multicast', 'ff00::/8', 'guruhga'], ['Loopback', '::1/128', 'o‘ziga'], ['Aniqlanmagan', '::/128', 'manzil yo‘q'], ['Hujjatlar', '2001:db8::/32', 'misollar']]);
        ctx.d['PC-A'].set({ ipv6: 'fe80::21a:2bff:fe3c:4d5e' });
        ctx.d['PC-B'].set({ ipv6: 'fe80::21a:2bff:fe77:8899' });
        for (const n of ['PC-A', 'PC-B']) ctx.d[n].pulse(0xc38bff, 2);
        ctx.caption('Kompyuterlar yoqilishi bilan <b>link-local</b> (fe80::) manzil hosil qildi');
        await ctx.wait(1);
      },
    },
    {
      title: 'NDP: routerni va qo‘shnilarni topish',
      simple: "Yangi mahallaga ko‘chib kelgan odam “Bu yerda rais kim?” deb so‘raydi, rais esa “Men, mahallamiz manzili shunday” deb javob beradi. Kompyuter ham shunday routerni topadi (RS/RA), keyin qo‘shnisini ham so‘rab topadi (NS) — bu IPv4 dagi ARP ning o‘rnini bosadi.",
      text: `<p><b>NDP</b> (Neighbor Discovery, ICMPv6) IPv4 dagi ARP va ICMP Router Discovery o‘rnini bosadi:</p>
      <ul><li><b>RS</b> (133) → <code>ff02::2</code>: “Routerlar bormi?”</li><li><b>RA</b> (134) → <code>ff02::1</code>: prefiks <code>2001:db8:acad:1::/64</code>, shlyuz, M/O bayroqlari.</li><li><b>NS</b> (135) / <b>NA</b> (136) — MAC manzilni aniqlash (ARP o‘rniga), DAD.</li></ul>`,
      async run(ctx) {
        await ctx.view([-4, 10, 12], [-4, 0.3, 1.5]);
        ctx.caption('PC-A barcha routerlarga so‘raydi: “Bu tarmoqda router bormi?” (<b>Router Solicitation</b>)');
        await ctx.route(['PC-A', 'SW1', 'R1'], { color: C.ra, label: 'RS', sub: '→ ff02::2', hopDelay: 0.03 });
        ctx.caption('R1 hammaga javob beradi: “Men routerman, tarmoq manzili shu” (<b>Router Advertisement</b>)');
        await ctx.send('R1', 'SW1', { color: C.ra, label: 'RA', sub: '2001:db8:acad:1::/64' });
        await ctx.flood('SW1', { color: C.ra, label: 'RA' }, ['R1']);
        const nc = ctx.table('nc', 'PC-A — qo‘shnilar keshi (netsh int ipv6 show neighbors)', ['IPv6', 'MAC', 'Holat']);
        ctx.caption('PC-A qo‘shnisidan so‘raydi: “PC-B, MAC manzilingiz qanday?” (<b>Neighbor Solicitation</b>)');
        await ctx.route(['PC-A', 'SW1', 'PC-B'], { color: C.ndp, label: 'NS', sub: '→ ff02::1:ff77:8899', shape: 'frame', hopDelay: 0.03 });
        await ctx.route(['PC-B', 'SW1', 'PC-A'], { color: C.ra, label: 'NA', sub: '00:1A:2B:77:88:99', shape: 'frame', hopDelay: 0.03 });
        nc.add(['fe80::21a:2bff:fe77:8899', '00-1a-2b-77-88-99', 'Reachable']);
        nc.add(['fe80::1 (R1)', '00-1a-2b-00-00-01', 'Reachable (Router)']);
      },
    },
    {
      title: 'SLAAC: EUI-64 bilan manzilni o‘zi yaratish',
      simple: "Router “mahalla manzili” (tarmoq qismi) ni aytadi, kompyuter esa o‘z MAC manzilidan “uy raqami” ni yasab, ikkalasini qo‘shadi — DHCP serversiz o‘z manzilini o‘zi tayyorlaydi. Keyin “Bu manzil band emasmi?” deb so‘raydi; javob kelmasa — manzil uniki.",
      text: `<p>RA dagi prefiks (64 bit) olinadi, <b>interfeys ID</b> esa MAC manzildan <b>EUI-64</b> usulida yasaladi:</p>
      <ol style="margin:4px 0;padding-left:20px"><li>MAC ni ikkiga bo‘lish,</li><li>o‘rtasiga <code>FFFE</code> qo‘shish,</li><li>7-bitni (U/L) teskarisiga o‘zgartirish: <code>00 → 02</code>.</li></ol>
      <p>Server kerak emas! Keyin <b>DAD</b> (Duplicate Address Detection) — manzil bandligini NS bilan tekshirish.</p>`,
      async run(ctx) {
        await ctx.focus('PC-A', 8, 4);
        const el = ctx.note('eui', 'EUI-64: PC-A interfeys ID', '', '⚙');
        const lines = [
          ['MAC manzil', `${grp('00:1A:2B', '#4aa3ff')} ${grp('3C:4D:5E', '#35e0a1')}`],
          ['FFFE qo‘shish', `${grp('001A:2B', '#4aa3ff')}${grp('FF:FE', '#ffb547')}${grp('3C:4D5E', '#35e0a1')}`],
          ['7-bitni almashtirish', `<code>00</code> = 0000 00<b style="color:#ff5d5d">0</b>0 → 0000 00<b style="color:#35e0a1">1</b>0 = <code>02</code>`],
          ['Interfeys ID', `<code>021a:2bff:fe3c:4d5e</code>`],
          ['Prefiks (RA dan)', `<code>2001:db8:acad:1::/64</code>`],
          ['Global manzil', `<b style="font-family:var(--mono);color:#fff">2001:db8:acad:1:21a:2bff:fe3c:4d5e</b>`],
        ];
        let html = '';
        for (const [k, v] of lines) {
          html += `<div style="display:grid;grid-template-columns:120px 1fr;gap:8px;align-items:center;margin:5px 0"><span style="color:#6b7c92;font-size:12px">${k}</span><span>${v}</span></div>`;
          el.innerHTML = html;
          await ctx.wait(0.7);
        }
        ctx.caption('Tekshiruv: “2001:db8:acad:1:21a:2bff:fe3c:4d5e manzili boshqa birovda yo‘qmi?”');
        await ctx.send('PC-A', 'SW1', { color: C.ndp, label: 'NS (DAD)', shape: 'frame' });
        await ctx.flood('SW1', { color: C.ndp, label: 'DAD', shape: 'frame' }, ['PC-A']);
        ctx.d['PC-A'].set({ ipv6: '2001:db8:acad:1:21a:2bff:fe3c:4d5e' });
        ctx.d['PC-A'].badge('SLAAC ✓', '#35e0a1');
        ctx.caption('Javob kelmadi — manzil noyob, PC-A uni ishlatadi', 'ok');
      },
    },
    {
      title: 'DHCPv6: stateful va stateless',
      simple: "Ba’zan manzilni server berishi kerak — xuddi mehmonxona resepshni xona raqamini bergani kabi (stateful). Ba’zan esa kompyuter manzilni o‘zi yasaydi, serverdan faqat qo‘shimcha ma’lumotni (masalan, DNS manzili) oladi (stateless).",
      text: `<p>RA dagi bayroqlar mijozga yo‘l ko‘rsatadi: <b>M=1</b> — manzilni DHCPv6 dan olish (<b>stateful</b>), <b>O=1</b> — manzil SLAAC, qo‘shimcha ma’lumot (DNS) DHCPv6 dan (<b>stateless</b>).</p>
      <p>DHCPv6 (UDP 546/547) 4 xabar: <b>SOLICIT → ADVERTISE → REQUEST → REPLY</b>. Mijoz <code>ff02::1:2</code> multicast manziliga murojaat qiladi.</p>`,
      async run(ctx) {
        await ctx.view([-2, 10, 12.5], [-2, 0.3, 2]);
        const t = ctx.table('dhcp6', 'R1 — DHCPv6 binding', ['Mijoz (DUID)', 'IPv6', 'DNS']);
        const msgs = [['PC-B', 'SOLICIT', '→ ff02::1:2'], ['R1', 'ADVERTISE', '2001:db8:acad:1::b'], ['PC-B', 'REQUEST', ''], ['R1', 'REPLY', 'DNS 2001:4860:4860::8888']];
        for (const [from, m, sub] of msgs) {
          await ctx.route(from === 'PC-B' ? ['PC-B', 'SW1', 'R1'] : ['R1', 'SW1', 'PC-B'], { color: C.dhcp, label: m, sub, hopDelay: 0.03 });
        }
        ctx.d['PC-B'].set({ ipv6: '2001:db8:acad:1::b' });
        ctx.d['PC-B'].badge('DHCPv6 ✓', '#c38bff');
        t.add(['00:01:00:01:2a:…:88:99', '2001:db8:acad:1::b', '2001:4860:4860::8888']);
      },
    },
    {
      title: 'IPv6 sarlavhasi: sodda va tez',
      simple: "IPv6 paketining “konverti” soddaroq: keraksiz maydonlar olib tashlangan, shuning uchun routerlar uni tezroq o‘qiydi. Jadvalda IPv4 va IPv6 sarlavhalarini solishtiring.",
      text: `<p>IPv6 asosiy sarlavhasi <b>qat’iy 40 bayt</b>, faqat 8 maydon. Kam ishlatiladigan funksiyalar <b>kengaytma sarlavhalar</b>ga (Extension Headers) chiqarilgan.</p>
      <p>Nazorat yig‘indisi yo‘q, <b>routerlar fragmentatsiya qilmaydi</b> (Path MTU Discovery), <b>Flow Label</b> — QoS uchun. IPsec qo‘llab-quvvatlanadi.</p>`,
      async run(ctx) {
        const t = ctx.table('hdr', 'IPv4 va IPv6 sarlavhasi', ['Xususiyat', 'IPv4', 'IPv6']);
        t.rows([['Uzunlik', '20–60 B', '40 B (qat’iy)'], ['Manzil', '32 bit', '128 bit'], ['TTL', 'TTL', 'Hop Limit'], ['Protocol', 'Protocol', 'Next Header'], ['Checksum', 'bor', 'yo‘q'], ['Fragmentatsiya', 'routerda ham', 'faqat manbada'], ['Broadcast', 'bor', 'yo‘q (multicast)'], ['QoS', 'ToS/DSCP', 'Traffic Class + Flow Label'], ['ARP', 'ARP', 'NDP (ICMPv6)']]);
        await ctx.route(['PC-A', 'SW1', 'R1'], { color: C.v6, label: 'IPv6', sub: 'Hop Limit 64 → 63', hopDelay: 0.05 });
      },
    },
    {
      title: 'Dual-stack: ikkala protokol birga',
      simple: "Ikki tilda gaplasha oladigan odam kabi: qurilma ham IPv4, ham IPv6 manziliga ega va suhbatdoshi qaysi “tilni” bilsa, o‘shanda gaplashadi. Ekranda qurilmalar yorlig‘ida ikkala manzil ko‘rinadi.",
      text: `<p>Eng keng tarqalgan o‘tish usuli — <b>dual-stack</b>: har bir qurilma bir vaqtda ham <b>IPv4</b>, ham <b>IPv6</b> manzilga ega. Ilova DNS dan <b>AAAA</b> va <b>A</b> yozuvlarini oladi va IPv6 ni afzal ko‘radi (Happy Eyeballs).</p>`,
      async run(ctx) {
        await ctx.view([-3, 11, 13], [-3, 0.3, 1.5]);
        ctx.d['PC-A'].set({ ip: '192.168.1.10' });
        ctx.d['PC-B'].set({ ip: '192.168.1.11' });
        ctx.d['R1'].set({ ip: '192.168.1.1' });
        const term = ctx.term('pca', 'PC-A — Command Prompt');
        await term.cmd('C:\\>', 'ping 192.168.1.11', 'Reply from 192.168.1.11: bytes=32 time<1ms TTL=128');
        await Promise.all([
          ctx.route(['PC-A', 'SW1', 'PC-B'], { color: C.v4, label: 'IPv4', hopDelay: 0 }),
          ctx.wait(0.3).then(() => ctx.route(['PC-A', 'SW1', 'PC-B'], { color: C.v6, label: 'IPv6', hopDelay: 0 })),
        ]);
        await term.cmd('C:\\>', 'ping 2001:db8:acad:1::b', 'Reply from 2001:db8:acad:1::b: time<1ms');
        await ctx.route(['PC-B', 'SW1', 'PC-A'], { color: C.ra, label: 'Echo Reply v6', hopDelay: 0 });
        ctx.caption('Bitta kabel, ikki protokol — <b>dual-stack</b>', 'ok');
      },
    },
    {
      title: 'Tunnel (6in4) va NAT64',
      simple: "Agar ikki IPv6 tarmoq orasida faqat eski IPv4 yo‘l bo‘lsa, IPv6 paketi IPv4 “konvertiga” solinib jo‘natiladi — xuddi kichik xatni katta konvertga solib yuborgandek. Ekrandagi nurli trubka — shu tunnel.",
      text: `<p>Provayder hali faqat IPv4 bo‘lsa, IPv6 orollarini <b>tunnel</b> bilan ulaymiz: IPv6 paketi <b>IPv4 paketi ichiga joylanadi</b> (6in4, protokol 41), narigi tomonda ochiladi.</p>
      <p><b>NAT64/DNS64</b> — faqat IPv6 li mijozni faqat IPv4 li serverga ulash uchun manzil tarjimasi.</p>
      <pre style="font:12px var(--mono);color:#a9bccf;margin:4px 0">interface Tunnel0
 ipv6 address 2001:db8:ffff::1/64
 tunnel source 203.0.113.1
 tunnel destination 198.51.100.2
 tunnel mode ipv6ip</pre>`,
      async run(ctx) {
        await ctx.view([7.5, 15, 14], [7.5, 0.5, -2]);
        const tl = ctx.linkOf('R1', 'R2') ?? ctx.link('R1', 'R2', { type: 'tunnel', label: 'Tunnel0 · 6in4' });
        tl.flash();
        const pkt = ctx.packet({ color: C.v6, label: 'IPv6', sub: '→ 2001:db8:beef::80' });
        await ctx.route(['PC-A', 'SW1', 'R1'], { packet: pkt, keep: true, hopDelay: 0.03 });
        pkt.setLabel('IPv4 [ IPv6 ]', '203.0.113.1 → 198.51.100.2 · proto 41');
        ctx.d.R1.pulse(C.tun, 2);
        await ctx.wait(0.5);
        await ctx.send('R1', 'R2', { packet: pkt, keep: true, color: C.tun });
        pkt.setLabel('IPv6', 'dekapsulyatsiya');
        ctx.d.R2.pulse(C.tun, 2);
        await ctx.wait(0.4);
        await ctx.send('R2', 'Server6', { packet: pkt, keep: true });
        pkt.remove();
        ctx.caption('IPv6 paketi IPv4 Internet orqali <b>tunnelda</b> yetib bordi', 'ok');
      },
    },
    {
      title: 'Xulosa: IPv6 ga o‘tish yo‘l xaritasi',
      simple: "IPv6 ga o‘tish bir kunda bo‘lmaydi: avval ikkala protokol birga ishlaydi, asta-sekin IPv6 asosiy bo‘ladi. Bu bilan manzil tanqisligi muammosi butunlay hal bo‘ladi.",
      text: `<ul><li><b>Texnik shartlar</b>: uskuna va OT IPv6 ni qo‘llashi, manzil rejasi (/48 → /64), DNS (AAAA), xavfsizlik (RA Guard, ICMPv6 filtrlari).</li><li><b>O‘tish</b>: dual-stack → tunnel → NAT64 → IPv6-only.</li><li><b>Tashkiliy</b>: kadrlar tayyorlash, bosqichma-bosqich reja, monitoring.</li></ul>
      <p>IPv6 — IoT, 5G, SDN va bulut texnologiyalarining poydevori.</p>`,
      async run(ctx) {
        await ctx.view([1.5, 14, 17], [1.5, 0.3, 0], 1.4);
        if (!ctx.linkOf('R1', 'R2')) ctx.link('R1', 'R2', { type: 'tunnel', label: 'Tunnel0 · 6in4' });
        await ctx.route(['PC-B', 'SW1', 'R1', 'R2', 'Server6'], { color: C.v6, label: 'IPv6', hopDelay: 0.05 });
      },
    },
  ],
};
