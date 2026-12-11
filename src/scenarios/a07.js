// 7-amaliy: Telnet va SSH orqali masofaviy boshqaruv
const C = { tcp: 0x4aa3ff, plain: 0xff5d5d, enc: 0x35e0a1, key: 0xffd04a, rep: 0x5fd0ff };

function capTable(ctx) {
  return ctx.table('cap', 'Tajovuzkor — Wireshark (ushlangan paketlar)', ['Prot.', 'Port', 'Ma’lumot'], '◉');
}

/** Admin → SW1 → R1, nusxasi SPAN orqali tajovuzkorga */
async function sniffed(ctx, label, sub, color, row, shape) {
  await ctx.send('Admin', 'SW1', { color, label, sub, shape });
  await Promise.all([
    ctx.send('SW1', 'R1', { color, label, sub, shape }),
    ctx.send('SW1', 'Hacker', { color, label, sub, shape }),
  ]);
  if (row) capTable(ctx).add(row, true, color === C.plain ? 'bad' : '');
}

export default {
  kind: 'lab',
  num: 7,
  title: 'Telnet va SSH orqali masofaviy boshqaruv',
  subtitle: 'VTY liniyalari, Telnet’ning ochiq matnli zaifligi, SSH: RSA kalitlar va shifrlangan seans',
  tags: ['Telnet', 'SSH', 'VTY', 'RSA', 'port 22/23'],
  intro: {
    goal: 'Routerni uzoqdan boshqarishning ikki usulini solishtiramiz: Telnet (parol ochiq ketadi) va SSH (hammasi shifrlangan), va tajovuzkor nimani ko‘ra olishini ko‘ramiz.',
    analogy: 'Telnet — otkritka yuborishga o‘xshaydi: pochtachi ham, boshqalar ham matnni o‘qiy oladi. SSH esa qulflangan seyf: kalit faqat sizda va qabul qiluvchida.',
    learn: ['Routerni tarmoq orqali boshqarish (VTY liniyalari)', 'Telnet nima uchun xavfli ekanini', 'SSH’ni bosqichma-bosqich sozlash', 'Telnet’ni o‘chirib, faqat SSH’ga ruxsat berish'],
  },

  setup(ctx) {
    ctx.dev('router', 'R1', [0, -5.5], { ip: '192.168.1.1', prefix: 24, role: 'Boshqariladigan qurilma' });
    ctx.dev('switch', 'SW1', [0, 0.5]);
    ctx.dev('pc', 'Admin', [-6.5, 6], { ip: '192.168.1.10', prefix: 24, gw: '192.168.1.1' });
    ctx.dev('hacker', 'Hacker', [6.5, 6], { ip: '192.168.1.66', role: 'Sniffer (SPAN port)' });
    ctx.link('Admin', 'SW1');
    ctx.link('Hacker', 'SW1', { label: 'SPAN / mirror' });
    ctx.link('SW1', 'R1', { portA: 'Gi0/1', portB: 'G0/0' });
    ctx.view([2, 10, 15], [0, 1, 0]);
    ctx.legend([
      { color: '#4aa3ff', text: 'TCP boshqaruv' },
      { color: '#ff5d5d', text: 'Ochiq matn (Telnet)' },
      { color: '#ffd04a', text: 'Kalit almashinuvi' },
      { color: '#35e0a1', text: 'Shifrlangan (SSH)' },
    ]);
  },

  steps: [
    {
      title: 'Masofaviy boshqaruv nima uchun kerak?',
      simple: 'Administrator har safar router oldiga borib kabel ulamasligi uchun uni o‘z kompyuteridan tarmoq orqali boshqaradi. Ekranda: admin kompyuteri, switch, router — va o‘ng tomonda tarmoqni “tinglab” o‘tirgan tajovuzkor.',
      text: `<p>Tarmoq administratori har bir router/switchga konsol kabeli bilan bormasdan, tarmoq orqali ulanib boshqaradi. Buning uchun <b>VTY</b> (virtual terminal) liniyalari ishlatiladi.</p>
      <p>Ikki protokol: <b>Telnet</b> (TCP 23, shifrlanmagan) va <b>SSH</b> (TCP 22, shifrlangan). Segmentda esa <b>tajovuzkor</b> ham bor — u kommutatorning ko‘zgu (SPAN) portidan trafikni tinglaydi.</p>`,
      async run(ctx) {
        await ctx.view([2, 10, 15], [0, 1, 0], 1.2);
        ctx.d.Hacker.pulse(0xff3b3b, 2);
      },
    },
    {
      title: 'Telnet’ni sozlash',
      simple: 'Routerga “tarmoq orqali kirishga ruxsat ber, lekin avval parol so‘ra” deb buyruq beramiz. Endi router uzoqdan ulanishlarni qabul qiladi.',
      text: `<p>R1 da VTY liniyalari (0–4, ya’ni 5 ta bir vaqtdagi seans) uchun parol o‘rnatiladi va <code>login</code> bilan tekshiruv yoqiladi. Privileged rejim uchun <code>enable secret</code> kerak.</p>`,
      async run(ctx) {
        const term = ctx.term('r1', 'R1 — CLI (konsol)');
        await ctx.focus('R1', 8, 4);
        await term.cmd('R1(config)#', 'interface g0/0');
        await term.cmd('R1(config-if)#', 'ip address 192.168.1.1 255.255.255.0');
        await term.cmd('R1(config-if)#', 'no shutdown');
        await term.cmd('R1(config-if)#', 'exit');
        await term.cmd('R1(config)#', 'enable secret class');
        await term.cmd('R1(config)#', 'line vty 0 4');
        await term.cmd('R1(config-line)#', 'password cisco');
        await term.cmd('R1(config-line)#', 'login');
        await term.cmd('R1(config-line)#', 'transport input telnet');
        await term.cmd('R1(config-line)#', 'end');
        ctx.d.R1.badge('Telnet :23', '#ff5d5d');
        ctx.caption('R1 Telnet ulanishlarini qabul qiladi', 'ok');
      },
    },
    {
      title: 'Telnet orqali ulanish',
      simple: 'Admin routerga ulanib, parolini yozdi. Ekranda qizil paketlarni kuzating: parol ochiq holda ketyapti, va tajovuzkor uni to‘liq o‘qib oldi — xuddi otkritkadagi yozuvni o‘qigandek.',
      text: `<p>Admin: <code>telnet 192.168.1.1</code>. Avval TCP <b>uch tomonlama qo‘l siqish</b> (SYN, SYN-ACK, ACK) port 23 ga, so‘ng parol so‘raladi.</p>
      <p>Diqqat: parol va barcha buyruqlar <b>ochiq matnda</b> uzatiladi!</p>`,
      async run(ctx) {
        const pc = ctx.term('admin', 'Admin — Command Prompt');
        await ctx.view([2, 10, 15], [0, 1, 0]);
        await pc.cmd('C:\\>', 'telnet 192.168.1.1', 'Trying 192.168.1.1 ...Open');
        await ctx.route(['Admin', 'SW1', 'R1'], { color: C.tcp, label: 'SYN', sub: ':23', hopDelay: 0.03 });
        await ctx.route(['R1', 'SW1', 'Admin'], { color: C.tcp, label: 'SYN-ACK', hopDelay: 0.03 });
        await ctx.route(['Admin', 'SW1', 'R1'], { color: C.tcp, label: 'ACK', hopDelay: 0.03 });
        await ctx.route(['R1', 'SW1', 'Admin'], { color: C.rep, label: 'Password:', hopDelay: 0.03 });
        pc.out('User Access Verification\n\nPassword: *****');
        ctx.caption('Parol yuborilmoqda…', 'warn');
        await sniffed(ctx, 'pass: cisco', 'TCP 23 · ochiq matn', C.plain, ['TELNET', '23', 'Password: <b>cisco</b>']);
        await pc.cmd('R1>', 'enable', 'Password: *****');
        await sniffed(ctx, 'pass: class', 'enable secret', C.plain, ['TELNET', '23', 'enable → <b>class</b>']);
        await pc.cmd('R1#', 'show running-config', 'Building configuration...');
        await sniffed(ctx, 'show run', 'buyruq', C.plain, ['TELNET', '23', 'show running-config']);
        ctx.caption('Tajovuzkor parollarni <b>to‘liq o‘qidi</b>!', 'bad');
        ctx.d.Hacker.badge('parol: cisco / class', '#ff5d5d');
      },
    },
    {
      title: 'Telnet’ning xavfi',
      simple: 'Tajovuzkor endi parolni biladi va routerga o‘zi kira oladi. Bu butun tarmoq kalitini begonaga berib qo‘yish bilan barobar. Shuning uchun Telnet bugun ishlatilmaydi.',
      text: `<p>Wireshark’da “Follow TCP Stream” bilan tajovuzkor butun seansni qayta tiklaydi: login, enable paroli, konfiguratsiya. Endi u qurilmani o‘zi boshqarishi mumkin.</p>
      <p>Telnet’ni faqat izolyatsiyalangan laboratoriyada ishlatish mumkin. Real tarmoqlarda — <b>faqat SSH</b>.</p>`,
      async run(ctx) {
        const h = ctx.term('hack', 'Hacker — terminal');
        await ctx.focus('Hacker', 8, 4);
        await h.cmd('root@kali:~#', 'telnet 192.168.1.1', 'Password: cisco\nR1> enable\nPassword: class');
        await ctx.route(['Hacker', 'SW1', 'R1'], { color: C.plain, label: 'login', sub: 'o‘g‘irlangan parol', hopDelay: 0.03 });
        ctx.d.R1.badge('buzildi!', '#ff5d5d');
        h.out('R1# ← to‘liq nazorat', 'err');
        ctx.caption('Qurilma tajovuzkor qo‘lida', 'bad');
      },
    },
    {
      title: 'SSH’ni sozlash',
      simple: 'Routerga shifrlash uchun maxsus kalitlar yaratamiz (crypto key generate rsa), foydalanuvchi va parol qo‘shamiz, va “faqat SSH orqali kirish mumkin” deymiz. Bu eshikka mustahkam qulf o‘rnatish kabi.',
      text: `<p>SSH uchun kerak: <b>hostname</b> va <b>domen nomi</b> (RSA kalit nomi uchun), <b>RSA kalit juftligi</b>, lokal foydalanuvchi va VTY da faqat SSH.</p>
      <p><code>crypto key generate rsa</code> — ochiq/yopiq kalit juftini yaratadi (SSH v2 uchun kamida 768, tavsiya 2048 bit).</p>`,
      async run(ctx) {
        ctx.d.R1.clearBadges();
        ctx.d.Hacker.clearBadges();
        const term = ctx.term('r1', 'R1 — CLI (konsol)');
        await ctx.focus('R1', 8, 4);
        await term.cmd('R1(config)#', 'hostname R1');
        await term.cmd('R1(config)#', 'ip domain-name tatu.uz');
        await term.cmd('R1(config)#', 'crypto key generate rsa', 'The name for the keys will be: R1.tatu.uz\nHow many bits in the modulus [512]: 1024\n% Generating 1024 bit RSA keys, keys will be non-exportable...[OK]\n%SSH-5-ENABLED: SSH 1.99 has been enabled');
        ctx.d.R1.pulse(C.key, 2);
        await term.cmd('R1(config)#', 'username admin secret Adm1n#2026');
        await term.cmd('R1(config)#', 'ip ssh version 2');
        await term.cmd('R1(config)#', 'line vty 0 4');
        await term.cmd('R1(config-line)#', 'transport input ssh');
        await term.cmd('R1(config-line)#', 'login local');
        await term.cmd('R1(config-line)#', 'end');
        ctx.d.R1.badge('SSH v2 :22', '#35e0a1');
        ctx.caption('R1 endi faqat SSH ulanishlarini qabul qiladi', 'ok');
      },
    },
    {
      title: 'SSH ulanish: kalit almashinuvi va shifrlash',
      simple: 'Avval admin va router bir-biriga “kalit” almashadi (sariq paketlar). Keyin hamma narsa shifrlangan holda (yashil paketlar) ketadi. Tajovuzkor paketlarni ushlasa ham, ichida faqat tushunarsiz belgilarni ko‘radi.',
      text: `<p><code>ssh -l admin 192.168.1.1</code>. Avval tomonlar algoritmlarni kelishadi, <b>Diffie-Hellman</b> orqali umumiy seans kaliti hosil qilinadi, server o‘z RSA kaliti bilan autentifikatsiyadan o‘tadi.</p>
      <p>Shundan keyin login, parol va buyruqlar <b>AES</b> bilan shifrlanadi — tajovuzkor faqat ma’nosiz baytlarni ko‘radi.</p>`,
      async run(ctx) {
        const pc = ctx.term('admin', 'Admin — Command Prompt');
        await ctx.view([2, 10, 15], [0, 1, 0]);
        await pc.cmd('C:\\>', 'ssh -l admin 192.168.1.1');
        await ctx.route(['Admin', 'SW1', 'R1'], { color: C.tcp, label: 'SYN', sub: ':22', hopDelay: 0.03 });
        await ctx.route(['R1', 'SW1', 'Admin'], { color: C.tcp, label: 'SYN-ACK', hopDelay: 0.03 });
        ctx.caption('Avval kalit almashiladi — shundan keyin hamma narsa shifrlanadi');
        await sniffed(ctx, 'KEXINIT', 'DH public', C.key, ['SSHv2', '22', 'Key Exchange Init'], 'key');
        await ctx.route(['R1', 'SW1', 'Admin'], { color: C.key, label: 'DH reply', sub: 'RSA host key', shape: 'key', hopDelay: 0.03 });
        ctx.d.Admin.badge('🔑 seans kaliti', '#ffd04a');
        ctx.d.R1.badge('🔑 seans kaliti', '#ffd04a');
        pc.out('Password: **********');
        ctx.caption('Parol endi shifrlangan holda ketadi');
        await sniffed(ctx, '9f3a…c2e1', 'AES-128-CTR', C.enc, ['SSHv2', '22', '9f 3a 7b e0 11 … c2 e1']);
        await pc.cmd('R1#', 'show running-config', 'Building configuration...');
        await sniffed(ctx, 'd7e4…08b2', 'shifrlangan', C.enc, ['SSHv2', '22', 'd7 e4 52 9c a1 … 08 b2']);
        ctx.d.Hacker.badge('faqat shovqin', '#6b7c92');
        ctx.caption('Tajovuzkor hech narsani o‘qiy olmadi', 'ok');
      },
    },
    {
      title: 'Telnet bloklangan',
      simple: 'Endi kimdir eski usulda (Telnet) kirmoqchi bo‘lsa, router eshikni ochmaydi: “Connection refused” — “ulanish rad etildi”.',
      text: `<p><code>transport input ssh</code> sababli R1 port 23 ga ulanishni rad etadi — tajovuzkorning eski usuli endi ishlamaydi.</p>
      <p>Qo‘shimcha himoya: <code>access-class</code> (VTY ga faqat admin tarmog‘idan), <code>login block-for</code> (parol tanlashga qarshi), <code>exec-timeout</code>.</p>`,
      async run(ctx) {
        const h = ctx.term('hack', 'Hacker — terminal');
        await ctx.view([3, 9, 13], [1, 1, -1]);
        await h.cmd('root@kali:~#', 'telnet 192.168.1.1');
        await ctx.route(['Hacker', 'SW1', 'R1'], { color: C.plain, label: 'SYN :23', drop: true, hopDelay: 0.03 });
        h.out('telnet: Unable to connect to remote host: Connection refused', 'err');
        ctx.caption('Port 23 yopiq — <b>Connection refused</b>', 'ok');
      },
    },
    {
      title: 'Taqqoslash: Telnet va SSH',
      simple: 'Xulosa oddiy: Telnet — ochiq otkritka (port 23), SSH — qulflangan seyf (port 22). Qurilmalarni har doim SSH orqali boshqaring.',
      text: `<p>SSH Telnet’ning to‘liq va xavfsiz o‘rnini bosadi. Tekshirish buyruqlari: <code>show ip ssh</code>, <code>show ssh</code>, <code>show users</code>.</p>`,
      async run(ctx) {
        const t = ctx.table('cmp', 'Telnet va SSH', ['Xususiyat', 'Telnet', 'SSH'], '⚖');
        t.rows([
          ['Port', 'TCP 23', 'TCP 22'],
          ['Shifrlash', '<span style="color:#ff5d5d">yo‘q</span>', '<span style="color:#35e0a1">AES, 3DES</span>'],
          ['Autentifikatsiya', 'faqat parol', 'parol / kalit'],
          ['Yaxlitlik', 'yo‘q', 'HMAC'],
          ['Server tasdiqi', 'yo‘q', 'RSA host key'],
          ['Qo‘llanish', 'laboratoriya', 'real tarmoq'],
        ]);
        const term = ctx.term('r1', 'R1 — CLI (konsol)');
        await ctx.view([2, 10, 15], [0, 1, 0]);
        await term.cmd('R1#', 'show ip ssh', 'SSH Enabled - version 2.0\nAuthentication timeout: 120 secs; Authentication retries: 3');
      },
    },
  ],
};
