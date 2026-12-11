// 2-amaliy: Kommutatorlarda dastlabki konfiguratsiya (Cisco IOS CLI)
const C = { con: 0x7cc8ff, icmp: 0x4aa3ff, reply: 0x35e0a1, save: 0xffb547 };

const MODES = [
  ['Switch&gt;', 'User EXEC', 'faqat ko‘rish: ping, show (cheklangan)'],
  ['Switch#', 'Privileged EXEC', 'barcha show, copy, reload, debug'],
  ['Switch(config)#', 'Global Configuration', 'qurilma bo‘yicha sozlamalar'],
  ['Switch(config-line)#', 'Line Configuration', 'console / vty liniyalari'],
  ['Switch(config-if)#', 'Interface Configuration', 'interfeys sozlamalari'],
];

function modes(ctx, cur, host = 'Switch') {
  const rows = MODES.map(([p, n, d], i) => `
    <div style="display:flex;gap:10px;align-items:center;padding:6px 8px;border-radius:8px;margin-bottom:4px;${i === cur ? 'background:rgba(74,163,255,.18);box-shadow:inset 3px 0 0 #4aa3ff' : 'opacity:.55'}">
      <code style="min-width:150px">${p.replace('Switch', host)}</code>
      <div><b style="font-size:12.5px">${n}</b><div style="font-size:11.5px;color:#9fb0c5">${d}</div></div>
    </div>`).join('');
  ctx.note('modes', 'CLI rejimlari (joriy rejim belgilangan)', rows + `<div style="font-size:11.5px;color:#6b7c92;margin-top:6px"><code>enable</code> ↑ · <code>configure terminal</code> ↑ · <code>exit</code> / <code>end</code> ↓</div>`, '⇅');
}

