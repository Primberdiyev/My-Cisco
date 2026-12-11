// 4-amaliy: VLAN loyihalash va qurish
const V10 = '#4aa3ff', V20 = '#35e0a1';
const C = { arp: 0xffb547, icmp: 0x4aa3ff, reply: 0x35e0a1, bad: 0xff5d5d, v10: 0x4aa3ff, v20: 0x35e0a1 };

const PCS = [
  ['PC1', 'SW1', [-10, 6], '192.168.10.11', 10],
  ['PC2', 'SW1', [-6, 6.5], '192.168.20.12', 20],
  ['PC3', 'SW1', [-2, 6], '192.168.10.13', 10],
  ['PC4', 'SW2', [2, 6], '192.168.20.14', 20],
  ['PC5', 'SW2', [6, 6.5], '192.168.10.15', 10],
  ['PC6', 'SW2', [10, 6], '192.168.20.16', 20],
];

function vlanTable(ctx) {
  return ctx.table('vlan', 'SW1# show vlan brief', ['VLAN', 'Nomi', 'Holat', 'Portlar'], '▦');
}

function paint(ctx) {
  for (const [n, , , , v] of PCS) {
    const c = v === 10 ? V10 : V20;
    ctx.d[n].ring(c);
    ctx.d[n].set({ vlan: v, vlanColor: c });
  }
}

