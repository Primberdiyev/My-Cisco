// 5-amaliy: Inter-VLAN routing (router-on-a-stick, L3 switch SVI) va EIGRP
const V10 = '#4aa3ff', V20 = '#35e0a1';
const C = { v10: 0x4aa3ff, v20: 0x35e0a1, hello: 0xffb547, upd: 0xc38bff, bad: 0xff5d5d };

function paint(ctx) {
  for (const [n, v] of [['PC1', 10], ['PC2', 20], ['PC3', 10]]) {
    const c = v === 10 ? V10 : V20;
    ctx.d[n].ring(c);
    ctx.d[n].set({ vlan: v, vlanColor: c });
  }
}

export default {
  kind: 'lab',
  num: 5,
  title: 'Inter-VLAN routing',
  subtitle: 'Router-on-a-stick: subinterfeyslar va 802.1Q, L3 kommutator SVI, EIGRP bilan WAN',
  tags: ['Inter-VLAN', 'dot1Q', 'subinterface', 'SVI', 'EIGRP'],
  intro: {
    goal: 'Bir-biridan ajratilgan VLANlarni router yordamida “gaplashtiramiz”: buxgalteriya kompyuteri IT bo‘limidagi kompyuterga xabar yubora oladigan bo‘ladi.',
    analogy: 'Binoda alohida xonalar bor (VLANlar). Xonalar orasida xat tashish uchun ofis menejeri (router) kerak: u bir xonadan xatni olib, ustidagi yorliqni almashtiradi va boshqa xonaga olib boradi.',
    learn: ['Nima uchun turli VLANlar o‘zaro router’siz gaplasha olmasligini', 'Router-on-a-stick: bitta kabelda bir nechta “virtual” port sozlash', 'L3 switch yordamida xuddi shu ishni tezroq qilish', 'EIGRP yordamida routerlar marshrutlarni o‘zi o‘rganishini'],
  },

  setup(ctx) {
    ctx.dev('router', 'R1', [0, -5], { info: { 'G0/0.10': '192.168.10.1', 'G0/0.20': '192.168.20.1' } });
    ctx.dev('switch', 'SW1', [0, 0.5]);
    ctx.dev('pc', 'PC1', [-6, 6], { ip: '192.168.10.10', prefix: 24, gw: '192.168.10.1' });
    ctx.dev('pc', 'PC2', [0, 6.5], { ip: '192.168.20.10', prefix: 24, gw: '192.168.20.1' });
    ctx.dev('pc', 'PC3', [6, 6], { ip: '192.168.10.11', prefix: 24, gw: '192.168.10.1' });
    ctx.link('PC1', 'SW1');
    ctx.link('PC2', 'SW1');
    ctx.link('PC3', 'SW1');
    ctx.s.trunk = ctx.link('R1', 'SW1', { portA: 'G0/0', portB: 'Gi0/1', label: 'trunk 802.1Q' });
    paint(ctx);
    ctx.view([3, 10, 15], [1, 1, 0.5]);
    ctx.legend([
      { color: V10, text: 'VLAN 10 — 192.168.10.0/24' },
      { color: V20, text: 'VLAN 20 — 192.168.20.0/24' },
      { color: '#ffb547', text: 'EIGRP Hello' },
    ]);
  },

  steps: [
    {
      title: 'Muammo: VLANlar bir-biridan ajratilgan',
      simple: 'Hozir ekranda ko‘ryapsiz: VLAN 10 dagi PC1 VLAN 20 dagi PC2 ga xabar yubordi, lekin u yetib bormadi. Xonalar eshigi yopiq, va ular orasida xat tashuvchi “menejer” (router) hali sozlanmagan.',
      text: `<p>VLAN 10 va VLAN 20 — ikki xil <b>broadcast domen</b> va ikki xil <b>IP tarmoq</b>. Kommutator (L2) ular orasida paket o‘tkaza olmaydi.</p>
      <p>Tarmoqlarni bog‘lash — <b>3-sath</b> (marshrutlash) vazifasi. Yechimlar: <b>router-on-a-stick</b> yoki <b>L3 kommutator</b>.</p>`,
      async run(ctx) {
        await ctx.view([3, 10, 15], [1, 1, 0.5], 1.2);
        ctx.caption('PC1 (VLAN 10) → PC2 (VLAN 20): shlyuz hali sozlanmagan', 'bad');
        await ctx.route(['PC1', 'SW1'], { color: C.bad, label: 'Echo Req', sub: '→ 192.168.20.10', drop: true });
      },
    },
    {
      title: 'Kommutatorda trunk port',
      simple: 'Switch’ni routerga ulovchi kabelni “trunk” qilamiz — u ikkala VLAN xabarlarini bitta kabel orqali olib o‘tadi. Har bir xabar ustida “qaysi VLANdan” degan yorliq bo‘ladi.',
      text: `<p>Routerga ulangan <b>Gi0/1</b> porti <b>trunk</b> rejimiga o‘tkaziladi: bitta kabel orqali ikkala VLAN trafigi teg bilan routerga boradi.</p>`,
      async run(ctx) {
        const term = ctx.term('sw1', 'SW1 — CLI');
        await ctx.focus('SW1', 8, 4);
        await term.cmd('SW1(config)#', 'vlan 10', null, 'name SOTUV');
        await term.cmd('SW1(config-vlan)#', 'vlan 20', null, 'name IT');
        await term.cmd('SW1(config)#', 'interface range fa0/1, fa0/3');
        await term.cmd('SW1(config-if-range)#', 'switchport access vlan 10');
        await term.cmd('SW1(config-if-range)#', 'interface fa0/2');
        await term.cmd('SW1(config-if)#', 'switchport access vlan 20');
        await term.cmd('SW1(config-if)#', 'interface gi0/1');
        await term.cmd('SW1(config-if)#', 'switchport mode trunk', '%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/1, changed state to up');
        ctx.s.trunk.flash(0xffffff, 1);
        ctx.caption('Gi0/1 — trunk (VLAN 10, 20)', 'ok');
      },
    },
    {
      title: 'Routerda subinterfeyslar (router-on-a-stick)',
      simple: 'Routerning bitta haqiqiy porti bor, lekin biz uni ikkita “virtual” portga bo‘lamiz: biri VLAN 10 uchun, biri VLAN 20 uchun. Bitta eshikdan ikki xil xonaga xizmat ko‘rsatuvchi xodimga o‘xshaydi. Har bir virtual port o‘z VLANi uchun “chiqish eshigi” (shlyuz) bo‘ladi.',
      text: `<p>Bitta jismoniy <b>G0/0</b> interfeysi bir nechta mantiqiy <b>subinterfeys</b>ga bo‘linadi: <code>G0/0.10</code> va <code>G0/0.20</code>.</p>
      <p><code>encapsulation dot1Q N</code> — subinterfeys qaysi VLAN tegini qabul qilishini belgilaydi. Subinterfeys IP manzili — shu VLAN uchun <b>standart shlyuz</b>.</p>`,
      async run(ctx) {
        const term = ctx.term('r1', 'R1 — CLI');
        await ctx.focus('R1', 8, 4);
        await term.cmd('Router>', 'enable');
        await term.cmd('Router#', 'configure terminal');
        await term.cmd('Router(config)#', 'hostname R1');
        await term.cmd('R1(config)#', 'interface g0/0');
        await term.cmd('R1(config-if)#', 'no shutdown');
        await term.cmd('R1(config-if)#', 'interface g0/0.10');
        await term.cmd('R1(config-subif)#', 'encapsulation dot1Q 10');
        await term.cmd('R1(config-subif)#', 'ip address 192.168.10.1 255.255.255.0');
        ctx.d.R1.badge('G0/0.10', V10);
        await term.cmd('R1(config-subif)#', 'interface g0/0.20');
        await term.cmd('R1(config-subif)#', 'encapsulation dot1Q 20');
        await term.cmd('R1(config-subif)#', 'ip address 192.168.20.1 255.255.255.0');
        ctx.d.R1.badge('G0/0.20', V20);
        await term.cmd('R1(config-subif)#', 'end');
        const rt = ctx.table('rt', 'R1# show ip route', ['Kod', 'Tarmoq', 'Interfeys']);
        rt.rows([['C', '192.168.10.0/24', 'G0/0.10'], ['C', '192.168.20.0/24', 'G0/0.20']]);
        ctx.caption('R1 ikkala VLAN uchun shlyuz', 'ok');
      },
    },
    {
      title: 'Paket yo‘li: VLAN 10 → router → VLAN 20',
      simple: 'Ekranda paket yo‘lini kuzating: PC1 dan switch’ga, trunk orqali routerga boradi. Router yorliqni “10” dan “20” ga almashtiradi va xabarni yana o‘sha kabel orqali qaytarib, PC2 ga yuboradi. Endi bo‘limlar gaplasha oladi!',
      text: `<p>PC1 paketni shlyuzga (192.168.10.1) yuboradi. Trunkda kadr <b>tag 10</b> bilan routerga boradi. R1 uni <b>G0/0.10</b> da qabul qiladi, marshrut jadvaliga qarab <b>G0/0.20</b> ga yo‘naltiradi va <b>tag 20</b> bilan qaytaradi.</p>
      <p>Kadr o‘sha kabel bo‘ylab ikki marta o‘tadi — shuning uchun “tayoqchadagi router” deyiladi.</p>`,
      async run(ctx) {
        const rt = ctx.table('rt', 'R1# show ip route', ['Kod', 'Tarmoq', 'Interfeys']);
        const term = ctx.term('pc1', 'PC1 — Command Prompt');
        await ctx.view([4, 9, 14], [0, 1, 0]);
        await term.cmd('C:\\>', 'ping 192.168.20.10', 'Pinging 192.168.20.10 with 32 bytes of data:');
        const pkt = ctx.packet({ color: C.v10, label: 'VLAN 10', sub: '→ 192.168.20.10' });
        await ctx.send('PC1', 'SW1', { packet: pkt });
        pkt.setLabel('tag 10', '802.1Q');
        ctx.caption('Xabar ustida “VLAN 10” yorlig‘i bilan routerga boryapti');
        await ctx.send('SW1', 'R1', { packet: pkt });
        rt.flash(1);
        ctx.caption('Router yorliqni <b>10 → 20</b> ga almashtirdi va xabarni VLAN 20 ga yubordi');
        await ctx.wait(0.6);
        pkt.core.material.color.set(C.v20).multiplyScalar(2.2);
        pkt.setLabel('tag 20', '802.1Q');
        await ctx.send('R1', 'SW1', { packet: pkt });
        pkt.setLabel('VLAN 20', 'Echo Request');
        await ctx.send('SW1', 'PC2', { packet: pkt });
        pkt.remove();
        await ctx.route(['PC2', 'SW1', 'R1', 'SW1', 'PC1'], { color: C.v20, label: 'Echo Reply', hopDelay: 0.05 });
        term.out('Reply from 192.168.20.10: bytes=32 time<1ms TTL=127', 'ok');
        ctx.caption('Javob keldi! Paket yo‘lda bitta routerdan o‘tdi', 'ok');
      },
    },
    {
      title: 'Muqobil yechim: L3 kommutator va SVI',
      simple: 'Router o‘rniga “aqlli” switch (L3 switch) ishlatsa ham bo‘ladi: u switch ham, router ham. Xabar tashqariga chiqmasdan, qurilma ichida bir VLANdan boshqasiga o‘tadi — shuning uchun tezroq.',
      text: `<p>Katta tarmoqlarda <b>L3 (multilayer) kommutator</b> ishlatiladi. Har bir VLAN uchun virtual interfeys — <b>SVI</b> (<code>interface vlan 10</code>) yaratiladi va <code>ip routing</code> yoqiladi.</p>
      <p>Marshrutlash apparat darajasida (ASIC) bajariladi — router-on-a-stick’dan ancha tez va trunk “tor joyi” yo‘q.</p>`,
      async run(ctx) {
        if (!ctx.d.MLS) {
          ctx.dev('l3switch', 'MLS', [-9, -3], { info: { 'Vlan10': '192.168.10.1', 'Vlan20': '192.168.20.1' } });
          ctx.link('MLS', 'SW1', { portA: 'Gi0/1', portB: 'Gi0/2', label: 'trunk' });
        }
        ctx.s.trunk.state('down');
        const term = ctx.term('mls', 'MLS (3650) — CLI');
        await ctx.view([-3, 9, 13], [-4, 1, 0]);
        await term.cmd('MLS(config)#', 'ip routing');
        await term.cmd('MLS(config)#', 'interface vlan 10');
        await term.cmd('MLS(config-if)#', 'ip address 192.168.10.1 255.255.255.0');
        await term.cmd('MLS(config-if)#', 'interface vlan 20');
        await term.cmd('MLS(config-if)#', 'ip address 192.168.20.1 255.255.255.0');
        ctx.d.MLS.badge('SVI 10', V10);
        ctx.d.MLS.badge('SVI 20', V20);
        await term.cmd('MLS(config-if)#', 'interface gi0/1');
        await term.cmd('MLS(config-if)#', 'switchport trunk encapsulation dot1q');
        await term.cmd('MLS(config-if)#', 'switchport mode trunk');
        await ctx.route(['PC1', 'SW1', 'MLS'], { color: C.v10, label: 'tag 10', hopDelay: 0.05 });
        await ctx.route(['MLS', 'SW1', 'PC2'], { color: C.v20, label: 'tag 20', hopDelay: 0.05 });
        ctx.caption('MLS VLANlar orasida tez marshrutlaydi', 'ok');
      },
    },
    {
      title: 'WAN va EIGRP: qo‘shnilikni o‘rnatish',
      simple: 'Ikki router bir-biriga “salom” xabarlarini yuboradi va qo‘shni bo‘ladi. Keyin ular qaysi tarmoqlarni bilishini bir-biriga aytib beradi. Shunda marshrutlarni qo‘lda yozish shart emas — routerlar o‘zi o‘rganadi.',
      text: `<p>Filiallarni bog‘lash uchun <b>EIGRP</b> (Cisco, gibrid masofa-vektor protokoli) ishlatiladi. Router <code>router eigrp 100</code> va <code>network</code> buyruqlari bilan sozlanadi.</p>
      <p>Routerlar har 5 soniyada <b>Hello</b> paketlarini (multicast <b>224.0.0.10</b>) yuboradi va qo‘shnilik (adjacency) o‘rnatadi, so‘ng marshrut <b>Update</b>lari almashadi.</p>`,
      async run(ctx) {
        if (!ctx.d.R2) {
          ctx.dev('router', 'R2', [11, -5], { info: { 'S0/0/0': '40.0.1.2' }, role: 'Filial (TASHKENT)' });
          ctx.link('R1', 'R2', { type: 'serial', label: '40.0.1.0/30' });
        }
        const term = ctx.term('r1', 'R1 — CLI');
        await ctx.view([5.5, 9, 9], [5.5, 1, -4.5]);
        await term.cmd('R1(config)#', 'interface s0/0/0');
        await term.cmd('R1(config-if)#', 'ip address 40.0.1.1 255.255.255.252');
        await term.cmd('R1(config-if)#', 'no shutdown');
        await term.cmd('R1(config)#', 'router eigrp 100');
        await term.cmd('R1(config-router)#', 'network 192.168.10.0 0.0.0.255');
        await term.cmd('R1(config-router)#', 'network 192.168.20.0 0.0.0.255');
        await term.cmd('R1(config-router)#', 'network 40.0.1.0 0.0.0.3');
        await term.cmd('R1(config-router)#', 'no auto-summary');
        await Promise.all([
          ctx.send('R1', 'R2', { color: C.hello, label: 'Hello', sub: '224.0.0.10', shape: 'bit' }),
          ctx.send('R2', 'R1', { color: C.hello, label: 'Hello', sub: '224.0.0.10', shape: 'bit' }),
        ]);
        term.out('%DUAL-5-NBRCHANGE: IP-EIGRP 100: Neighbor 40.0.1.2 (Serial0/0/0) is up: new adjacency', 'info');
        ctx.linkOf('R1', 'R2').state('up', 'EIGRP adjacency');
        await Promise.all([
          ctx.send('R1', 'R2', { color: C.upd, label: 'Update', sub: '192.168.10.0, 20.0' }),
          ctx.send('R2', 'R1', { color: C.upd, label: 'Update', sub: '40.0.2.0/24' }),
        ]);
        const nb = ctx.table('nb', 'R1# show ip eigrp neighbors', ['H', 'Manzil', 'Interfeys', 'Hold', 'SRTT']);
        nb.rows([['0', '40.0.1.2', 'Se0/0/0', '13', '40']]);
        const rt = ctx.table('rt', 'R1# show ip route', ['Kod', 'Tarmoq', 'Interfeys']);
        rt.add(['C', '40.0.1.0/30', 'Se0/0/0']);
        rt.add(['D', '40.0.2.0/24 [90/2172416]', 'via 40.0.1.2']);
        ctx.caption('Jadvaldagi <b>D</b> harfi — bu yo‘lni router EIGRP orqali o‘zi o‘rgandi degani', 'ok');
      },
    },
    {
      title: 'Xulosa',
      simple: 'VLANlar tarmoqni xavfsiz bo‘laklarga ajratadi, router (yoki L3 switch) esa kerak bo‘lganda ular orasida “ko‘prik” bo‘ladi. EIGRP kabi protokollar esa routerlarga yo‘llarni o‘zi topishga yordam beradi.',
      text: `<ul><li>VLANlar o‘rtasidagi aloqa uchun <b>3-sath qurilmasi</b> kerak.</li><li><b>Router-on-a-stick</b>: <code>interface g0/0.10</code> + <code>encapsulation dot1Q 10</code> + IP (shlyuz).</li><li><b>L3 kommutator</b>: <code>ip routing</code> + <code>interface vlan N</code> (SVI).</li><li><b>EIGRP</b>: <code>router eigrp AS</code>, <code>network</code>; Hello → qo‘shnilik → Update. Marshrut kodi <b>D</b>, AD 90.</li></ul>`,
      async run(ctx) {
        await ctx.view([2, 12, 18], [1, 1, -1], 1.4);
        await ctx.route(['PC3', 'SW1', 'MLS', 'SW1', 'PC2'], { color: C.v10, label: 'IP', hopDelay: 0.05 });
      },
    },
  ],
};