export default {
  kind: 'lab',
  num: 2,
  title: 'Kommutatorlarda dastlabki konfiguratsiya',
  subtitle: 'Konsol orqali ulanish, CLI rejimlari, hostname, parollar, boshqaruv IP va saqlash',
  tags: ['CLI', 'IOS', 'hostname', 'enable secret', 'VLAN 1', 'copy run start'],
  intro: {
    goal: "Yangi switch’ni qutidan chiqarib, unga matnli buyruqlar orqali nom, parollar va boshqaruv manzilini beramiz va sozlamalarni saqlaymiz.",
    analogy: "Yangi telefon sotib olganingizda avval unga nom berasiz, parol qo‘yasiz, Wi-Fi’ga ulaysiz va sozlamalarni saqlaysiz. Switch’ni sozlash ham xuddi shunday, faqat bu ishlar menyu emas, buyruqlar yozish orqali bajariladi.",
    learn: ["Switch’ga konsol kabeli orqali qanday ulaniladi", "CLI ning 3 asosiy rejimi (>, #, (config)#)", "Nom, parol va boshqaruv IP qanday beriladi", "Sozlamalar qanday saqlanadi va tekshiriladi"],
  },

  setup(ctx) {
    ctx.dev('pc', 'Admin-PC', [-5, 3.5]);
    ctx.dev('switch', 'Switch', [1, -1]);
    ctx.dev('pc', 'PC1', [6, 4], { ip: '192.168.1.10', prefix: 24 });
    ctx.link('Admin-PC', 'Switch', { type: 'console', label: 'konsol (RJ45 ↔ USB/DB9)' });
    ctx.link('PC1', 'Switch');
    ctx.d['Admin-PC'].screen.term(['PuTTY / Terminal', '9600 8N1'], 'Terminal');
    ctx.view([0.5, 8, 12.5], [0.5, 0.8, 0.5]);
    ctx.legend([{ color: '#7cc8ff', text: 'Konsol kabeli', line: true }, { color: '#2f6bd0', text: 'Ethernet (to‘g‘ri)', line: true }]);
  },

  steps: [
    {
      title: 'Konsol orqali ulanish',
      simple: "Yangi switch’da hali hech qanday sozlama yo‘q, shuning uchun unga kompyuterdan maxsus havorang konsol kabeli bilan to‘g‘ridan-to‘g‘ri ulanamiz. Ekranda terminal oynasi ochildi: <code>Switch&gt;</code> belgisi — biz “mehmon” rejimidamiz, faqat ko‘rish mumkin, o‘zgartirish mumkin emas.",
      text: `<p>Yangi kommutatorda hali IP manzil yo‘q, shuning uchun unga birinchi marta <b>konsol porti</b> orqali ulanamiz. Havo-rang <b>konsol kabeli</b> Admin-PC ni switchning Console portiga ulaydi.</p>
      <p>Terminal dasturi (Packet Tracer’da <b>Desktop → Terminal</b>, real hayotda PuTTY) sozlamalari: <code>9600 bit/s, 8 bit, parity yo‘q, 1 stop bit</code>.</p>`,
      async run(ctx) {
        modes(ctx, 0);
        const t = ctx.term('cli', 'Switch — konsol (CLI)');
        await ctx.send('Admin-PC', 'Switch', { color: C.con, label: 'CONSOLE', shape: 'bit' });
        t.out('Press RETURN to get started!', 'info');
        t.out('%LINK-5-CHANGED: Interface FastEthernet0/1, changed state to up');
        await ctx.wait(0.4);
        await t.cmd('Switch>', '', '');
        ctx.caption('Biz “mehmon” rejimidamiz (<b>User EXEC</b>) — belgisi <code>&gt;</code>, faqat ko‘rish mumkin');
      },
    },
    {
      title: 'enable: imtiyozli rejimga o‘tish',
      simple: "<code>?</code> — “qaysi buyruqlar bor?” deb yordam so‘rash. <code>enable</code> — “admin” rejimiga o‘tish, xuddi telefonda sozlamalarni parol bilan ochgandek. Endi belgi <code>#</code> ga o‘zgardi — bu imtiyozli rejim.",
      text: `<p><code>Switch&gt;</code> — <b>foydalanuvchi rejimi</b>: faqat oddiy tekshiruvlar. <code>enable</code> buyrug‘i bilan <b>imtiyozli rejimga</b> (<code>Switch#</code>) o‘tamiz.</p>
      <p>IOS qisqartmalarni tushunadi: <code>en</code>, <code>conf t</code>. <b>Tab</b> buyruqni to‘ldiradi, <b>?</b> yordam beradi.</p>`,
      async run(ctx) {
        modes(ctx, 0);
        const t = ctx.term('cli', 'Switch — konsol (CLI)');
        await t.cmd('Switch>', '?', 'Exec commands:\n  enable   Turn on privileged commands\n  ping     Send echo messages\n  show     Show running system information', 'yordam');
        await ctx.send('Admin-PC', 'Switch', { color: C.con, label: 'enable', shape: 'bit' });
        await t.cmd('Switch>', 'enable', '');
        modes(ctx, 1);
        ctx.caption('<code>Switch#</code> — endi “admin” rejimidamiz (Privileged EXEC)', 'ok');
      },
    },
    {
      title: 'configure terminal va hostname',
      simple: "<code>configure terminal</code> — “sozlash rejimiga kirish” (belgi <code>(config)#</code> bo‘ladi). <code>hostname SW1</code> — qurilmaga nom berish, xuddi telefoningizga “Ali telefoni” deb nom qo‘ygandek. Ekranda switch yorlig‘i SW1 ga o‘zgardi.",
      text: `<p><code>configure terminal</code> — <b>global konfiguratsiya</b> rejimi. Bu yerda qurilma bo‘yicha sozlamalar kiritiladi.</p>
      <p><code>hostname SW1</code> — qurilmaga nom beramiz. Prompt darhol <code>SW1(config)#</code> ga o‘zgaradi: tarmoqda bir nechta qurilma bo‘lganda qayerda ekanimizni bilamiz.</p>`,
      async run(ctx) {
        const t = ctx.term('cli', 'Switch — konsol (CLI)');
        modes(ctx, 1);
        await t.cmd('Switch#', 'configure terminal', 'Enter configuration commands, one per line.  End with CNTL/Z.');
        modes(ctx, 2);
        await ctx.send('Admin-PC', 'Switch', { color: C.con, label: 'hostname', shape: 'bit' });
        await t.cmd('Switch(config)#', 'hostname SW1', '');
        const sw = ctx.d['Switch'];
        sw.name = 'SW1';
        sw.updateLabel();
        sw.pulse(0x4aa3ff, 2);
        modes(ctx, 2, 'SW1');
        ctx.caption('Qurilma nomi: <b>SW1</b>', 'ok');
      },
    },
    {
      title: 'Parollar: enable secret, console, vty',
      simple: "Qurilmaga begona kirmasligi uchun 3 ta eshikka qulf qo‘yamiz: <code>enable secret</code> — admin rejimi paroli, <code>line console 0</code> — konsol kabeli orqali kirish paroli, <code>line vty 0 4</code> — tarmoq orqali masofadan kirish paroli. <code>login</code> — “parolni so‘ra” degani, <code>service password-encryption</code> — parollarni sozlamalar ichida yashirin (shifrlangan) saqlash.",
      text: `<p>Qurilmani himoyalash uchun parollar:</p>
      <ul><li><code>enable secret class</code> — imtiyozli rejimga kirish paroli (MD5/SHA bilan shifrlanadi).</li>
      <li><code>line console 0</code> + <code>password cisco</code> + <code>login</code> — konsol paroli.</li>
      <li><code>line vty 0 4</code> — Telnet/SSH orqali masofaviy kirish liniyalari (5 ta).</li>
      <li><code>service password-encryption</code> — konfiguratsiyadagi ochiq parollarni shifrlaydi.</li></ul>`,
      async run(ctx) {
        const t = ctx.term('cli', 'Switch — konsol (CLI)');
        modes(ctx, 2, 'SW1');
        await t.cmd('SW1(config)#', 'enable secret class', '', 'imtiyozli rejim paroli');
        await t.cmd('SW1(config)#', 'line console 0', '');
        modes(ctx, 3, 'SW1');
        await t.cmd('SW1(config-line)#', 'password cisco', '');
        await t.cmd('SW1(config-line)#', 'login', '');
        await t.cmd('SW1(config-line)#', 'exit', '');
        await t.cmd('SW1(config)#', 'line vty 0 4', '');
        await t.cmd('SW1(config-line)#', 'password cisco', '');
        await t.cmd('SW1(config-line)#', 'login', '');
        await t.cmd('SW1(config-line)#', 'exit', '');
        modes(ctx, 2, 'SW1');
        await t.cmd('SW1(config)#', 'service password-encryption', '');
        ctx.d['Switch'].badge('🔒 parol', '#ffb547');
        ctx.caption('Konsol, VTY va imtiyozli rejim parol bilan himoyalandi', 'ok');
      },
    },
    {
      title: 'Boshqaruv IP manzili (interface vlan 1)',
      simple: "Switch’ni keyinchalik tarmoq orqali masofadan boshqarish uchun unga manzil kerak. <code>interface vlan 1</code> — boshqaruv “eshigini” tanlash, <code>ip address</code> — unga manzil berish, <code>no shutdown</code> — eshikni ochish (yoqish), <code>ip default-gateway</code> — tashqariga chiqish yo‘lini ko‘rsatish.",
      text: `<p>Kommutator 2-sathda ishlaydi, uning portlarida IP yo‘q. Masofadan boshqarish uchun <b>virtual interfeys (SVI)</b> — <code>interface vlan 1</code> ga IP beriladi.</p>
      <p><code>no shutdown</code> — interfeysni yoqadi. <code>ip default-gateway</code> — boshqa tarmoqlardan boshqarish uchun shlyuz.</p>`,
      async run(ctx) {
        const t = ctx.term('cli', 'Switch — konsol (CLI)');
        modes(ctx, 2, 'SW1');
        await t.cmd('SW1(config)#', 'interface vlan 1', '');
        modes(ctx, 4, 'SW1');
        await t.cmd('SW1(config-if)#', 'ip address 192.168.1.2 255.255.255.0', '');
        await t.cmd('SW1(config-if)#', 'no shutdown', '%LINK-5-CHANGED: Interface Vlan1, changed state to up\n%LINEPROTO-5-UPDOWN: Line protocol on Interface Vlan1, changed state to up');
        await t.cmd('SW1(config-if)#', 'exit', '');
        modes(ctx, 2, 'SW1');
        await t.cmd('SW1(config)#', 'ip default-gateway 192.168.1.1', '');
        ctx.d['Switch'].set({ ip: '192.168.1.2', prefix: 24, gw: '192.168.1.1', vlan: 1 });
        ctx.d['Switch'].pulse(0x35e0a1, 2);
        ctx.caption('SW1 boshqaruv manzili: <b>192.168.1.2/24</b> (VLAN 1)', 'ok');
      },
    },
    {
      title: 'banner motd — ogohlantirish xabari',
      simple: "<code>banner motd</code> — kirishda chiqadigan e’lon, xuddi eshikka “Begonalarga kirish taqiqlanadi” deb yozib qo‘ygandek. Har kim qurilmaga ulanganda shu xabarni ko‘radi. <code>end</code> — sozlash rejimidan chiqish.",
      text: `<p><code>banner motd</code> (Message Of The Day) — qurilmaga ulangan har bir kishiga ko‘rsatiladigan matn. Odatda ruxsatsiz kirish taqiqlangani haqida ogohlantiriladi.</p>
      <p>Matn ajratuvchi belgi (masalan <code>#</code>) bilan boshlanadi va tugaydi.</p>`,
      async run(ctx) {
        const t = ctx.term('cli', 'Switch — konsol (CLI)');
        modes(ctx, 2, 'SW1');
        await t.cmd('SW1(config)#', 'banner motd # Ruxsatsiz kirish taqiqlanadi! #', '');
        await t.cmd('SW1(config)#', 'end', '%SYS-5-CONFIG_I: Configured from console by console');
        modes(ctx, 1, 'SW1');
        ctx.caption('Keyingi ulanishda xabar ko‘rinadi: <b>Ruxsatsiz kirish taqiqlanadi!</b>');
      },
    },
    {
      title: 'Saqlash: running-config → startup-config',
      simple: "Hozirgacha barcha sozlamalar vaqtinchalik xotirada (running-config) — tok o‘chsa yo‘qoladi, xuddi saqlanmagan Word hujjati kabi. <code>copy running-config startup-config</code> — ularni doimiy xotiraga saqlash. Endi qurilma o‘chib-yonsa ham sozlamalar joyida qoladi.",
      text: `<p>Barcha o‘zgarishlar <b>running-config</b> da — operativ xotirada (<b>RAM</b>) turadi va qurilma o‘chsa yo‘qoladi.</p>
      <p><code>copy running-config startup-config</code> (qisqasi <code>wr</code>) konfiguratsiyani <b>NVRAM</b> ga yozadi — qayta yuklanganda shu fayl o‘qiladi.</p>`,
      async run(ctx) {
        const t = ctx.term('cli', 'Switch — konsol (CLI)');
        modes(ctx, 1, 'SW1');
        const sw = ctx.d['Switch'];
        const p = sw.pos;
        const ram = ctx.label('<b>RAM</b><br><small>running-config</small>', [p.x - 1.6, 2.7, p.z], 'lbl big');
        const nv = ctx.label('<b>NVRAM</b><br><small>startup-config</small>', [p.x + 1.6, 2.7, p.z], 'lbl big');
        await t.cmd('SW1#', 'copy running-config startup-config', 'Destination filename [startup-config]?');
        const pkt = ctx.packet({ color: C.save, label: 'config', shape: 'seg' });
        pkt.setPos(new ctx.THREE.Vector3(p.x - 1.6, 2.2, p.z));
        await pkt.to(new ctx.THREE.Vector3(p.x + 1.6, 2.2, p.z), 1.2);
        pkt.remove();
        t.out('Building configuration...');
        t.out('[OK]', 'ok');
        nv.set('<b>NVRAM</b><br><small>startup-config ✓</small>');
        ctx.caption('Konfiguratsiya saqlandi — qayta yuklanganda ham qoladi', 'ok');
        await ctx.wait(1);
        ram.remove(); nv.remove();
      },
    },
    {
      title: 'Tekshirish: show buyruqlari',
      simple: "<code>show</code> buyruqlari — “ko‘rsat” degani, hech narsani o‘zgartirmaydi. <code>show ip interface brief</code> — portlar va ularning manzillari ro‘yxati, <code>show running-config</code> — barcha joriy sozlamalar. Shu orqali qilgan ishimiz to‘g‘riligini tekshiramiz.",
      text: `<p><code>show ip interface brief</code> — interfeyslar, IP manzillar va holati (up/down) qisqa jadvali.</p>
      <p><code>show running-config</code> — joriy konfiguratsiya. Parollar <code>service password-encryption</code> tufayli <b>7-tur</b> bilan shifrlangan.</p>`,
      async run(ctx) {
        const t = ctx.term('cli', 'Switch — konsol (CLI)');
        modes(ctx, 1, 'SW1');
        await t.cmd('SW1#', 'show ip interface brief', `Interface        IP-Address    OK? Method Status   Protocol
FastEthernet0/1  unassigned    YES manual up       up
FastEthernet0/2  unassigned    YES manual down     down
...
Vlan1            192.168.1.2   YES manual up       up`);
        await t.cmd('SW1#', 'show running-config', `hostname SW1
enable secret 5 $1$mERr$9cTjUIEqNGurQiFU.ZeCi1
service password-encryption
banner motd ^C Ruxsatsiz kirish taqiqlanadi! ^C
interface Vlan1
 ip address 192.168.1.2 255.255.255.0
ip default-gateway 192.168.1.1
line con 0
 password 7 0822455D0A16
 login
line vty 0 4
 password 7 0822455D0A16
 login`);
      },
    },
    {
      title: 'Ping orqali tekshirish',
      simple: "Oxirgi sinov: kompyuterdan switch manziliga ping yuboramiz — “Eshityapsanmi?”. Javob keldi — demak, switch tarmoqda ishlayapti va uni endi masofadan ham boshqarish mumkin.",
      text: `<p>Endi PC1 (192.168.1.10) kommutatorning boshqaruv manziliga <b>ping</b> yuboradi. Javob kelsa — SVI to‘g‘ri sozlangan va switchni masofadan (Telnet/SSH) boshqarish mumkin.</p>
      <p>Eslatma: birinchi ping ko‘pincha ARP tufayli yo‘qoladi.</p>`,
      async run(ctx) {
        const term = ctx.term('pc1', 'PC1 — Command Prompt');
        await ctx.view([3, 7, 12], [3, 0.8, 1.5]);
        await term.cmd('C:\\>', 'ping 192.168.1.2', 'Pinging 192.168.1.2 with 32 bytes of data:');
        await ctx.send('PC1', 'Switch', { color: 0xffb547, label: 'ARP ?', shape: 'frame' });
        term.out('Request timed out.', 'err');
        for (let i = 0; i < 3; i++) {
          await ctx.send('PC1', 'Switch', { color: C.icmp, label: 'Echo Req' });
          await ctx.send('Switch', 'PC1', { color: C.reply, label: 'Echo Reply' });
          term.out('Reply from 192.168.1.2: bytes=32 time<1ms TTL=255', 'ok');
        }
        term.out('Packets: Sent = 4, Received = 3, Lost = 1 (25% loss)', 'info');
        ctx.caption('SW1 tarmoqda javob bermoqda — dastlabki konfiguratsiya tayyor!', 'ok');
      },
    },
  ],
};