export default {
  kind: 'lab',
  num: 4,
  title: 'VLAN loyihalash va qurish',
  subtitle: 'Bitta jismoniy tarmoqni mantiqiy VLANlarga bo‘lish, access va trunk portlar, 802.1Q teg',
  tags: ['VLAN', '802.1Q', 'trunk', 'access', 'broadcast'],
  intro: {
    goal: 'Bitta jismoniy tarmoqni bir nechta alohida “virtual” tarmoqqa (VLAN) bo‘lamiz va bo‘limlar bir-birining trafigini ko‘rmasligini tekshiramiz.',
    analogy: 'Katta ofis binosi: buxgalteriya va IT bo‘limi bitta koridorda o‘tirsa ham, har birining eshigi yopiq alohida xonasi bor. Buxgalteriyadagi e’lon faqat buxgalteriyada eshitiladi.',
    learn: ['Switch’da VLAN yaratish va unga nom berish', 'Kompyuter ulangan portni kerakli VLANga biriktirish', 'Ikki switch orasida trunk (umumiy yo‘lak) sozlash', 'VLANlar bir-biridan ajratilganini ping bilan tekshirish'],
  },

  setup(ctx) {
    ctx.dev('switch', 'SW1', [-6, 0]);
    ctx.dev('switch', 'SW2', [6, 0]);
    for (const [n, sw, pos, ip] of PCS) {
      ctx.dev('pc', n, pos, { ip, prefix: 24 });
      ctx.link(n, sw);
    }
    ctx.s.trunk = ctx.link('SW1', 'SW2', { portA: 'Gi0/1', portB: 'Gi0/1', type: 'cross', label: 'Gi0/1 ↔ Gi0/1' });
    ctx.view([0, 15, 21], [0, 0, 3.5]);
    ctx.legend([
      { color: V10, text: 'VLAN 10 — BUXGALTERIYA' },
      { color: V20, text: 'VLAN 20 — IT' },
      { color: '#ffb547', text: 'Broadcast (ARP)' },
    ]);
  },

  steps: [
    {
      title: 'Boshlang‘ich holat: hammasi VLAN 1 da',
      simple: 'Hozir ekranda ko‘ryapsiz: PC1 “hammaga” xabar yuboradi va u barcha kompyuterlarga yetib boradi. Bu katta zalda karnay orqali e’lon qilishga o‘xshaydi — hamma eshitadi, hatto kerak bo‘lmaganlar ham. Kompyuter ko‘p bo‘lsa, bunday shovqin tarmoqni sekinlashtiradi.',
      text: `<p>Ikkita <b>2960</b> kommutator va oltita kompyuter. Standart holatda barcha portlar <b>VLAN 1</b> (default) da — bu bitta katta <b>broadcast domeni</b>.</p>
      <p>PC1 ARP so‘rovi yuborsa, u <b>barcha</b> kompyuterlarga, hatto boshqa bo‘lim kompyuterlariga ham yetib boradi. Bu xavfsizlik va unumdorlik uchun yomon.</p>`,
      async run(ctx) {
        const t = vlanTable(ctx);
        t.rows([['1', 'default', 'active', 'Fa0/1-24, Gi0/1-2']]);
        await ctx.view([0, 15, 21], [0, 0, 3.5], 1.2);
        ctx.caption('PC1 “hammaga” xabar yubordi (broadcast) — u barcha kompyuterlarga yetadi');
        await ctx.send('PC1', 'SW1', { color: C.arp, label: 'ARP ?', shape: 'frame' });
        await Promise.all([
          ctx.send('SW1', 'PC2', { color: C.arp, label: 'ARP ?', shape: 'frame' }),
          ctx.send('SW1', 'PC3', { color: C.arp, label: 'ARP ?', shape: 'frame' }),
          ctx.route(['SW1', 'SW2'], { color: C.arp, label: 'ARP ?', shape: 'frame' }),
        ]);
        await ctx.flood('SW2', { color: C.arp, label: 'ARP ?', shape: 'frame' }, ['SW1']);
        ctx.caption('5 ta kompyuter o‘ziga kerak bo‘lmagan xabarni oldi', 'warn');
      },
    },
    {
      title: 'SW1 da VLAN yaratish',
      simple: 'Switch’ga buyruq yozib, ikkita “virtual xona” ochyapmiz: 10-raqamli xona — buxgalteriya, 20-raqamli — IT. Hozircha xonalar bo‘sh: hali hech bir kompyuter ularga kiritilmagan.',
      text: `<p>Global konfiguratsiya rejimida <code>vlan 10</code> va <code>vlan 20</code> yaratamiz va ularga nom beramiz. VLAN ma’lumotlari <b>vlan.dat</b> faylida saqlanadi.</p>`,
      async run(ctx) {
        const t = vlanTable(ctx);
        const term = ctx.term('sw1', 'SW1 — CLI');
        await ctx.focus('SW1', 8, 4);
        await term.cmd('Switch>', 'enable');
        await term.cmd('Switch#', 'configure terminal', 'Enter configuration commands, one per line.  End with CNTL/Z.');
        await term.cmd('Switch(config)#', 'hostname SW1');
        await term.cmd('SW1(config)#', 'vlan 10');
        await term.cmd('SW1(config-vlan)#', 'name BUXGALTERIYA');
        t.add(['10', 'BUXGALTERIYA', 'active', '—']);
        await term.cmd('SW1(config-vlan)#', 'vlan 20');
        await term.cmd('SW1(config-vlan)#', 'name IT');
        t.add(['20', 'IT', 'active', '—']);
        await term.cmd('SW1(config-vlan)#', 'exit');
        ctx.caption('VLAN 10 va VLAN 20 yaratildi — hali portlar biriktirilmagan', 'ok');
      },
    },
    {
      title: 'Access portlarni VLANga biriktirish',
      simple: 'Endi har bir kompyuter ulangan rozetkani (portni) kerakli xonaga biriktiramiz: “bu port — buxgalteriya, bu port — IT”. Ekranda kompyuterlar ostidagi rangli halqa ular qaysi VLANga tegishli ekanini ko‘rsatadi.',
      text: `<p><b>Access port</b> — faqat bitta VLANga tegishli port, odatda kompyuter ulanadi. <code>switchport mode access</code> va <code>switchport access vlan N</code> buyruqlari ishlatiladi.</p>
      <p>Bir nechta portni birdaniga sozlash uchun <code>interface range</code> qulay.</p>`,
      async run(ctx) {
        const t = vlanTable(ctx);
        const term = ctx.term('sw1', 'SW1 — CLI');
        await ctx.view([-6, 10, 14], [-6, 0, 3.5]);
        await term.cmd('SW1(config)#', 'interface range fa0/1, fa0/3');
        await term.cmd('SW1(config-if-range)#', 'switchport mode access');
        await term.cmd('SW1(config-if-range)#', 'switchport access vlan 10');
        for (const n of ['PC1', 'PC3']) { ctx.d[n].ring(V10); ctx.d[n].set({ vlan: 10, vlanColor: V10 }); ctx.d[n].pulse(C.v10); }
        await term.cmd('SW1(config-if-range)#', 'interface fa0/2');
        await term.cmd('SW1(config-if)#', 'switchport mode access');
        await term.cmd('SW1(config-if)#', 'switchport access vlan 20');
        ctx.d.PC2.ring(V20); ctx.d.PC2.set({ vlan: 20, vlanColor: V20 }); ctx.d.PC2.pulse(C.v20);
        await term.cmd('SW1(config-if)#', 'end');
        t.rows([
          ['1', 'default', 'active', 'Fa0/4-24, Gi0/2'],
          ['10', 'BUXGALTERIYA', 'active', 'Fa0/1, Fa0/3'],
          ['20', 'IT', 'active', 'Fa0/2'],
        ]);
        ctx.caption('PC1, PC3 → VLAN 10 · PC2 → VLAN 20', 'ok');
      },
    },
    {
      title: 'SW2 sozlamasi va trunk port',
      simple: 'Ikki switch’ni bog‘lovchi kabel ikkala bo‘lim xabarlarini tashishi kerak. Shuning uchun uni “trunk” qilamiz — bu ikki qavatni bog‘lovchi umumiy lift kabi. Har bir xabarga “men 10-xonadanman” degan yorliq (teg) yopishtiriladi.',
      text: `<p>SW2 da ham xuddi shu VLANlar yaratiladi. Kommutatorlar orasidagi ulanish <b>trunk</b> bo‘lishi kerak — u bir nechta VLAN trafigini tashiydi.</p>
      <p>Trunkda har bir kadrga <b>IEEE 802.1Q tegi</b> (4 bayt, VLAN ID) qo‘shiladi. Native VLAN (standart 1) tegsiz uzatiladi.</p>`,
      async run(ctx) {
        const term = ctx.term('sw2', 'SW2 — CLI');
        await ctx.view([0, 11, 16], [0, 0, 2.5]);
        await term.cmd('SW2(config)#', 'vlan 10', null, 'name BUXGALTERIYA');
        await term.cmd('SW2(config-vlan)#', 'vlan 20', null, 'name IT');
        await term.cmd('SW2(config)#', 'interface fa0/2');
        await term.cmd('SW2(config-if)#', 'switchport access vlan 10');
        await term.cmd('SW2(config-if)#', 'interface range fa0/1, fa0/3');
        await term.cmd('SW2(config-if-range)#', 'switchport access vlan 20');
        paint(ctx);
        await term.cmd('SW2(config-if-range)#', 'interface gi0/1');
        await term.cmd('SW2(config-if)#', 'switchport mode trunk', '%LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/1, changed state to up');
        const t1 = ctx.term('sw1', 'SW1 — CLI');
        await t1.cmd('SW1(config)#', 'interface gi0/1');
        await t1.cmd('SW1(config-if)#', 'switchport mode trunk');
        await t1.cmd('SW1(config-if)#', 'switchport trunk allowed vlan 10,20');
        ctx.s.trunk.setLabel('trunk 802.1Q · VLAN 10,20');
        ctx.s.trunk.flash(0xffffff, 1.2);
        ctx.caption('Switchlar orasidagi kabel endi <b>trunk</b> — ikkala VLAN xabarlarini tashiydi', 'ok');
      },
    },
    {
      title: 'Broadcast faqat o‘z VLANida qoladi',
      simple: 'Hozir ekranda ko‘ryapsiz: PC1 yana “hammaga” xabar yubordi, lekin endi u faqat o‘z bo‘limidagi (VLAN 10) kompyuterlarga yetdi. IT bo‘limi bu xabarni umuman olmadi — xonalar eshigi yopiq.',
      text: `<p>PC1 (VLAN 10) yana ARP broadcast yuboradi. Endi SW1 uni <b>faqat VLAN 10 portlariga</b> va trunkka uzatadi. Trunk orqali kadr <b>tag 10</b> bilan ketadi, SW2 tegni olib tashlab, faqat PC5 ga beradi.</p>
      <p>VLAN 20 kompyuterlari (PC2, PC4, PC6) bu kadrni umuman ko‘rmaydi.</p>`,
      async run(ctx) {
        await ctx.view([0, 15, 21], [0, 0, 3.5]);
        ctx.caption('PC1 (VLAN 10) → broadcast');
        await ctx.send('PC1', 'SW1', { color: C.v10, label: 'ARP ?', sub: 'VLAN 10', shape: 'frame' });
        await Promise.all([
          ctx.send('SW1', 'PC3', { color: C.v10, label: 'ARP ?', shape: 'frame' }),
          ctx.send('SW1', 'SW2', { color: C.v10, label: 'tag 10', sub: '802.1Q', shape: 'frame' }),
        ]);
        ctx.caption('SW2 yorliqni o‘qib, xabarni faqat VLAN 10 dagi PC5 ga beradi');
        await ctx.send('SW2', 'PC5', { color: C.v10, label: 'ARP ?', shape: 'frame' });
        for (const n of ['PC2', 'PC4', 'PC6']) ctx.d[n].badge('ko‘rmadi', '#6b7c92');
        ctx.caption('Broadcast domen kichraydi: VLAN 20 ta’sirlanmadi', 'ok');
        await ctx.wait(1.5);
        for (const n of ['PC2', 'PC4', 'PC6']) ctx.d[n].clearBadges();
      },
    },
    {
      title: 'Bir VLAN ichida ping: PC1 → PC5',
      simple: 'PC1 va PC5 turli switch’larda turibdi, lekin ikkalasi ham buxgalteriya (VLAN 10). Ping — “eshityapsanmi?” degan tekshiruv. Javob keldi: demak bir bo‘lim xodimlari turli qavatlarda bo‘lsa ham trunk orqali gaplasha oladi.',
      text: `<p>PC1 (192.168.10.11) va PC5 (192.168.10.15) turli kommutatorlarda, lekin <b>bitta VLAN</b>da. Kadr trunk orqali <b>tag 10</b> bilan o‘tadi — ping muvaffaqiyatli.</p>`,
      async run(ctx) {
        const term = ctx.term('pc1', 'PC1 — Command Prompt');
        await term.cmd('C:\\>', 'ping 192.168.10.15', 'Pinging 192.168.10.15 with 32 bytes of data:');
        const retag = (i, dev, pkt) => {
          if (dev === ctx.d.SW1 && i === 1) pkt.setLabel('tag 10', 'Echo Request');
          else if (i === 2) pkt.setLabel('Echo Req', 'VLAN 10');
        };
        const back = (i, dev, pkt) => {
          if (i === 1) pkt.setLabel('tag 10', 'Echo Reply');
          else if (i === 2) pkt.setLabel('Echo Reply', 'VLAN 10');
        };
        for (let k = 0; k < 2; k++) {
          await ctx.route(['PC1', 'SW1', 'SW2', 'PC5'], { color: C.icmp, label: 'Echo Req', sub: 'VLAN 10', onHop: retag, hopDelay: 0.05 });
          await ctx.route(['PC5', 'SW2', 'SW1', 'PC1'], { color: C.reply, label: 'Echo Reply', sub: 'VLAN 10', onHop: back, hopDelay: 0.05 });
          term.out('Reply from 192.168.10.15: bytes=32 time<1ms TTL=128', 'ok');
        }
        ctx.caption('VLAN 10 ichida aloqa bor — trunk ishlayapti', 'ok');
      },
    },
    {
      title: 'Turli VLANlar orasida aloqa yo‘q',
      simple: 'Endi buxgalteriyadagi kompyuter IT bo‘limidagi kompyuterga xabar yubormoqchi. Ekranda paket qizil rangda portlab yo‘qoladi: switch uni boshqa xonaga o‘tkazmaydi. Bu xavfsizlik uchun yaxshi; bo‘limlar orasida aloqa kerak bo‘lsa, router kerak bo‘ladi (keyingi mashg‘ulot).',
      text: `<p>Endi PC1 (VLAN 10) → PC2 (VLAN 20, 192.168.20.12). Ular <b>turli IP tarmoqlarda</b> va <b>turli VLANlarda</b>. Kommutator kadrni boshqa VLANga o‘tkazmaydi, marshrutizator esa yo‘q.</p>
      <p>Natija: <b>Request timed out</b>. VLANlar o‘rtasida aloqa uchun <b>Inter-VLAN routing</b> kerak (5-amaliy mashg‘ulot).</p>`,
      async run(ctx) {
        const term = ctx.term('pc1', 'PC1 — Command Prompt');
        await ctx.view([-6, 10, 14], [-6, 0, 3.5]);
        await term.cmd('C:\\>', 'ping 192.168.20.12', 'Pinging 192.168.20.12 with 32 bytes of data:');
        for (let k = 0; k < 2; k++) {
          ctx.caption('SW1: VLAN 10 kadri VLAN 20 portiga o‘tkazilmaydi', 'bad');
          await ctx.route(['PC1', 'SW1'], { color: C.bad, label: 'Echo Req', sub: '→ 192.168.20.12', drop: true });
          term.out('Request timed out.', 'err');
        }
        term.out('Packets: Sent = 2, Received = 0, Lost = 2 (100% loss)', 'info');
        ctx.d.PC2.badge('VLAN 20 — izolyatsiya', V20);
      },
    },
    {
      title: 'Tekshirish: show vlan brief va show interfaces trunk',
      simple: 'Oxirida switch’dan “qaysi xonalar bor va qaysi port qaysi xonada?” deb so‘raymiz. O‘ngdagi jadvalda natija chiqadi — bu ishimizni tekshirish uchun “ro‘yxat”.',
      text: `<p>Natijani tekshirish buyruqlari:</p><ul><li><code>show vlan brief</code> — VLANlar va ularga biriktirilgan portlar.</li><li><code>show interfaces trunk</code> — trunk portlar, ruxsat etilgan VLANlar, native VLAN.</li></ul>
      <p><b>VLAN afzalliklari:</b> xavfsizlik, broadcast trafikni kamaytirish, bo‘limlarni joylashuvdan qat’i nazar guruhlash, moslashuvchan boshqaruv.</p>`,
      async run(ctx) {
        const t = vlanTable(ctx);
        const term = ctx.term('sw1', 'SW1 — CLI');
        await ctx.view([0, 15, 21], [0, 0, 3.5]);
        await term.cmd('SW1#', 'show interfaces trunk', 'Port    Mode  Encapsulation  Status    Native vlan\nGi0/1   on    802.1q         trunking  1\n\nPort    Vlans allowed on trunk\nGi0/1   10,20');
        t.rows([
          ['1', 'default', 'active', 'Fa0/4-24, Gi0/2'],
          ['10', 'BUXGALTERIYA', 'active', 'Fa0/1, Fa0/3'],
          ['20', 'IT', 'active', 'Fa0/2'],
        ]);
        t.flash(1); t.flash(2);
        await term.cmd('SW1#', 'copy running-config startup-config', '[OK]');
        ctx.caption('VLAN tarmog‘i tayyor', 'ok');
      },
    },
  ],
};
