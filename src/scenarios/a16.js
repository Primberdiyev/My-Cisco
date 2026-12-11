// 16-amaliy: Pochta xizmati (SMTP, POP3/IMAP) va tarmoqni monitoring qilish
const C = { smtp: 0x4aa3ff, rep: 0x35e0a1, dns: 0xffb547, pop: 0xc38bff, mon: 0x5fd0ff };
const LEFT = ['PC-Ali', 'SW0', 'Mail-tatu'];

export default {
  kind: 'lab',
  num: 16,
  title: 'Pochta xizmati va tarmoqni monitoring qilish',
  subtitle: 'SMTP orqali xat yuborish, MX yozuvi, POP3/IMAP bilan qabul qilish, kanal yuklamasi va hodisalar jurnali',
  tags: ['E-mail', 'SMTP 25', 'POP3 110', 'IMAP 143', 'MX', 'Monitoring'],
  intro: {
    goal: 'Ikki xil domendagi foydalanuvchilar o‘rtasida elektron xat yuborishni sozlaymiz va xat yo‘lini kuzatamiz; so‘ng tarmoq ishini monitoring qilishni o‘rganamiz.',
    analogy: 'E-mail — oddiy pochta: siz xatni o‘z pochta bo‘limingizga topshirasiz (SMTP), bo‘lim uni qabul qiluvchining bo‘limiga jo‘natadi, qabul qiluvchi esa o‘z bo‘limidan xatni olib ketadi (POP3).',
    learn: ['Serverda pochta xizmatini va foydalanuvchilarni sozlash', 'Kompyuterda pochta dasturini sozlash', 'Xat yuborish (SMTP) va olish (POP3/IMAP) farqini tushuntirish', 'Tarmoq holatini kuzatish: qurilmalar ishlayaptimi, kanal qanchalik band'],
  },

  setup(ctx) {
    ctx.dev('pc', 'PC-Ali', [-14, 5], { ip: '10.0.0.20', prefix: 8, gw: '10.0.0.1', info: { email: 'ali@tatu.uz' } });
    ctx.dev('switch', 'SW0', [-9.5, 1]);
    ctx.dev('server', 'Mail-tatu', [-13.5, -3.5], { ip: '10.0.0.10', role: 'SMTP · POP3 tatu.uz' });
    ctx.dev('server', 'DNS', [-8, -5], { ip: '10.0.0.5', role: 'DNS' });
    ctx.dev('router', 'Router0', [-3.5, -1.5], { ip: '10.0.0.1', info: { 'S0/1/0': '20.0.0.1' } });
    ctx.dev('router', 'Router1', [3.5, -1.5], { ip: '20.0.0.2', info: { 'G0/0': '30.0.0.1', 'G0/1': '40.0.0.1' } });
    ctx.dev('switch', 'SW1', [9.5, 1]);
    ctx.dev('server', 'Mail-uz', [13.5, -3.5], { ip: '30.0.0.10', role: 'SMTP · POP3 mail.uz' });
    ctx.dev('pc', 'PC-Laylo', [14, 5], { ip: '30.0.0.20', prefix: 8, gw: '30.0.0.1', info: { email: 'laylo@mail.uz' } });
    ctx.link('PC-Ali', 'SW0');
    ctx.link('Mail-tatu', 'SW0');
    ctx.link('DNS', 'SW0');
    ctx.link('SW0', 'Router0', { label: '10.0.0.0/8' });
    ctx.link('Router0', 'Router1', { type: 'serial', label: '20.0.0.0/8' });
    ctx.link('Router1', 'SW1', { label: '30.0.0.0/8' });
    ctx.link('SW1', 'Mail-uz');
    ctx.link('SW1', 'PC-Laylo');
    ctx.view([0, 14, 18], [0, 0.5, 0]);
    ctx.legend([
      { color: '#4aa3ff', text: 'SMTP (25)' }, { color: '#35e0a1', text: 'Server javobi' },
      { color: '#ffb547', text: 'DNS (MX)' }, { color: '#c38bff', text: 'POP3 (110)' }, { color: '#5fd0ff', text: 'Monitoring' },
    ]);
  },

  steps: [
    {
      title: 'Topologiya: marshrutizatorlar va RIP',
      simple: 'Ekranda ikki tashkilot tarmog‘i: chapda tatu.uz, o‘ngda mail.uz, o‘rtada ikki router. Routerlarga manzil berib, RIP yoqyapmiz — routerlar bir-biriga “mening orqamda qaysi tarmoqlar bor” deb avtomatik aytib turadi.',
      text: `<p>Ikki pochta domeni: <b>tatu.uz</b> (10.0.0.0/8) va <b>mail.uz</b> (30.0.0.0/8), ular serial kanal (20.0.0.0/8) orqali bog‘langan. Routerlar portlariga IP berib, <b>RIP</b> bilan marshrutlaymiz — aks holda xat boshqa tarmoqqa yetmaydi.</p>`,
      async run(ctx) {
        const t = ctx.term('r0', 'Router0 — CLI');
        await ctx.view([0, 10, 12], [0, 0.5, -1.5]);
        await t.cmd('Router(config)#', 'interface fastEthernet0/0');
        await t.cmd('Router(config-if)#', 'ip address 10.0.0.1 255.0.0.0');
        await t.cmd('Router(config-if)#', 'no shutdown');
        await t.cmd('Router(config-if)#', 'interface serial0/1/0');
        await t.cmd('Router(config-if)#', 'ip address 20.0.0.1 255.0.0.0');
        await t.cmd('Router(config-if)#', 'clock rate 64000');
        await t.cmd('Router(config-if)#', 'no shutdown');
        await t.cmd('Router(config)#', 'router rip');
        await t.cmd('Router(config-router)#', 'network 10.0.0.0');
        await t.cmd('Router(config-router)#', 'network 20.0.0.0', 'Router1: network 20.0.0.0, 30.0.0.0, 40.0.0.0');
        await Promise.all([
          ctx.send('Router0', 'Router1', { color: C.mon, label: 'RIP update', sub: '10.0.0.0/8' }),
          ctx.send('Router1', 'Router0', { color: C.mon, label: 'RIP update', sub: '30.0.0.0/8' }),
        ]);
        ctx.d.Router0.badge('RIP', '#5fd0ff');
        ctx.d.Router1.badge('RIP', '#5fd0ff');
      },
    },
    {
      title: 'Serverda EMAIL xizmati va DNS (MX)',
      simple: 'Pochta serverlarida xizmatni yoqamiz va foydalanuvchi ochamiz (ali, laylo). DNS’ga esa “mail.uz pochtasi qaysi serverda” degan yozuv (MX) qo‘shiladi — bu pochta bo‘limining manzil kartochkasi.',
      text: `<p>Server → <b>Services → EMAIL</b>: <b>SMTP Service: On</b>, <b>POP3 Service: On</b>, <b>Domain Name</b> va foydalanuvchilar (User / Password → “+”). DNS serverga pochta domenlari uchun yozuvlar qo‘shiladi: <b>MX</b> va <b>A</b>.</p>`,
      async run(ctx) {
        await ctx.view([-9, 10, 12], [-10, 0.5, -2]);
        ctx.note('mailsrv', 'Mail-tatu — Services → EMAIL', `
          <div class="form">
            <label>SMTP Service / POP3 Service<select><option>On · On</option></select></label>
            <label>Domain Name<input value="tatu.uz" readonly></label>
            <label>User Setup<input value="ali  ·  ****" readonly></label>
          </div>`, '✉');
        ctx.d['Mail-tatu'].badge('SMTP ●', '#4aa3ff');
        ctx.d['Mail-tatu'].badge('POP3 ●', '#c38bff');
        ctx.d['Mail-uz'].badge('SMTP ●', '#4aa3ff');
        ctx.d['Mail-uz'].badge('POP3 ●', '#c38bff');
        const z = ctx.table('dns', 'DNS — yozuvlar', ['Nom', 'Turi', 'Qiymat'], '☰');
        for (const r of [['mail.tatu.uz', 'A', '10.0.0.10'], ['tatu.uz', 'MX', 'mail.tatu.uz'], ['mail.mail.uz', 'A', '30.0.0.10'], ['mail.uz', 'MX', 'mail.mail.uz']]) {
          z.add(r);
          ctx.d.DNS.pulse(C.dns, 1.2);
          await ctx.wait(0.4);
        }
        ctx.table('box', 'Pochta qutilari', ['Server', 'Foydalanuvchi', 'Xatlar'], '📥').rows([['tatu.uz', 'ali', '0'], ['mail.uz', 'laylo', '0']]);
      },
    },
    {
      title: 'Mijozda pochtani sozlash (Desktop → Email)',
      simple: 'Har bir kompyuterdagi pochta dasturiga: ism, e-mail manzil, xat yuboriladigan va olinadigan server manzili, login va parol yoziladi. O‘ngdagi forma — Packet Tracer’dagi xuddi shu oyna.',
      text: `<p>Har bir kompyuterda <b>Desktop → Email</b>: ism, pochta manzili, kiruvchi (POP3) va chiquvchi (SMTP) server, foydalanuvchi nomi va parol. So‘ng <b>Save</b>.</p>`,
      async run(ctx) {
        await ctx.focus('PC-Ali', 9, 5);
        ctx.note('mailcli', 'PC-Ali — Desktop → Email', `
          <div class="form">
            <label>Your Name<input value="Ali" readonly></label>
            <label>Email Address<input value="ali@tatu.uz" readonly></label>
            <label>Incoming Mail Server<input value="10.0.0.10" readonly></label>
            <label>Outgoing Mail Server<input value="10.0.0.10" readonly></label>
            <label>User Name / Password<input value="ali  ·  ****" readonly></label>
          </div>`, '⚙');
        ctx.d['PC-Ali'].screen.desktop(['ali@tatu.uz']);
        ctx.d['PC-Laylo'].screen.desktop(['laylo@mail.uz']);
        ctx.d['PC-Ali'].badge('ali@tatu.uz', '#4aa3ff');
        ctx.d['PC-Laylo'].badge('laylo@mail.uz', '#c38bff');
        await ctx.wait(1);
      },
    },
    {
      title: 'SMTP: xatni o‘z serveriga topshirish',
      simple: 'Ali xat yozib “Yuborish”ni bosdi. Terminalda kompyuter va server o‘rtasidagi “suhbat”ni ko‘ryapsiz: HELO — salom, MAIL FROM — kimdan, RCPT TO — kimga, DATA — xat matni, QUIT — xayr. Server har bir qadamga raqamli javob beradi (250 — “yaxshi”).',
      text: `<p>Ali “Compose” → <b>Send</b>. Mijoz o‘z serveri bilan TCP <b>25</b>-portda SMTP muloqotini olib boradi. Server javoblari raqamli: <b>220</b> tayyor, <b>250</b> OK, <b>354</b> ma’lumotni kuting, <b>221</b> yopildi.</p>`,
      async run(ctx) {
        const t = ctx.term('smtp', 'SMTP muloqoti (PC-Ali ↔ Mail-tatu)');
        await ctx.view([-11, 10, 12], [-11, 0.5, 0]);
        const R = [...LEFT].reverse();
        const ex = async (cmd, reply, sub) => {
          await t.cmd('C:', cmd);
          await ctx.route(LEFT, { color: C.smtp, label: cmd.split(' ')[0].replace(':', ''), sub, dur: 0.6, hopDelay: 0.02 });
          await ctx.route(R, { color: C.rep, label: reply.slice(0, 3), dur: 0.6, hopDelay: 0.02 });
          t.out('S: ' + reply, 'ok');
        };
        await ctx.route(LEFT, { color: C.smtp, label: 'TCP SYN :25', dur: 0.6, hopDelay: 0.02 });
        t.out('S: 220 mail.tatu.uz ESMTP ready', 'ok');
        await ex('HELO pc-ali.tatu.uz', '250 Hello pc-ali.tatu.uz');
        await ex('MAIL FROM:<ali@tatu.uz>', '250 Sender OK');
        await ex('RCPT TO:<laylo@mail.uz>', '250 Recipient OK (relay)');
        await ex('DATA', '354 End data with <CR><LF>.<CR><LF>');
        await ex('Subject: Amaliy 16 ... .', '250 OK: queued as 7F21', 'xat matni');
        await ex('QUIT', '221 Bye');
        ctx.d['Mail-tatu'].badge('navbat: 1', '#ffb547');
      },
    },
    {
      title: 'MX qidiruvi va serverlararo uzatish',
      simple: 'Ali’ning serveri DNS’dan “mail.uz pochta bo‘limi qayerda?” deb so‘raydi, javobni olib, xatni routerlar orqali Laylo’ning serveriga jo‘natadi. Xat endi Laylo’ning pochta qutisida.',
      text: `<p>Mail-tatu qabul qiluvchi domen <b>mail.uz</b> ekanini ko‘radi va DNS’dan <b>MX</b> yozuvini so‘raydi: “mail.uz pochtasini kim qabul qiladi?” → <b>mail.mail.uz = 30.0.0.10</b>. So‘ng o‘zi SMTP mijoz sifatida xatni o‘sha serverga uzatadi.</p>`,
      async run(ctx) {
        const box = ctx.table('box', 'Pochta qutilari', ['Server', 'Foydalanuvchi', 'Xatlar'], '📥');
        await ctx.view([0, 12, 15], [0, 0.5, -1.5]);
        ctx.caption('Server DNS’dan so‘raydi: <b>mail.uz pochtasi qaysi serverda?</b>');
        await ctx.route(['Mail-tatu', 'SW0', 'DNS'], { color: C.dns, label: 'MX mail.uz ?' });
        await ctx.route(['DNS', 'SW0', 'Mail-tatu'], { color: C.rep, label: 'MX → 30.0.0.10' });
        ctx.caption('Xat bir pochta serveridan ikkinchisiga jo‘natilmoqda (SMTP, 25-port)');
        const path = ['Mail-tatu', 'SW0', 'Router0', 'Router1', 'SW1', 'Mail-uz'];
        await ctx.route(path, { color: C.smtp, label: '✉ SMTP', sub: 'ali → laylo', hopDelay: 0.04 });
        await ctx.route([...path].reverse(), { color: C.rep, label: '250 OK', hopDelay: 0.04 });
        ctx.d['Mail-tatu'].clearBadges();
        ctx.d['Mail-tatu'].badge('SMTP ●', '#4aa3ff');
        ctx.d['Mail-uz'].badge('📥 1', '#35e0a1');
        box.set(1, ['mail.uz', 'laylo', '1']);
        ctx.caption('Xat laylo pochta qutisida', 'ok');
      },
    },
    {
      title: 'POP3 / IMAP: xatni qabul qilish',
      simple: 'Laylo o‘z serveriga ulanib, “menga xat bormi?” deb so‘raydi va xatni yuklab oladi (RETR 1 — “1-xatni ber”). POP3 xatni kompyuterga olib ketadi, IMAP esa serverda qoldirib o‘qitadi.',
      text: `<p>Laylo <b>Receive</b> tugmasini bosadi. <b>POP3</b> (110) xatlarni serverdan yuklab oladi (odatda serverdan o‘chiradi); <b>IMAP</b> (143) esa xatlarni serverda saqlab, papkalar bilan sinxronlaydi — bir nechta qurilmadan foydalanish uchun qulay.</p>`,
      async run(ctx) {
        const box = ctx.table('box', 'Pochta qutilari', ['Server', 'Foydalanuvchi', 'Xatlar'], '📥');
        const t = ctx.term('pop', 'POP3 muloqoti (PC-Laylo ↔ Mail-uz)');
        await ctx.view([11, 10, 12], [11, 0.5, 0]);
        const P = ['PC-Laylo', 'SW1', 'Mail-uz'], R = [...P].reverse();
        t.out('S: +OK POP3 server ready', 'ok');
        for (const [c, r] of [['USER laylo', '+OK'], ['PASS ****', '+OK 1 message'], ['STAT', '+OK 1 412'], ['RETR 1', '+OK 412 octets'], ['DELE 1', '+OK deleted'], ['QUIT', '+OK bye']]) {
          await t.cmd('C:', c);
          await ctx.route(P, { color: C.pop, label: c.split(' ')[0], sub: ':110', dur: 0.55, hopDelay: 0.02 });
          await ctx.route(R, { color: C.rep, label: c === 'RETR 1' ? '✉ xat' : r.split(' ')[0], dur: 0.55, hopDelay: 0.02 });
          t.out('S: ' + r, 'ok');
        }
        box.set(1, ['mail.uz', 'laylo', '0']);
        ctx.d['Mail-uz'].clearBadges();
        ctx.d['Mail-uz'].badge('SMTP ●', '#4aa3ff');
        ctx.d['PC-Laylo'].screen.desktop(['Inbox (1)', 'From: ali@tatu.uz']);
        ctx.caption('Xat Laylo kompyuteriga yetib keldi', 'ok');
      },
    },
    {
      title: 'Monitoring: mavjudlik va kanal yuklamasi',
      simple: 'Endi administrator ko‘zi bilan qaraymiz: barcha qurilmalarga ping yuborib “tirikmisan?” deb tekshiramiz va har bir kabel qanchalik band ekanini ko‘ramiz. Eng sekin kabel (serial) birinchi bo‘lib to‘lib qoladi — xuddi tor ko‘chada tirbandlik bo‘lgandek.',
      text: `<p>Tarmoqni <b>monitoring</b> qilish — qurilmalar mavjudligini (ping), javob vaqtini, kanal yuklamasini va resurslarni muntazam kuzatish. Real tizimlarda bu <b>SNMP</b> (161/162), NetFlow, Zabbix/PRTG kabi vositalar bilan avtomatlashtiriladi.</p>`,
      async run(ctx) {
        await ctx.view([0, 14, 18], [0, 0.5, 0]);
        const tb = ctx.table('mon', 'Mavjudlik (ICMP)', ['Qurilma', 'IP', 'RTT', 'Holat'], '📈');
        const devs = [['Router0', '10.0.0.1'], ['Router1', '20.0.0.2'], ['DNS', '10.0.0.5'], ['Mail-tatu', '10.0.0.10'], ['Mail-uz', '30.0.0.10']];
        const pathTo = { Router0: ['DNS', 'SW0', 'Router0'], Router1: ['DNS', 'SW0', 'Router0', 'Router1'], DNS: null, 'Mail-tatu': ['DNS', 'SW0', 'Mail-tatu'], 'Mail-uz': ['DNS', 'SW0', 'Router0', 'Router1', 'SW1', 'Mail-uz'] };
        ctx.d.DNS.badge('NMS', '#5fd0ff');
        for (const [n, ip] of devs) {
          if (pathTo[n]) await ctx.route(pathTo[n], { color: C.mon, label: 'ping', dur: 0.45, hopDelay: 0.01 });
          tb.add([n, ip, n === 'Mail-uz' || n === 'Router1' ? '18 ms' : '1 ms', '● UP'], true, 'ok');
        }
        const el = ctx.note('meters', 'SNMP ko‘rsatkichlari', ['Router0 CPU', 'Router1 CPU', 'Serial yuklama', 'Mail-uz disk'].map((n) => `<div class="meter-row"><span>${n}</span><div class="bar"><i style="--w:10%"></i></div><b>10%</b></div>`).join(''), '◔');
        const rows = [...el.querySelectorAll('.meter-row')];
        const base = [22, 31, 46, 63];
        const ser = ctx.linkOf('Router0', 'Router1'), lan = ctx.linkOf('SW0', 'Router0');
        let acc = 0;
        ctx.loop((dt, time) => {
          acc += dt;
          if (acc < 0.5) return;
          acc = 0;
          rows.forEach((r, i) => {
            const v = Math.round(base[i] + Math.sin(time * (0.7 + i * 0.3)) * 9 + (i === 2 ? Math.sin(time * 2.3) * 12 : 0));
            r.querySelector('i').style.setProperty('--w', v + '%');
            r.querySelector('i').style.setProperty('--c', v > 70 ? '#ff5d5d' : v > 50 ? '#ffb547' : '#35e0a1');
            r.querySelector('b').textContent = v + '%';
            if (i === 2) ser.setLabel(`20.0.0.0/8 · ${v}% (64 kbit/s)`);
            if (i === 0) lan.setLabel(`10.0.0.0/8 · ${Math.round(v / 3)}% (100 Mbit/s)`);
          });
        });
        await ctx.wait(2.5);
        ctx.caption('Serial kanal — eng tor joy (64 kbit/s): yuklama birinchi bo‘lib shu yerda oshadi', 'warn');
      },
    },
    {
      title: 'Simulation rejimi: hodisalar ro‘yxati',
      simple: 'Packet Tracer’dagi Simulation rejimi kabi: xat har bir qurilmaga yetganda jadvalga yangi qator qo‘shiladi — vaqt, qayerdan kelgani va qaysi protokol. Bu xat yo‘lining “GPS izi”.',
      text: `<p>Packet Tracer’ning <b>Simulation</b> rejimida har bir paket hodisasi <b>Event List</b> da yoziladi: vaqt, oldingi qurilma, joriy qurilma va protokol turi. Bu monitoring va nosozliklarni izlashning eng ko‘rgazmali usuli.</p>`,
      async run(ctx) {
        const ev = ctx.table('ev', 'Event List', ['Vaqt (s)', 'Oldingi', 'Qurilmada', 'Turi'], '⏱');
        await ctx.view([0, 13, 17], [0, 0.5, 0]);
        let time = 0;
        const log = (a, b, type) => { time += 0.001 + (a.startsWith('Router') && b.startsWith('Router') ? 0.006 : 0); ev.add([time.toFixed(3), a, b, type]); };
        const path = ['PC-Ali', 'SW0', 'Mail-tatu'];
        await ctx.route(path, {
          color: C.smtp, label: 'SMTP', hopDelay: 0.05,
          onHop: async (i, dev) => { if (i === 0) ev.add([time.toFixed(3), '—', dev.name, 'SMTP']); else log(path[i - 1], dev.name, 'SMTP'); },
          onArrive: async (d) => log('SW0', d.name, 'SMTP'),
        });
        const relay = ['Mail-tatu', 'SW0', 'Router0', 'Router1', 'SW1', 'Mail-uz'];
        await ctx.route(relay, {
          color: C.smtp, label: 'SMTP', hopDelay: 0.05,
          onHop: async (i, dev) => { if (i > 0) log(relay[i - 1], dev.name, 'SMTP'); },
          onArrive: async (d) => log('SW1', d.name, 'SMTP'),
        });
        await ctx.route(['PC-Laylo', 'SW1', 'Mail-uz'], { color: C.pop, label: 'POP3', hopDelay: 0.05, onArrive: async (d) => log('SW1', d.name, 'POP3') });
        ctx.caption('Har bir qator — bitta qurilmadagi hodisa', 'ok');
      },
    },
    {
      title: 'Xulosa',
      simple: 'Xat yuborish (SMTP) va olish (POP3/IMAP) — alohida jarayonlar, DNS esa xat qaysi serverga borishini ko‘rsatadi. Monitoring esa butun tarmoq sog‘lomligini kuzatib turadi.',
      text: `<ul><li><b>SMTP</b> (25) — xat yuborish va serverlararo uzatish; javob kodlari 220/250/354/221.</li><li><b>MX</b> yozuvi qabul qiluvchi domenning pochta serverini ko‘rsatadi.</li><li><b>POP3</b> (110) — yuklab olish, <b>IMAP</b> (143) — serverda saqlab sinxronlash.</li><li>Monitoring: ping/RTT, SNMP ko‘rsatkichlari, kanal yuklamasi, Event List.</li></ul>`,
      async run(ctx) {
        await ctx.view([0, 15, 19], [0, 0.5, 0], 1.6);
        await ctx.route(['PC-Ali', 'SW0', 'Mail-tatu', 'SW0', 'Router0', 'Router1', 'SW1', 'Mail-uz'], { color: C.smtp, label: '✉', hopDelay: 0.03 });
      },
    },
  ],
};
