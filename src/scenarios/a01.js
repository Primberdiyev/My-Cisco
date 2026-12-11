// 1-amaliy: Cisco Packet Tracer / GNS3 muhitiga kirish
const C = { icmp: 0x4aa3ff, reply: 0x35e0a1, arp: 0xffb547 };

const DEVS = {
  end: [
    ['pc', 'PC0', [-9, 5], 'Ishchi stansiya: Desktop oynasida IP sozlash, Command Prompt, Web Browser.'],
    ['pc', 'Admin-PC', [-3, 6.5], 'Administrator kompyuteri — qurilmalarni konsol orqali sozlaydi.'],
    ['server', 'Server0', [-11, -1.5], 'Server: Services oynasida HTTP, DNS, DHCP, FTP, Email xizmatlari.'],
    ['laptop', 'Laptop0', [10, 6], 'Noutbuk: simsiz modul (WPC300N) o‘rnatib Wi-Fi ga ulanadi.'],
  ],
  net: [
    ['switch', 'SW0', [-4.5, -0.5], 'Kommutator (2960): bitta LAN ichida MAC manzil bo‘yicha kadrlarni uzatadi.'],
    ['router', 'R0', [1.5, -1], 'Marshrutizator (ISR 4331 / 2911): tarmoqlarni IP bo‘yicha bog‘laydi.'],
    ['router', 'R1', [7.5, -1], 'Ikkinchi marshrutizator — WAN (serial) orqali R0 ga ulanadi.'],
    ['ap', 'AP0', [11, 1], 'Simsiz kirish nuqtasi (Access Point): Wi-Fi mijozlarni simli tarmoqqa ulaydi.'],
    ['firewall', 'ASA0', [7.5, -6.5], 'Tarmoqlararo ekran (ASA 5506): trafikni qoidalar asosida filtrlaydi.'],
    ['cloud', 'Internet', [13, -7.5], 'Cloud (WAN emulyatsiyasi): provayder tarmog‘i yoki Internetni ifodalaydi.'],
  ],
};

const CABLES = [
  ['PC0', 'SW0', 'eth', 'Copper Straight-Through', 'turli qurilmalar: PC↔Switch, Switch↔Router'],
  ['Server0', 'SW0', 'eth', 'Copper Straight-Through', 'Server ↔ Switch'],
  ['SW0', 'R0', 'eth', 'Copper Straight-Through', 'Switch ↔ Router'],
  ['R1', 'ASA0', 'cross', 'Copper Cross-Over', 'bir xil turdagi qurilmalar: Router↔Router, Switch↔Switch, PC↔PC'],
  ['R0', 'R1', 'serial', 'Serial DCE/DTE', 'WAN ulanish (marshrutizatorlar orasida), DCE tomonda clock rate'],
  ['ASA0', 'Internet', 'fiber', 'Fiber (optik tola)', 'katta masofa va tezlik, GigabitEthernet SFP portlari'],
  ['Admin-PC', 'R0', 'console', 'Console (Rollover)', 'PC RS-232/USB ↔ qurilmaning Console porti — dastlabki sozlash'],
  ['R1', 'AP0', 'eth', 'Copper Straight-Through', 'Router ↔ Access Point'],
  ['AP0', 'Laptop0', 'wireless', 'Simsiz (Wi-Fi)', 'kabel yo‘q — radio kanal (2.4/5 GHz)'],
];

function addDevs(ctx, list) {
  for (const [k, n, p] of list) if (!ctx.d[n]) ctx.dev(k, n, p);
}

