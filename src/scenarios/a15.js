// 15-amaliy: Firewall va VPN (IPsec site-to-site) texnologiyalarini sozlash
const C = { lan: 0x4aa3ff, ok: 0x35e0a1, bad: 0xff5d5d, ike: 0xffb547, esp: 0x39ffd2, leak: 0xff6bd5 };
const A = ['PC-A', 'SW-A', 'R-MAIN'];
const B = ['R-BRANCH', 'SW-B', 'PC-B'];

function saTable(ctx) {
  const t = ctx.table('sa', 'R-MAIN — IPsec SA hisoblagichlari', ['Ko‘rsatkich', 'Qiymat'], '🔐');
  const s = ctx.s;
  s.enc ??= 0; s.dec ??= 0;
  t.rows([['#pkts encaps / encrypt', String(s.enc)], ['#pkts decaps / decrypt', String(s.dec)], ['local / peer', '1.1.1.2 ↔ 2.2.2.2'], ['transform', 'esp-3des esp-sha-hmac']]);
  return t;
}

async function vpnPacket(ctx, from, to, back = false) {
  const left = back ? [...B].reverse() : A;
  const right = back ? [...A].reverse() : B;
  const srcIp = back ? '192.168.20.10' : '192.168.10.10';
  const dstIp = back ? '192.168.10.10' : '192.168.20.10';
  const color = back ? C.ok : C.lan;
  const pkt = ctx.packet({ color, label: back ? 'Echo Reply' : 'Echo Req', sub: `${srcIp} → ${dstIp}` });
  await ctx.route(left, { packet: pkt, keep: true, color, hopDelay: 0.03 });
  pkt.setLabel('ESP ••••••', back ? '2.2.2.2 → 1.1.1.2' : '1.1.1.2 → 2.2.2.2');
  ctx.d[left[left.length - 1]].pulse(C.esp, 1.6);
  await ctx.wait(0.3);
  await Promise.all([
    ctx.send(left[left.length - 1], right[0], { packet: pkt, keep: true, color: C.esp }),
    ctx.route(['Internet', 'Tajovuzkor'], { color: C.leak, label: '🔒 ????', sub: 'faqat shifrmatn' }),
  ]);
  pkt.setLabel(back ? 'Echo Reply' : 'Echo Req', `${srcIp} → ${dstIp}`);
  ctx.d[right[0]].pulse(C.esp, 1.6);
  await ctx.wait(0.25);
  await ctx.route(right, { packet: pkt, keep: true, color, hopDelay: 0.03 });
  pkt.remove();
}

