// 6-amaliy: Statik marshrutlashni sozlash
const C = { req: 0x4aa3ff, rep: 0x35e0a1, bad: 0xff5d5d, warn: 0xffb547, cfg: 0xc38bff };

function rtTable(ctx) {
  return ctx.table('rt', 'Marshrutlash jadvallari (show ip route)', ['Router', 'Kod', 'Tarmoq', 'Keyingi sakrash / interfeys'], '⇢');
}

export default {
  kind: 'lab',
  num: 6,
  title: 'Statik marshrutlashni sozlash',
  subtitle: 'Cisco CLI rejimlari, interfeyslarni sozlash, ip route, standart va zaxira (floating) marshrut',
  tags: ['CLI', 'ip route', 'static', 'default route', 'floating'],
  intro: {
    goal: 'Uchta routerni sozlab, chap tomondagi kompyuterdan o‘ng tomondagi kompyuterga yo‘lni qo‘lda ko‘rsatamiz (statik marshrut) va aloqa o‘rnatamiz.',
    analogy: 'Shaharlararo yo‘l ko‘rsatkichlari: har bir chorrahaga “Samarqandga — o‘ngga” degan belgi qo‘yilmasa, haydovchi qayerga burilishni bilmaydi. Statik marshrut — routerga qo‘lda qo‘yilgan shunday yo‘l belgisi.',
    learn: ['Router portlariga IP manzil berish va ularni yoqish', 'Router qaysi tarmoqlarni “o‘zi biladi”, qaysilarini bilmasligini', 'ip route buyrug‘i bilan yo‘l ko‘rsatish', 'Zaxira yo‘l va “boshqa hamma joyga” (default) yo‘lini sozlash'],
  },

  setup(ctx) {
    ctx.dev('pc', 'PC1', [-12, 4.5], { ip: '192.168.10.10', prefix: 24, gw: '192.168.10.1' });
    ctx.dev('router', 'R1', [-6.5, -0.5], { info: { 'G0/0': '192.168.10.1/24', 'S0/0/0': '10.0.0.1/30' } });
    ctx.dev('router', 'R2', [0, -3.5], { info: { 'S0/0/0': '10.0.0.2/30', 'S0/0/1': '10.0.0.5/30' } });
    ctx.dev('router', 'R3', [6.5, -0.5], { info: { 'G0/0': '192.168.30.1/24', 'S0/0/0': '10.0.0.6/30' } });
    ctx.dev('pc', 'PC2', [12, 4.5], { ip: '192.168.30.10', prefix: 24, gw: '192.168.30.1' });
    ctx.s.l1 = ctx.link('PC1', 'R1', { portB: 'G0/0', label: '192.168.10.0/24' });
    ctx.s.l2 = ctx.link('R1', 'R2', { type: 'serial', portA: 'S0/0/0', portB: 'S0/0/0', label: '10.0.0.0/30' });
    ctx.s.l3 = ctx.link('R2', 'R3', { type: 'serial', portA: 'S0/0/1', portB: 'S0/0/0', label: '10.0.0.4/30' });
    ctx.s.l4 = ctx.link('R3', 'PC2', { portA: 'G0/0', label: '192.168.30.0/24' });
    for (const k of ['l1', 'l2', 'l3', 'l4']) ctx.s[k].state('down');
    ctx.view([0, 15, 22], [0, 0, 1.5]);
    ctx.legend([
      { color: '#4aa3ff', text: 'ICMP Echo Request' },
      { color: '#35e0a1', text: 'ICMP Echo Reply' },
      { color: '#ff5d5d', text: 'Xato / tashlab yuborildi' },
    ]);
  },

  steps: [
    {
      title: 'Topologiya va vazifa',
      simple: 'Ekranda uchta router ketma-ket turibdi, chetlarida ikkita kompyuter. Kabellar ustidagi ✕ belgisi — hali hech narsa sozlanmagan, portlar o‘chiq. Vazifamiz: PC1 dan PC2 ga yo‘l ochish.',
      text: `<p>Uchta marshrutizator ketma-ket ulangan: chap tomonda <b>192.168.10.0/24</b>, o‘ng tomonda <b>192.168.30.0/24</b> lokal tarmog‘i. Routerlar orasida <b>Serial</b> kanallar (/30).</p>
      <p>Vazifa: interfeyslarni sozlash va <b>statik marshrutlar</b> yordamida PC1 dan PC2 ga aloqa o‘rnatish. Hozircha barcha interfeyslar o‘chiq (<b>administratively down</b>).</p>`,
      async run(ctx) {
        await ctx.view([0, 15, 22], [0, 0, 1.5], 1.2);
        ctx.note('modes', 'Cisco CLI rejimlari', `
          <div class="kv">
            <span>Router&gt;</span><span>User EXEC</span>
            <span>Router#</span><span>Privileged EXEC (enable)</span>
            <span>Router(config)#</span><span>Global Configuration</span>
            <span>Router(config-if)#</span><span>Interfeys rejimi</span>
            <span>Router(config-line)#</span><span>Liniya (console/vty)</span>
          </div>`, '⌘');
      },
    },
    {
      title: 'R1 ning dastlabki sozlamasi',
      simple: 'Routerga buyruqlar yozib: nom beramiz (R1), har bir portiga manzil yozamiz va portni yoqamiz (no shutdown). Parol qo‘yamiz va sozlamani saqlaymiz — aks holda router o‘chib-yonsa hammasi yo‘qoladi.',
      text: `<p>Rejimlar bo‘ylab harakat: <code>enable</code> → <code>configure terminal</code>. Qurilmaga nom, interfeyslarga IP manzil beriladi va <code>no shutdown</code> bilan yoqiladi.</p>
      <p>Konsol paroli, <code>enable password</code> va oxirida <code>copy running-config startup-config</code> — sozlamani NVRAM ga saqlash.</p>`,
      async run(ctx) {
        const term = ctx.term('r1', 'R1 — CLI');
        await ctx.focus('R1', 8, 4);
        await term.cmd('Router>', 'enable');
        await term.cmd('Router#', 'configure terminal', 'Enter configuration commands, one per line.  End with CNTL/Z.');
        await term.cmd('Router(config)#', 'hostname R1');
        await term.cmd('R1(config)#', 'interface gigabitEthernet0/0');
        await term.cmd('R1(config-if)#', 'ip address 192.168.10.1 255.255.255.0');
        await term.cmd('R1(config-if)#', 'no shutdown', '%LINK-5-CHANGED: Interface GigabitEthernet0/0, changed state to up');
        ctx.s.l1.state('up');
        ctx.s.l1.flash(0x35e0a1, 1);
        await term.cmd('R1(config-if)#', 'interface serial0/0/0');
        await term.cmd('R1(config-if)#', 'ip address 10.0.0.1 255.255.255.252');
        await term.cmd('R1(config-if)#', 'clock rate 64000', null, 'DCE tomon');
        await term.cmd('R1(config-if)#', 'no shutdown');
        await term.cmd('R1(config-if)#', 'line console 0');
        await term.cmd('R1(config-line)#', 'password cisco');
        await term.cmd('R1(config-line)#', 'login');
        await term.cmd('R1(config-line)#', 'exit');
        await term.cmd('R1(config)#', 'enable password class');
        await term.cmd('R1(config)#', 'end');
        await term.cmd('R1#', 'copy running-config startup-config', 'Destination filename [startup-config]?\nBuilding configuration...\n[OK]');
        ctx.caption('R1 sozlandi va saqlandi', 'ok');
      },
    },
    {
      title: 'R2, R3 va tekshirish: show ip interface brief',
      simple: 'Qolgan ikki router ham xuddi shunday sozlanadi. Endi har bir router faqat o‘ziga bevosita ulangan tarmoqlarni biladi — xuddi odam faqat o‘z mahallasidagi ko‘chalarni bilgani kabi. Jadvalda C harfi — “bevosita ulangan” degani.',
      text: `<p>R2 va R3 ham xuddi shunday sozlanadi. <code>show ip interface brief</code> barcha interfeyslar, IP manzillar va holatini (<b>up/up</b>) ko‘rsatadi.</p>
      <p>IP manzili berilgan va yoqilgan interfeys tarmog‘i jadvalga <b>C (connected)</b> marshrut sifatida avtomatik qo‘shiladi.</p>`,
      async run(ctx) {
        for (const k of ['l2', 'l3', 'l4']) { ctx.s[k].state('up'); ctx.s[k].flash(0x35e0a1, 1); }
        const term = ctx.term('r1', 'R1 — CLI');
        await ctx.view([0, 15, 22], [0, 0, 1.5]);
        await term.cmd('R1#', 'show ip interface brief',
          'Interface              IP-Address      OK? Method Status   Protocol\nGigabitEthernet0/0     192.168.10.1    YES manual up       up\nGigabitEthernet0/1     unassigned      YES unset  admin down down\nSerial0/0/0            10.0.0.1        YES manual up       up');
        const rt = rtTable(ctx);
        rt.rows([
          ['R1', 'C', '192.168.10.0/24', 'G0/0'],
          ['R1', 'C', '10.0.0.0/30', 'S0/0/0'],
          ['R2', 'C', '10.0.0.0/30', 'S0/0/0'],
          ['R2', 'C', '10.0.0.4/30', 'S0/0/1'],
          ['R3', 'C', '10.0.0.4/30', 'S0/0/0'],
          ['R3', 'C', '192.168.30.0/24', 'G0/0'],
        ]);
        ctx.caption('Har bir router hozircha faqat o‘ziga <b>bevosita ulangan</b> tarmoqlarni biladi');
      },
    },
    {
      title: 'Birinchi ping: marshrut yo‘q',
      simple: 'PC1 uzoqdagi PC2 ga xabar yubordi, lekin R1 bu manzilga qanday borishni bilmaydi — paket qizil bo‘lib yo‘qoladi. Haydovchi noma’lum shaharga borish yo‘lini topa olmadi.',
      text: `<p>PC1 → PC2 (192.168.30.10). Paket shlyuz R1 ga yetadi, lekin R1 jadvalida <b>192.168.30.0/24</b> yo‘q. Router paketni tashlaydi va ICMP <b>Destination host unreachable</b> qaytaradi.</p>`,
      async run(ctx) {
        const term = ctx.term('pc1', 'PC1 — Command Prompt');
        const rt = rtTable(ctx);
        await ctx.view([-8, 9, 13], [-8.5, 0, 2]);
        await term.cmd('C:\\>', 'ping 192.168.30.10', 'Pinging 192.168.30.10 with 32 bytes of data:');
        for (let k = 0; k < 2; k++) {
          await ctx.route(['PC1', 'R1'], { color: C.bad, label: 'Echo Req', sub: '→ 192.168.30.10', drop: true });
          rt.flash(0); rt.flash(1);
          ctx.caption('R1: “192.168.30.0 tarmog‘iga qanday boriladi?” — <b>bilmaydi</b>, paket tashlandi', 'bad');
          await ctx.send('R1', 'PC1', { color: C.warn, label: 'Unreachable', sub: 'ICMP type 3' });
          term.out('Reply from 192.168.10.1: Destination host unreachable.', 'err');
        }
      },
    },
    {
      title: 'Statik marshrutlarni qo‘shish',
      simple: 'Har bir routerga qo‘lda yo‘l belgisi qo‘yamiz: “192.168.30.0 tarmog‘iga borish uchun — qo‘shni routerga ber”. Yo‘l ikki tomonga ham kerak, aks holda javob qaytib kela olmaydi. Jadvalda yangi S (statik) qatorlar paydo bo‘ladi.',
      text: `<p>Sintaksis: <code>ip route &lt;tarmoq&gt; &lt;maska&gt; &lt;keyingi sakrash yoki chiqish interfeysi&gt;</code>.</p>
      <p>Har bir router <b>bevosita ulanmagan</b> har bir tarmoq uchun marshrut bilishi kerak — <b>ikki yo‘nalishda</b> ham (javob ham qaytishi kerak!). Statik marshrut kodi — <b>S</b>, AD = 1.</p>`,
      async run(ctx) {
        const rt = rtTable(ctx);
        const t1 = ctx.term('r1', 'R1 — CLI');
        await ctx.view([0, 15, 22], [0, 0, 1.5]);
        await t1.cmd('R1(config)#', 'ip route 192.168.30.0 255.255.255.0 10.0.0.2');
        await t1.cmd('R1(config)#', 'ip route 10.0.0.4 255.255.255.252 10.0.0.2');
        rt.add(['R1', 'S', '192.168.30.0/24 [1/0]', 'via 10.0.0.2'], true, 'ok');
        rt.add(['R1', 'S', '10.0.0.4/30 [1/0]', 'via 10.0.0.2'], true, 'ok');
        ctx.d.R1.pulse(C.cfg);
        const t2 = ctx.term('r2', 'R2 — CLI');
        await t2.cmd('R2(config)#', 'ip route 192.168.10.0 255.255.255.0 10.0.0.1');
        await t2.cmd('R2(config)#', 'ip route 192.168.30.0 255.255.255.0 10.0.0.6');
        rt.add(['R2', 'S', '192.168.10.0/24 [1/0]', 'via 10.0.0.1'], true, 'ok');
        rt.add(['R2', 'S', '192.168.30.0/24 [1/0]', 'via 10.0.0.6'], true, 'ok');
        ctx.d.R2.pulse(C.cfg);
        const t3 = ctx.term('r3', 'R3 — CLI');
        await t3.cmd('R3(config)#', 'ip route 192.168.10.0 255.255.255.0 10.0.0.5');
        await t3.cmd('R3(config)#', 'ip route 10.0.0.0 255.255.255.252 10.0.0.5');
        rt.add(['R3', 'S', '192.168.10.0/24 [1/0]', 'via 10.0.0.5'], true, 'ok');
        rt.add(['R3', 'S', '10.0.0.0/30 [1/0]', 'via 10.0.0.5'], true, 'ok');
        ctx.d.R3.pulse(C.cfg);
        ctx.caption('Barcha routerlar endi to‘liq topologiyani biladi', 'ok');
      },
    },
    {
      title: 'Ping muvaffaqiyatli',
      simple: 'Endi ekranda paket butun yo‘lni bosib o‘tib PC2 ga yetadi va javob qaytib keladi. Yo‘l belgilari ishladi!',
      text: `<p>Endi paket har bir routerda jadval bo‘yicha keyingi sakrashga uzatiladi: R1 → 10.0.0.2 (R2) → 10.0.0.6 (R3) → PC2. Javob teskari yo‘ldan qaytadi.</p>
      <p>TTL=125: 128 dan uchta routerda 1 tadan kamaydi.</p>`,
      async run(ctx) {
        const term = ctx.term('pc1', 'PC1 — Command Prompt');
        const rt = rtTable(ctx);
        await ctx.view([0, 15, 22], [0, 0, 1.5]);
        await term.cmd('C:\\>', 'ping 192.168.30.10', 'Pinging 192.168.30.10 with 32 bytes of data:');
        const hl = (i, dev) => {
          const idx = { R1: 6, R2: 9, R3: 5 }[dev.name];
          if (idx >= 0) rt.mark(idx);
        };
        for (let k = 0; k < 2; k++) {
          await ctx.route(['PC1', 'R1', 'R2', 'R3', 'PC2'], { color: C.req, label: 'Echo Req', sub: '→ 192.168.30.10', onHop: hl, hopDelay: 0.25 });
          await ctx.route(['PC2', 'R3', 'R2', 'R1', 'PC1'], { color: C.rep, label: 'Echo Reply', hopDelay: 0.05 });
          term.out('Reply from 192.168.30.10: bytes=32 time=2ms TTL=125', 'ok');
        }
        rt.mark(-1);
        ctx.caption('Statik marshrutlash ishlayapti', 'ok');
      },
    },
    {
      title: 'Standart marshrut (default route)',
      simple: 'Har bir manzil uchun alohida belgi yozish noqulay. “Bilmagan hamma joyingga — shu yo‘ldan bor” degan umumiy belgi qo‘yamiz (0.0.0.0/0). Uydan chiqishda “qayerga bo‘lsa ham avval katta ko‘chaga chiq” deyilgani kabi.',
      text: `<p><b>Tupik (stub)</b> routerlar uchun barcha noma’lum manzillarni bitta yo‘nalishga yuborish qulay: <code>ip route 0.0.0.0 0.0.0.0 10.0.0.2</code>.</p>
      <p>Jadvalda u <b>S*</b> (gateway of last resort) sifatida ko‘rinadi va eng oxirgi tanlanadi (prefiks /0).</p>`,
      async run(ctx) {
        const rt = rtTable(ctx);
        const t1 = ctx.term('r1', 'R1 — CLI');
        await ctx.focus('R1', 9, 5);
        await t1.cmd('R1(config)#', 'no ip route 192.168.30.0 255.255.255.0 10.0.0.2');
        await t1.cmd('R1(config)#', 'no ip route 10.0.0.4 255.255.255.252 10.0.0.2');
        await t1.cmd('R1(config)#', 'ip route 0.0.0.0 0.0.0.0 10.0.0.2');
        rt.set(6, ['R1', 'S*', '0.0.0.0/0 [1/0]', 'via 10.0.0.2']);
        rt.set(7, ['R1', '—', '(o‘chirildi)', '—']);
        await t1.cmd('R1#', 'show ip route | include Gateway', 'Gateway of last resort is 10.0.0.2 to network 0.0.0.0');
        await ctx.route(['PC1', 'R1', 'R2'], { color: C.req, label: '→ 8.8.8.8', sub: 'S* orqali', hopDelay: 0.1 });
        ctx.caption('Noma’lum manzil → standart marshrut → R2', 'ok');
      },
    },
    {
      title: 'Zaxira (floating) statik marshrut',
      simple: 'R1 va R3 orasida qo‘shimcha zaxira kabel bor. Biz unga “faqat asosiy yo‘l yopilsa ishlat” degan yo‘l belgisini qo‘yamiz. Ekranda asosiy kabel uziladi — va trafik avtomatik zaxira yo‘l orqali ketadi. Asosiy ko‘prik yopilsa aylanma yo‘ldan yurgandek.',
      text: `<p>R1 va R3 orasida qo‘shimcha zaxira kanal bor. Unga <b>administrativ masofa</b> (AD) kattaroq — masalan 200 — berilsa, asosiy marshrut ishlab turganda u jadvalga tushmaydi.</p>
      <p>Asosiy kanal uzilganda zaxira marshrut avtomatik faollashadi: <code>ip route 192.168.30.0 255.255.255.0 10.0.0.10 200</code>.</p>`,
      async run(ctx) {
        if (!ctx.s.backup) ctx.s.backup = ctx.link('R1', 'R3', { portA: 'G0/1', portB: 'G0/1', type: 'fiber', label: 'zaxira 10.0.0.8/30', bend: 1.8 });
        const rt = rtTable(ctx);
        const t1 = ctx.term('r1', 'R1 — CLI');
        await ctx.view([0, 15, 21], [0, 0, 2]);
        await t1.cmd('R1(config)#', 'ip route 192.168.30.0 255.255.255.0 10.0.0.2');
        await t1.cmd('R1(config)#', 'ip route 192.168.30.0 255.255.255.0 10.0.0.10 200', null, 'AD=200');
        rt.set(7, ['R1', 'S', '192.168.30.0/24 [1/0]', 'via 10.0.0.2']);
        ctx.caption('Asosiy kanal uzildi!', 'bad');
        ctx.s.l2.state('down');
        await t1.cmd('R1#', '', '%LINK-3-UPDOWN: Interface Serial0/0/0, changed state to down');
        rt.set(7, ['R1', 'S', '192.168.30.0/24 [200/0]', 'via 10.0.0.10']);
        ctx.caption('Zaxira yo‘l ishga tushdi: trafik aylanma kabel orqali ketyapti', 'warn');
        await ctx.route(['PC1', 'R1', 'R3', 'PC2'], { color: C.req, label: 'Echo Req', sub: 'zaxira yo‘l', hopDelay: 0.1 });
        await ctx.route(['PC2', 'R3', 'R1', 'PC1'], { color: C.rep, label: 'Echo Reply', hopDelay: 0.05 });
      },
    },
    {
      title: 'Xulosa',
      simple: 'Statik marshrut — routerga qo‘lda yozilgan yo‘l ko‘rsatkichi. Kichik tarmoqlar uchun oddiy va ishonchli, lekin tarmoq o‘zgarsa, belgilarni ham qo‘lda o‘zgartirish kerak.',
      text: `<ul><li>Rejimlar: <code>&gt;</code> User, <code>#</code> Privileged, <code>(config)#</code> Global.</li><li>Interfeys: <code>ip address</code> + <code>no shutdown</code>; saqlash: <code>copy run start</code>.</li><li>Statik marshrut: <code>ip route tarmoq maska next-hop [AD]</code>; ikki tomonlama kerak.</li><li><b>S*</b> — standart marshrut, floating — AD kattaroq zaxira.</li><li>Tekshirish: <code>show ip route</code>, <code>show ip interface brief</code>, <code>ping</code>, <code>traceroute</code>.</li></ul>`,
      async run(ctx) {
        ctx.s.l2.state('up');
        await ctx.view([0, 15, 22], [0, 0, 1.5], 1.4);
        await ctx.route(['PC1', 'R1', 'R2', 'R3', 'PC2'], { color: C.req, label: 'IP', hopDelay: 0.05 });
      },
    },
  ],
};