export default {
  kind: 'lab',
  num: 1,
  title: 'Cisco Packet Tracer / GNS3 muhitiga kirish',
  subtitle: 'Tarmoq simulyatorlari: qurilmalar paneli, kabel turlari, IP sozlash, Realtime va Simulation rejimlari',
  tags: ['Packet Tracer', 'GNS3', 'EVE-NG', 'kabellar', 'Simulation'],
  intro: {
    goal: "Tarmoq simulyatori nima ekanini, unda qanday qurilmalar va kabellar borligini hamda tarmoqni qanday sinab ko‘rishni ko‘ramiz.",
    analogy: "Simulyator — uchuvchilar uchun mashq qurilmasi kabi: haqiqiy samolyotni buzib qo‘yish xavfisiz, kompyuter ichida uchishni o‘rganasiz. Packet Tracer’da ham haqiqiy uskunalarsiz tarmoq qurib, sinab ko‘rasiz.",
    learn: ["Simulyator va emulyator farqi", "Qaysi qurilma nima uchun kerak", "Qaysi kabel qaysi qurilmalarni ulaydi", "Kompyuterga IP berish va paket yo‘lini kuzatish"],
  },

  setup(ctx) {
    ctx.view([1, 13, 19], [1, 0.5, -0.5]);
    ctx.s.ws = ctx.label('<b>Logical Workspace</b><br><small>qurilmalarni shu yerga sudrab tashlaymiz</small>', [0, 0.6, 0], 'lbl big');
  },

  steps: [
    {
      title: 'Tarmoq simulyatori va emulyatori',
      simple: "Simulyator haqiqiy qurilmaning “o‘xshatmasi” — tashqi ko‘rinishi va asosiy ishini taqlid qiladi (Packet Tracer). Emulyator esa haqiqiy qurilma dasturini kompyuterda ishga tushiradi (GNS3, EVE-NG) — bu haqiqatga yaqinroq, lekin kompyuterdan ko‘proq kuch talab qiladi.",
      text: `<p><b>Tarmoq simulyatori</b> — tarmoq ishlashini virtual muhitda <b>modellashtiruvchi</b> dastur (Cisco Packet Tracer). Qurilmalar dasturiy modellar, real OT emas.</p>
      <p><b>Emulyator</b> (GNS3, EVE-NG) esa <b>haqiqiy qurilma OT obrazlarini</b> (Cisco IOS, Juniper, Linux) ishga tushiradi — natija real uskunaga juda yaqin, lekin ko‘proq resurs talab qiladi.</p>`,
      async run(ctx) {
        const t = ctx.table('cmp', 'Simulyatorlar va emulyatorlar', ['Dastur', 'Turi', 'Xususiyati']);
        t.rows([
          ['Packet Tracer', 'simulyator', 'o‘quv, yengil, vizual'],
          ['GNS3', 'emulyator', 'real IOS, Dynamips/QEMU'],
          ['EVE-NG', 'emulyator', 'brauzer orqali, ko‘p vendor'],
          ['Boson NetSim', 'simulyator', 'CCNA/CCNP mashqlari'],
        ]);
        await ctx.view([1, 13, 19], [1, 0.5, -0.5], 1.2);
      },
    },
    {
      title: 'Oxirgi qurilmalar (End Devices)',
      simple: "Oxirgi qurilmalar — tarmoqdan foydalanuvchilar: kompyuter, noutbuk, server, printer, telefon. Ular ma’lumotni yaratadi yoki qabul qiladi — xuddi pochta tizimidagi xat yozuvchi va o‘quvchilar kabi. Ekranda ular birma-bir paydo bo‘lyapti.",
      text: `<p>Packet Tracer oynasining pastki chap qismida <b>qurilmalar paneli</b> joylashgan. <b>End Devices</b> bo‘limidan: PC, Laptop, Server, printer, IP telefon va h.k.</p>
      <p>Qurilma ustiga bosganda <b>Physical / Config / Desktop</b> (serverda <b>Services</b>) varaqlari ochiladi.</p>`,
      async run(ctx) {
        ctx.s.ws?.remove();
        const t = ctx.table('pal', 'Qurilmalar paneli', ['Qurilma', 'Vazifasi']);
        for (const [k, n, p, desc] of DEVS.end) {
          if (!ctx.d[n]) ctx.dev(k, n, p);
          ctx.d[n].pulse(0x35e0a1, 2);
          t.add([n, desc]);
          ctx.caption(`<b>${n}</b> — ${desc}`);
          await ctx.wait(0.9);
        }
      },
    },
    {
      title: 'Tarmoq qurilmalari (Network Devices)',
      simple: "Tarmoq qurilmalari — ma’lumotni yetkazuvchi “pochtachilar”: switch bitta bino ichida tarqatadi, router binolar va shaharlar orasida yo‘l tanlaydi, Wi-Fi nuqtasi esa simsiz ulaydi.",
      text: `<p><b>Network Devices</b> bo‘limi: Routers, Switches, Hubs, Wireless Devices, Security (ASA), WAN Emulation (Cloud).</p>
      <p>Har bir qurilma turli modellarga ega; modulli marshrutizatorlarga <b>Physical</b> varag‘ida qo‘shimcha modul (masalan, HWIC-2T serial) o‘rnatish mumkin — buning uchun avval qurilma o‘chiriladi.</p>`,
      async run(ctx) {
        addDevs(ctx, DEVS.end);
        const t = ctx.table('pal', 'Qurilmalar paneli', ['Qurilma', 'Vazifasi']);
        for (const [k, n, p, desc] of DEVS.net) {
          if (!ctx.d[n]) ctx.dev(k, n, p);
          ctx.d[n].pulse(0x4aa3ff, 2);
          t.add([n, desc]);
          ctx.caption(`<b>${n}</b> — ${desc}`);
          await ctx.wait(0.9);
        }
      },
    },
    {
      title: 'Kabel turlari (Connections)',
      simple: "Har bir ulanish uchun o‘z kabeli bor: oddiy (to‘g‘ri) kabel — kompyuterni switchga, kross kabel — bir xil qurilmalarni bir-biriga, serial — routerlarni uzoq masofada, optik — juda tez va uzoq ulash uchun, konsol kabeli — qurilmani sozlash uchun. Port chiroqlari ulanish holatini ko‘rsatadi: yashil — ishlayapti.",
      text: `<p><b>Connections</b> (chaqmoq belgisi) bo‘limida kabellar: <b>to‘g‘ri</b> (straight-through), <b>kross</b> (cross-over), <b>serial</b>, <b>optik</b>, <b>konsol</b>. “Automatically Choose Connection Type” ham bor.</p>
      <p>Qoida: <b>turli</b> qurilmalar (PC–Switch) — to‘g‘ri kabel; <b>bir xil</b> qurilmalar (Router–Router, PC–PC) — kross kabel. Zamonaviy portlar Auto-MDIX bilan buni avtomatik aniqlaydi.</p>`,
      async run(ctx) {
        addDevs(ctx, [...DEVS.end, ...DEVS.net]);
        const t = ctx.table('cab', 'Ulanishlar', ['Kabel', 'Qayerda ishlatiladi']);
        ctx.legend([
          { color: '#2f6bd0', text: 'To‘g‘ri (straight)', line: true }, { color: '#d8a01c', text: 'Kross (cross-over)', line: true },
          { color: '#c8352e', text: 'Serial (WAN)', line: true }, { color: '#ff8a1e', text: 'Optik tola', line: true },
          { color: '#7cc8ff', text: 'Konsol', line: true }, { color: '#5fd0ff', text: 'Simsiz', line: true },
        ]);
        for (const [a, b, type, name, use] of CABLES) {
          if (!ctx.linkOf(a, b)) ctx.link(a, b, { type, label: type === 'serial' ? 'DCE · clock rate 64000' : undefined });
          ctx.linkOf(a, b).flash(0xffffff, 0.8);
          t.add([name, use]);
          ctx.caption(`<b>${name}</b>: ${a} ↔ ${b}`);
          await ctx.wait(0.8);
        }
        ctx.caption('Port chiroqlari: <b>yashil</b> — ulanish ishlayapti, <b>to‘q sariq</b> — STP tekshiruvi, <b>qizil</b> — uzilgan');
      },
    },
    {
      title: 'Desktop → IP Configuration',
      simple: "Kompyuterga tarmoqda ishlashi uchun “manzil” berish kerak. Packet Tracer’da kompyuterni bosib, Desktop → IP Configuration oynasida IP manzil, maska va shlyuz (tashqariga chiqish eshigi) yoziladi. Ekranda PC0 ga 192.168.1.10 manzili berildi.",
      text: `<p>Kompyuterga manzil berish: <b>PC0 → Desktop → IP Configuration</b>. Statik (Static) yoki <b>DHCP</b> tanlanadi.</p>
      <p>Kiritiladi: <b>IPv4 Address</b>, <b>Subnet Mask</b>, <b>Default Gateway</b>, <b>DNS Server</b>.</p>`,
      async run(ctx) {
        addDevs(ctx, [...DEVS.end, ...DEVS.net]);
        for (const [a, b, type] of CABLES) if (!ctx.linkOf(a, b)) ctx.link(a, b, { type });
        await ctx.focus('PC0', 7, 3.5);
        const el = ctx.note('ipcfg', 'PC0 — Desktop › IP Configuration', `
          <div class="form">
            <div style="display:flex;gap:14px;font-size:12px"><label style="display:flex;gap:5px;align-items:center"><input type="radio" disabled> DHCP</label><label style="display:flex;gap:5px;align-items:center"><input type="radio" checked disabled> Static</label></div>
            <label>IPv4 Address<input id="f-ip" readonly></label>
            <label>Subnet Mask<input id="f-m" readonly></label>
            <label>Default Gateway<input id="f-g" readonly></label>
            <label>DNS Server<input id="f-d" readonly></label>
          </div>`, '🖥');
        const fill = async (id, v) => {
          const inp = el.querySelector(id);
          await ctx.tween(Math.min(0.05 * v.length, 0.8), (k) => (inp.value = v.slice(0, Math.round(k * v.length))), (k) => k);
        };
        await fill('#f-ip', '192.168.1.10');
        await fill('#f-m', '255.255.255.0');
        await fill('#f-g', '192.168.1.1');
        await fill('#f-d', '192.168.1.5');
        ctx.d['PC0'].set({ ip: '192.168.1.10', prefix: 24, gw: '192.168.1.1', dns: '192.168.1.5' });
        ctx.d['Server0'].set({ ip: '192.168.1.5', prefix: 24, role: 'DNS · HTTP' });
        ctx.d['R0'].set({ ip: '192.168.1.1' });
        ctx.d['PC0'].pulse(0x35e0a1, 2);
        ctx.caption('PC0: <b>192.168.1.10/24</b>, shlyuz 192.168.1.1', 'ok');
      },
    },
    {
      title: 'Realtime rejimi',
      simple: "Realtime — haqiqiy vaqt rejimi: hamma narsa bir zumda, odatdagidek sodir bo‘ladi. Ping buyrug‘i bilan “aloqa bormi?” deb tekshirdik — javob darhol keldi.",
      text: `<p>Odatiy <b>Realtime</b> rejimida tarmoq haqiqiy vaqtda ishlaydi: ping, veb sahifa ochish natijasi darhol ko‘rinadi.</p>
      <p>PC0 dan Command Prompt orqali Server0 ga <code>ping</code> yuboramiz.</p>`,
      async run(ctx) {
        await ctx.view([-6, 8, 11.5], [-6.5, 0.5, 1]);
        const term = ctx.term('pc0', 'PC0 — Command Prompt');
        await term.cmd('C:\\>', 'ping 192.168.1.5', 'Pinging 192.168.1.5 with 32 bytes of data:');
        for (let i = 0; i < 3; i++) {
          await ctx.route(['PC0', 'SW0', 'Server0'], { color: C.icmp, label: 'ICMP', dur: 0.6, hopDelay: 0 });
          await ctx.route(['Server0', 'SW0', 'PC0'], { color: C.reply, label: 'ICMP', dur: 0.6, hopDelay: 0 });
          term.out('Reply from 192.168.1.5: bytes=32 time<1ms TTL=128', 'ok');
        }
      },
    },
    {
      title: 'Simulation rejimi: paketni kuzatish',
      simple: "Simulation rejimi — sekinlashtirilgan kino: har bir paket qayerdan qayerga ketayotganini qadamma-qadam ko‘rasiz. Pastdagi Event List — bu sodir bo‘lgan voqealar ro‘yxati. Ekranda paket PC0 dan chiqib, manzilga borib, qaytib kelyapti.",
      text: `<p><b>Simulation</b> rejimida (o‘ng pastdagi sekundomer belgisi) vaqt to‘xtatiladi va har bir paket <b>hodisa (event)</b> sifatida qadamma-qadam ko‘rsatiladi. <b>Event List</b> da: vaqt, oldingi va joriy qurilma, protokol turi.</p>
      <p>Paket ustiga bosilsa — OSI qatlamlari bo‘yicha (In/Out Layers) batafsil ma’lumot chiqadi.</p>`,
      async run(ctx) {
        await ctx.view([-6, 8, 11.5], [-6.5, 0.5, 1]);
        ctx.caption('⏱ <b>Simulation</b> rejimi — Event List', 'warn');
        const ev = ctx.table('events', 'Event List', ['Vaqt (s)', 'Oldingi', 'Joriy', 'Turi']);
        const steps = [
          [['PC0', 'SW0'], C.arp, 'ARP', '0.000', '—', 'PC0'],
          [['SW0', 'Server0'], C.arp, 'ARP', '0.001', 'PC0', 'SW0'],
          [['Server0', 'SW0'], C.reply, 'ARP', '0.002', 'SW0', 'Server0'],
          [['SW0', 'PC0'], C.reply, 'ARP', '0.003', 'Server0', 'SW0'],
          [['PC0', 'SW0'], C.icmp, 'ICMP', '0.004', '—', 'PC0'],
          [['SW0', 'Server0'], C.icmp, 'ICMP', '0.005', 'PC0', 'SW0'],
          [['Server0', 'SW0'], C.reply, 'ICMP', '0.006', 'SW0', 'Server0'],
          [['SW0', 'PC0'], C.reply, 'ICMP', '0.007', 'Server0', 'SW0'],
        ];
        for (const [[a, b], col, type, tm, last, at] of steps) {
          ev.add([tm, last, at, `<span class="chip" style="--c:#${col.toString(16).padStart(6, '0')}">${type}</span>`]);
          await ctx.send(a, b, { color: col, label: type, shape: type === 'ARP' ? 'frame' : 'env', dur: 1.3 });
          await ctx.wait(0.25);
        }
        ctx.caption('Paket PC0 ga qaytdi — ✔ Last Status: <b>Successful</b>', 'ok');
      },
    },
    {
      title: 'Xulosa va topshiriq',
      simple: "Simulyatorda xato qilishdan qo‘rqmang — hech narsa buzilmaydi! Qurilmalarni joylashtiring, kabellar bilan ulang, IP bering va ping bilan tekshiring.",
      text: `<ul><li>Simulyator — o‘rganish va loyihalash uchun yengil vosita; emulyator — real OT bilan sinov.</li>
      <li>Qurilmalar panelidan tanlash → ishchi maydonga joylash → mos kabel bilan ulash.</li>
      <li>IP sozlash: <b>Desktop → IP Configuration</b>; tekshirish: <b>ping</b>, Simulation rejimi.</li></ul>
      <p><b>Topshiriq:</b> Packet Tracer’da shu topologiyani yarating va PC0 dan Server0 ga ping yuboring.</p>`,
      async run(ctx) {
        await ctx.view([1, 13, 19], [1, 0.5, -0.5], 1.4);
        await Promise.all([
          ctx.route(['PC0', 'SW0', 'R0', 'R1', 'ASA0', 'Internet'], { color: C.icmp, label: 'IP', hopDelay: 0.05 }),
          ctx.route(['Laptop0', 'AP0', 'R1'], { color: 0xc38bff, label: 'Wi-Fi', hopDelay: 0.05 }),
        ]);
      },
    },
  ],
};