export default {
  kind: 'lab',
  num: 15,
  title: 'Firewall va VPN texnologiyalarini sozlash',
  subtitle: 'Korporativ tarmoqni ACL bilan himoyalash va filiallarni IPsec VPN tunnel orqali bog‘lash',
  tags: ['Firewall', 'ACL', 'IPsec', 'IKE / ISAKMP', 'VTI tunnel'],
  intro: {
    goal: 'Korxona tarmog‘ini begonalardan himoya devori (ACL) bilan to‘samiz, so‘ng bosh ofis va filialni Internet orqali shifrlangan “yashirin tunnel” (VPN) bilan bog‘laymiz.',
    analogy: 'Internet — gavjum ko‘cha. Oddiy xat ochiq otkritka kabi — yo‘lda istalgan odam o‘qiy oladi. VPN esa xatni qulflangan seyfga solib yuborish: kalit faqat bosh ofis va filialda bor.',
    learn: ['Routerda ruxsat/taqiq ro‘yxati (ACL) bilan begona trafikni to‘sish', 'Shifrlanmagan trafik nega xavfli ekanini tushuntirish', 'Ikki router orasida IPsec VPN tunnel sozlash', 'Tunnel ishlayotganini show buyruqlari bilan tekshirish'],
  },

  setup(ctx) {
    ctx.dev('pc', 'PC-A', [-14, 5], { ip: '192.168.10.10', prefix: 24, gw: '192.168.10.1' });
    ctx.dev('switch', 'SW-A', [-10, 0.5]);
    ctx.dev('router', 'R-MAIN', [-5, -2.5], { ip: '1.1.1.2', info: { LAN: '192.168.10.1', Tunnel1: '10.0.0.1' }, role: 'Bosh ofis (HQ)' });
    ctx.dev('cloud', 'Internet', [0, -6.5]);
    ctx.dev('router', 'R-BRANCH', [5, -2.5], { ip: '2.2.2.2', info: { LAN: '192.168.20.1', Tunnel1: '10.0.0.2' }, role: 'Filial' });
    ctx.dev('switch', 'SW-B', [10, 0.5]);
    ctx.dev('pc', 'PC-B', [14, 5], { ip: '192.168.20.10', prefix: 24, gw: '192.168.20.1' });
    ctx.dev('hacker', 'Tajovuzkor', [0, 4.5], { ip: '6.6.6.6', role: 'Internetdagi begona' });
    ctx.link('PC-A', 'SW-A');
    ctx.link('SW-A', 'R-MAIN', { label: '192.168.10.0/24' });
    ctx.link('R-MAIN', 'Internet', { type: 'serial', label: '1.1.1.0/30' });
    ctx.link('Internet', 'R-BRANCH', { type: 'serial', label: '2.2.2.0/30' });
    ctx.link('R-BRANCH', 'SW-B', { label: '192.168.20.0/24' });
    ctx.link('SW-B', 'PC-B');
    ctx.link('Internet', 'Tajovuzkor');
    ctx.view([0, 14, 18], [0, 0.5, -0.5]);
    ctx.legend([
      { color: '#4aa3ff', text: 'LAN trafik (ochiq)' }, { color: '#ffb547', text: 'IKE (UDP 500)' },
      { color: '#39ffd2', text: 'ESP (shifrlangan)' }, { color: '#ff6bd5', text: 'Tajovuzkor ko‘rgan' }, { color: '#ff5d5d', text: 'Bloklangan' },
    ]);
  },

  steps: [
    {
      title: 'Korporativ tarmoq: bosh ofis va filial',
      simple: 'Ekranda ikki ofis ko‘rinyapti: chapda bosh ofis, o‘ngda filial, o‘rtada Internet. Pastda — Internetdagi begona odam (tajovuzkor). Bizning maqsad: ofislarni xavfsiz bog‘lash.',
      text: `<p><b>Korporativ tarmoq</b> — bitta tashkilotga tegishli va uning qoidalari bilan boshqariladigan tarmoq (Intranet). Bosh ofis (192.168.10.0/24) va filial (192.168.20.0/24) faqat <b>ommaviy Internet</b> orqali bog‘langan.</p>
      <p>Ikki vazifa: tashqi hujumlardan <b>himoya</b> (firewall) va ofislar orasida <b>maxfiy kanal</b> (VPN).</p>`,
      async run(ctx) {
        ctx.table('plan', 'Manzillar rejasi', ['Qurilma', 'Interfeys', 'IP manzil'], '☰').rows([
          ['R-MAIN', 'Fa0/0 (WAN)', '1.1.1.2/30'], ['R-MAIN', 'Fa0/1 (LAN)', '192.168.10.1/24'],
          ['R-BRANCH', 'Fa4 (WAN)', '2.2.2.2/30'], ['R-BRANCH', 'Fa0 (LAN)', '192.168.20.1/24'], ['Tunnel1', 'VTI', '10.0.0.1 ↔ 10.0.0.2'],
        ]);
        await ctx.view([0, 14, 18], [0, 0.5, -0.5], 1.5);
      },
    },
    {
      title: 'Muammo: himoyasiz chegara',
      simple: 'Hozircha eshik ochiq: tajovuzkor Internetdan bosh ofisdagi kompyuterga bemalol yetib boryapti (qizil paket). Bu — qo‘riqchisiz bino.',
      text: `<p>Hozircha R-MAIN ning WAN interfeysida hech qanday filtr yo‘q. Internetdagi tajovuzkor ichki tarmoqni <b>skanerlashi</b> va xizmatlarga ulanishga urinishi mumkin.</p>`,
      async run(ctx) {
        await ctx.view([-5, 11, 14], [-5, 0.5, -1]);
        ctx.caption('Tajovuzkor: <code>nmap -sS 1.1.1.2</code> → ichkariga o‘tib ketdi', 'bad');
        await ctx.route(['Tajovuzkor', 'Internet', 'R-MAIN', 'SW-A', 'PC-A'], { color: C.bad, label: 'SYN scan', sub: '6.6.6.6 → 192.168.10.10', hopDelay: 0.03 });
        ctx.d['PC-A'].badge('xavf!', '#ff5d5d');
        await ctx.wait(0.8);
      },
    },
    {
      title: 'Firewall: kengaytirilgan ACL',
      simple: 'Routerga qo‘riqchi qo‘yamiz: ruxsat ro‘yxati yozamiz — filialdan keladigan VPN trafigi va bizning so‘rovlarimizga javoblar o‘tsin, qolgan hammasi to‘xtatilsin. Tajovuzkor yana urinadi — paketi router oldida portlaydi.',
      text: `<p>WAN interfeysiga <b>kiruvchi</b> trafik uchun qoida: faqat filial bilan VPN (UDP 500 — IKE, protokol 50 — ESP) va ichkaridan boshlangan ulanishlarning javoblari (<b>established</b>) o‘tadi. Qolgani <b>deny ... log</b>.</p>`,
      async run(ctx) {
        const t = ctx.term('main', 'R-MAIN — CLI');
        await ctx.focus('R-MAIN', 10, 6);
        ctx.d['PC-A'].clearBadges();
        await t.cmd('R-MAIN(config)#', 'access-list 110 permit udp host 2.2.2.2 host 1.1.1.2 eq isakmp');
        await t.cmd('R-MAIN(config)#', 'access-list 110 permit esp host 2.2.2.2 host 1.1.1.2');
        await t.cmd('R-MAIN(config)#', 'access-list 110 permit tcp any any established');
        await t.cmd('R-MAIN(config)#', 'access-list 110 permit icmp any any echo-reply');
        await t.cmd('R-MAIN(config)#', 'access-list 110 deny ip any any log');
        await t.cmd('R-MAIN(config)#', 'interface fastEthernet0/0');
        await t.cmd('R-MAIN(config-if)#', 'ip access-group 110 in');
        ctx.d['R-MAIN'].badge('ACL 110 in', '#ff5d5d');
        ctx.linkOf('R-MAIN', 'Internet').state('up', '🛡 ACL 110');
        await ctx.view([-3, 11, 14], [-3, 0.5, -2]);
        ctx.caption('Tajovuzkor yana urinadi…');
        await ctx.route(['Tajovuzkor', 'Internet', 'R-MAIN'], { color: C.bad, label: 'SYN scan', drop: true, stopAt: 0.85, hopDelay: 0.03 });
        t.out('%SEC-6-IPACCESSLOGP: list 110 denied tcp 6.6.6.6(41234) -> 192.168.10.10(445), 1 packet', 'err');
        ctx.caption('Paket R-MAIN chegarasida tashlab yuborildi', 'ok');
      },
    },
    {
      title: 'Nega VPN kerak: ochiq trafikni tinglash',
      simple: 'Ofislar oddiy usulda xat almashsa, Internetdagi tajovuzkor nusxasini olib, ichidagi parolni (PASS tatu2026) bemalol o‘qiydi. Shuning uchun xatni shifrlash kerak.',
      text: `<p>Ofislar orasidagi trafik Internet orqali <b>ochiq</b> holda o‘tsa, provayder yoki tajovuzkor uni <b>tinglab</b> (sniffing) olishi mumkin: login, parol, hujjatlar.</p>
      <p>Yechim — <b>VPN</b>: Internet ustida virtual himoyalangan kanal.</p>`,
      async run(ctx) {
        await ctx.view([0, 12, 15], [0, 0.5, -1]);
        const pkt = ctx.packet({ color: C.lan, label: 'FTP USER/PASS', sub: '192.168.10.10 → 192.168.20.10' });
        await ctx.route([...A, 'Internet'], { packet: pkt, keep: true, hopDelay: 0.03 });
        ctx.caption('Tajovuzkor nusxani o‘qiydi: <b>PASS tatu2026</b>', 'bad');
        await Promise.all([
          ctx.route(['Internet', ...B], { packet: pkt, keep: true, hopDelay: 0.03 }),
          ctx.route(['Internet', 'Tajovuzkor'], { color: C.leak, label: 'PASS tatu2026', sub: 'ochiq matn!' }),
        ]);
        pkt.remove();
        ctx.d.Tajovuzkor.badge('parol o‘g‘irlandi', '#ff5d5d');
        await ctx.wait(0.6);
      },
    },
    {
      title: 'IKE 1-faza: ISAKMP siyosati va kalit',
      simple: 'Ikkala router “qanday qulf ishlatamiz va umumiy sir so‘z nima” deb kelishib olmoqda. Buyruqlar: shifrlash turi (3des), tasdiqlash usuli (umumiy kalit — tatusf). Kalit shaklidagi paketlar — muzokara. Eng qizig‘i: maxfiy kalitning o‘zi tarmoq orqali yuborilmaydi, har ikki tomon uni o‘zi hisoblab chiqadi.',
      text: `<p>IPsec avval xavfsiz boshqaruv kanalini (IKE SA) quradi. Ikkala routerda bir xil siyosat: shifrlash <b>3DES</b>, autentifikatsiya <b>pre-share</b> (umumiy kalit), Diffie-Hellman <b>group 2</b>. Kalit: <code>tatusf</code>.</p>`,
      async run(ctx) {
        const t = ctx.term('main', 'R-MAIN — CLI');
        const tb = ctx.term('branch', 'R-BRANCH — CLI');
        ctx.d.Tajovuzkor.clearBadges();
        await ctx.view([0, 12, 15], [0, 0.5, -2]);
        await t.cmd('R-MAIN(config)#', 'crypto isakmp policy 1');
        await t.cmd('R-MAIN(config-isakmp)#', 'encr 3des');
        await t.cmd('R-MAIN(config-isakmp)#', 'authentication pre-share');
        await t.cmd('R-MAIN(config-isakmp)#', 'group 2');
        await t.cmd('R-MAIN(config)#', 'crypto isakmp key 0 tatusf address 2.2.2.2');
        await tb.cmd('R-BRANCH(config)#', 'crypto isakmp policy 1');
        await tb.cmd('R-BRANCH(config-isakmp)#', 'encr 3des');
        await tb.cmd('R-BRANCH(config-isakmp)#', 'authentication pre-share');
        await tb.cmd('R-BRANCH(config-isakmp)#', 'group 2');
        await tb.cmd('R-BRANCH(config)#', 'crypto isakmp key 0 tatusf address 1.1.1.2');
        const msgs = [['MM1 siyosat', 'MM2 siyosat ✓'], ['MM3 DH kalit', 'MM4 DH kalit'], ['MM5 ID+hash', 'MM6 ID+hash ✓']];
        for (const [q, r] of msgs) {
          await ctx.route(['R-MAIN', 'Internet', 'R-BRANCH'], { color: C.ike, label: q, sub: 'UDP 500', shape: 'key', hopDelay: 0.02 });
          await ctx.route(['R-BRANCH', 'Internet', 'R-MAIN'], { color: C.ike, label: r, shape: 'key', hopDelay: 0.02 });
        }
        ctx.d['R-MAIN'].badge('IKE SA ✓', '#ffb547');
        ctx.d['R-BRANCH'].badge('IKE SA ✓', '#ffb547');
        ctx.caption('Maxfiy kalit tayyor — u tarmoq orqali yuborilmadi, har ikki tomon o‘zi hisobladi', 'ok');
      },
    },
    {
      title: 'IKE 2-faza: transform-set va IPsec profil',
      simple: 'Endi asosiy ma’lumot qanday shifrlanishini kelishamiz: “seyf turi” (esp-3des) va “muhr” (sha-hmac — xat yo‘lda o‘zgartirilmaganini tekshiradi). Bular bitta profilga yig‘iladi.',
      text: `<p>2-fazada ma’lumot uchun <b>IPsec SA</b> kelishiladi: <code>esp-3des</code> (shifrlash) + <code>esp-sha-hmac</code> (yaxlitlik). Ular <b>VTI_PROF</b> profiliga yig‘iladi; <code>set pfs group2</code> — har safar yangi DH kaliti.</p>`,
      async run(ctx) {
        const t = ctx.term('main', 'R-MAIN — CLI');
        await ctx.view([0, 12, 15], [0, 0.5, -2]);
        await t.cmd('R-MAIN(config)#', 'crypto ipsec transform-set ESP_3DES_SHA_HMAC esp-3des esp-sha-hmac');
        await t.cmd('R-MAIN(cfg-crypto-trans)#', 'exit');
        await t.cmd('R-MAIN(config)#', 'crypto ipsec df-bit clear');
        await t.cmd('R-MAIN(config)#', 'crypto ipsec profile VTI_PROF');
        await t.cmd('R-MAIN(ipsec-profile)#', 'set transform-set ESP_3DES_SHA_HMAC');
        await t.cmd('R-MAIN(ipsec-profile)#', 'set pfs group2', 'R-BRANCH da ham xuddi shunday');
        await ctx.route(['R-MAIN', 'Internet', 'R-BRANCH'], { color: C.ike, label: 'Quick Mode 1', sub: 'IKE SA ichida', shape: 'key', hopDelay: 0.02 });
        await ctx.route(['R-BRANCH', 'Internet', 'R-MAIN'], { color: C.ike, label: 'Quick Mode 2', shape: 'key', hopDelay: 0.02 });
        await ctx.route(['R-MAIN', 'Internet', 'R-BRANCH'], { color: C.ike, label: 'Quick Mode 3', shape: 'key', hopDelay: 0.02 });
        ctx.d['R-MAIN'].badge('IPsec SA ✓', '#39ffd2');
        ctx.d['R-BRANCH'].badge('IPsec SA ✓', '#39ffd2');
      },
    },
    {
      title: 'Tunnel1 interfeysi va marshrutlar',
      simple: 'Routerlarda virtual “tunnel eshigi” yaratamiz va unga profilni ulaymiz — ekranda yashil nurli tunnel paydo bo‘ladi. Keyin routerlarga “filial tarmog‘iga tunnel orqali bor” deb yo‘l ko‘rsatamiz.',
      text: `<p>Virtual tunnel interfeysi (VTI): o‘z manzili <b>10.0.0.1/30</b>, manba — WAN porti, manzil — filialning ommaviy IP si, rejim <code>tunnel mode ipsec ipv4</code>, himoya — <b>VTI_PROF</b>. So‘ng LAN’lar tunnel orqali marshrutlanadi.</p>`,
      async run(ctx) {
        const t = ctx.term('main', 'R-MAIN — CLI');
        const tb = ctx.term('branch', 'R-BRANCH — CLI');
        await ctx.view([0, 13, 16], [0, 1, -2]);
        await t.cmd('R-MAIN(config)#', 'interface Tunnel1');
        await t.cmd('R-MAIN(config-if)#', 'description Link to R-BRANCH');
        await t.cmd('R-MAIN(config-if)#', 'ip address 10.0.0.1 255.255.255.252');
        await t.cmd('R-MAIN(config-if)#', 'tunnel source FastEthernet0/0');
        await t.cmd('R-MAIN(config-if)#', 'tunnel destination 2.2.2.2');
        await t.cmd('R-MAIN(config-if)#', 'tunnel mode ipsec ipv4');
        await t.cmd('R-MAIN(config-if)#', 'tunnel protection ipsec profile VTI_PROF');
        await tb.cmd('R-BRANCH(config)#', 'interface Tunnel1');
        await tb.cmd('R-BRANCH(config-if)#', 'ip address 10.0.0.2 255.255.255.252');
        await tb.cmd('R-BRANCH(config-if)#', 'tunnel source FastEthernet4');
        await tb.cmd('R-BRANCH(config-if)#', 'tunnel destination 1.1.1.2');
        await tb.cmd('R-BRANCH(config-if)#', 'tunnel mode ipsec ipv4');
        await tb.cmd('R-BRANCH(config-if)#', 'tunnel protection ipsec profile VTI_PROF', '%LINEPROTO-5-UPDOWN: Line protocol on Interface Tunnel1, changed state to up');
        ctx.link('R-MAIN', 'R-BRANCH', { type: 'tunnel', label: 'Tunnel1 · 10.0.0.0/30' });
        await t.cmd('R-MAIN(config)#', 'ip route 192.168.20.0 255.255.255.0 10.0.0.2');
        await tb.cmd('R-BRANCH(config)#', 'ip route 192.168.10.0 255.255.255.0 10.0.0.1');
        await t.cmd('R-MAIN#', 'ping 10.0.0.2');
        for (let i = 0; i < 2; i++) {
          await ctx.send('R-MAIN', 'R-BRANCH', { color: C.esp, label: 'ICMP 🔒' });
          await ctx.send('R-BRANCH', 'R-MAIN', { color: C.ok, label: 'Reply 🔒' });
        }
        t.out('Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to 10.0.0.2, timeout is 2 seconds:\n!!!!!\nSuccess rate is 100 percent (5/5), round-trip min/avg/max = 16/17/20 ms', 'ok');
        ctx.s.enc = 5; ctx.s.dec = 5;
      },
    },
    {
      title: 'Shifrlangan trafik: LAN A → LAN B',
      simple: 'Kompyuter oddiy paket yuboradi; tunnelga kirishda router uni seyfga soladi (ESP ••••), chiqishda filial routeri ochib beradi. Tajovuzkor nusxa olsa ham faqat “????” ko‘radi.',
      text: `<p>PC-A dan PC-B ga paket: R-MAIN uni <b>ESP</b> bilan o‘raydi — asl IP sarlavha va ma’lumot shifrlanadi, ustiga yangi sarlavha qo‘yiladi (<b>1.1.1.2 → 2.2.2.2</b>). R-BRANCH paketni ochib, asl ko‘rinishda LAN B ga uzatadi.</p>
      <p>Tajovuzkor endi faqat <b>shifrmatn</b> ko‘radi.</p>`,
      async run(ctx) {
        const sa = saTable(ctx);
        await ctx.view([0, 13, 17], [0, 0.5, -1]);
        for (let i = 0; i < 2; i++) {
          await vpnPacket(ctx, 'PC-A', 'PC-B', false);
          ctx.s.enc++; sa.set(0, ['#pkts encaps / encrypt', String(ctx.s.enc)]);
          await vpnPacket(ctx, 'PC-B', 'PC-A', true);
          ctx.s.dec++; sa.set(1, ['#pkts decaps / decrypt', String(ctx.s.dec)]);
        }
        ctx.d.Tajovuzkor.badge('faqat ••••', '#39ffd2');
        ctx.caption('Trafik himoyalangan: maxfiylik + yaxlitlik + autentifikatsiya', 'ok');
      },
    },
    {
      title: 'Tekshirish: show crypto ipsec sa',
      simple: 'show buyruqlari bilan tunnel holatini ko‘ramiz: “encaps” — nechta paket qulflandi, “decaps” — nechtasi ochildi. Raqamlar o‘sib borsa — tunnel ishlayapti.',
      text: `<p><code>show crypto ipsec sa</code> — tunnel holati va hisoblagichlar: <b>encaps</b> (shifrlangan chiquvchi) va <b>decaps</b> (ochilgan kiruvchi) paketlar soni o‘sib borishi tunnel ishlayotganini bildiradi. <code>show crypto isakmp sa</code> — 1-faza holati (QM_IDLE).</p>`,
      async run(ctx) {
        saTable(ctx);
        const t = ctx.term('main', 'R-MAIN — CLI');
        await ctx.focus('R-MAIN', 10, 6);
        await t.cmd('R-MAIN#', 'show crypto isakmp sa', 'dst             src             state          conn-id status\n2.2.2.2         1.1.1.2         QM_IDLE           1001 ACTIVE');
        await t.cmd('R-MAIN#', 'show crypto ipsec sa peer 2.2.2.2', `interface: Tunnel1\n    Crypto map tag: Tunnel1-head-0, local addr 1.1.1.2\n   current_peer 2.2.2.2 port 500\n     PERMIT, flags={origin_is_acl,}\n    #pkts encaps: ${ctx.s.enc}, #pkts encrypt: ${ctx.s.enc}, #pkts digest: ${ctx.s.enc}\n    #pkts decaps: ${ctx.s.dec}, #pkts decrypt: ${ctx.s.dec}, #pkts verify: ${ctx.s.dec}\n     inbound esp sas:  spi: 0x5A3C2B1F  transform: esp-3des esp-sha-hmac\n     outbound esp sas: spi: 0x8E14D07A  transform: esp-3des esp-sha-hmac`);
      },
    },
    {
      title: 'Xulosa',
      simple: 'ACL — eshikdagi qo‘riqchi, VPN — Internet ichidagi yopiq, qulflangan yo‘lak. Ikkalasi birga korxonani tashqi xavfdan himoya qiladi.',
      text: `<ul><li><b>Firewall/ACL</b>: chegarada faqat kerakli trafikka ruxsat, qolgani <code>deny ip any any log</code>.</li><li><b>IKE 1-faza</b>: <code>crypto isakmp policy</code> + umumiy kalit; <b>2-faza</b>: transform-set, IPsec profil.</li><li><b>VTI</b>: <code>interface Tunnel1</code>, <code>tunnel mode ipsec ipv4</code>, <code>tunnel protection</code>.</li><li>Tekshirish: <code>show crypto ipsec sa</code> — encaps/decaps.</li></ul>`,
      async run(ctx) {
        await ctx.view([0, 15, 19], [0, 0.5, -0.5], 1.6);
        await vpnPacket(ctx, 'PC-A', 'PC-B', false);
      },
    },
  ],
};
