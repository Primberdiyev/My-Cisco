// 12-amaliy: DNS serverini o'rnatish va zonalarni boshqarish (+ FTP)
const C = { dns: 0xffb547, ref: 0xff8a1e, ans: 0x35e0a1, http: 0x4aa3ff, ftp: 0xc38bff, data: 0xff6bd5 };
const UP = ['DNS-Local', 'SW1', 'R0', 'Internet'];
const rev = (a) => [...a].reverse();

export default {
  kind: 'lab',
  num: 12,
  title: 'DNS serverini o‘rnatish va zonalarni boshqarish',
  subtitle: 'Zona yozuvlari, rekursiv va iterativ so‘rovlar, DNS kesh, nslookup hamda FTP server',
  tags: ['DNS', 'Zona', 'A / MX / CNAME', 'nslookup', 'FTP'],
  intro: {
    goal: 'Kompyuter sayt nomini (www.tatu.uz) qanday qilib raqamli manzilga aylantirishini ko‘ramiz va o‘zimiz DNS server sozlaymiz; oxirida fayl almashish (FTP) serverini ham ishlatamiz.',
    analogy: 'DNS — telefoningizdagi kontaktlar ro‘yxati. Siz “Onam” deb qidirasiz, telefon esa aslida raqamni teradi. Kompyuter ham sayt nomini emas, uning IP raqamini “teradi”.',
    learn: ['DNS server nima uchun kerakligini oddiy tilda tushuntirish', 'Serverda DNS yozuvlarini qo‘shish (A, CNAME, MX)', 'nslookup bilan nom qaysi manzilga bog‘langanini tekshirish', 'FTP orqali serverga fayl yuklash va qaytarib olish'],
  },

  setup(ctx) {
    ctx.dev('pc', 'PC0', [-10, 5], { ip: '192.168.1.10', prefix: 24, gw: '192.168.1.1' });
    ctx.dev('switch', 'SW1', [-5.5, 1.5]);
    ctx.dev('server', 'DNS-Local', [-10.5, -2.5], { ip: '192.168.1.2', role: 'DNS (rekursiv)' });
    ctx.dev('server', 'FTP-Server', [-6, -4.5], { ip: '192.168.1.5', role: 'FTP' });
    ctx.dev('router', 'R0', [0, 0], { ip: '192.168.1.1', info: { 'G0/1': '10.0.0.1' } });
    ctx.dev('cloud', 'Internet', [6, -2]);
    ctx.dev('server', 'Root', [3, -8.5], { ip: '198.41.0.4', role: 'Root “.”' });
    ctx.dev('server', 'TLD-uz', [7.5, -9], { ip: '185.4.12.1', role: 'TLD “.uz”' });
    ctx.dev('server', 'NS-tatu', [12, -7], { ip: '195.158.24.2', role: 'Avtoritar tatu.uz' });
    ctx.dev('server', 'Web-tatu', [12.5, 1.5], { ip: '195.158.24.10', role: 'www.tatu.uz' });
    ctx.link('PC0', 'SW1');
    ctx.link('DNS-Local', 'SW1');
    ctx.link('FTP-Server', 'SW1');
    ctx.link('SW1', 'R0', { label: '192.168.1.0/24' });
    ctx.link('R0', 'Internet', { type: 'serial' });
    ctx.link('Internet', 'Root', { type: 'fiber' });
    ctx.link('Internet', 'TLD-uz', { type: 'fiber' });
    ctx.link('Internet', 'NS-tatu', { type: 'fiber' });
    ctx.link('Internet', 'Web-tatu', { type: 'fiber' });
    ctx.view([1, 13, 17], [1, 0.5, -1.5]);
    ctx.legend([
      { color: '#ffb547', text: 'DNS so‘rov' }, { color: '#ff8a1e', text: 'Yo‘naltirish (referral)' },
      { color: '#35e0a1', text: 'DNS javob' }, { color: '#4aa3ff', text: 'HTTP' }, { color: '#c38bff', text: 'FTP' },
    ]);
  },

  steps: [
    {
      title: 'Topologiya va marshrutizatorni sozlash',
      simple: 'Hozir ekranda kichik ofis tarmog‘ini ko‘ryapsiz: kompyuter, switch, ikkita server va Internetga chiqadigan router. O‘ngdagi terminalda routerning ikki “eshigi”ga (portiga) manzil beryapmiz va ularni yoqyapmiz (no shutdown — “o‘chirilgan holatdan chiqar”).',
      text: `<p>DNS (Domain Name System) — domen nomlarini IP manzillarga aylantiradi. Kompyuterlar <b>tatu.uz</b> ni emas, <b>195.158.24.10</b> ni tushunadi.</p>
      <p>Lokal tarmoqda: PC0, lokal <b>DNS server</b> (192.168.1.2) va <b>FTP server</b>. Internetda: <b>root</b>, <b>.uz TLD</b> va <b>avtoritar</b> serverlar. Avval ROUTER_0 ning Gig0/0 va Gig0/1 portlariga IP beramiz.</p>`,
      async run(ctx) {
        const t = ctx.term('r0', 'R0 — CLI');
        await ctx.focus('R0', 9, 5);
        await t.cmd('Router>', 'enable');
        await t.cmd('Router#', 'configure terminal');
        await t.cmd('Router(config)#', 'interface gigabitEthernet0/0');
        await t.cmd('Router(config-if)#', 'ip address 192.168.1.1 255.255.255.0');
        await t.cmd('Router(config-if)#', 'no shutdown', '%LINK-5-CHANGED: Interface GigabitEthernet0/0, changed state to up');
        await t.cmd('Router(config-if)#', 'interface gigabitEthernet0/1');
        await t.cmd('Router(config-if)#', 'ip address 10.0.0.1 255.255.255.252');
        await t.cmd('Router(config-if)#', 'no shutdown', '%LINK-5-CHANGED: Interface GigabitEthernet0/1, changed state to up');
        ctx.d.R0.badge('UP', '#35e0a1');
        await ctx.view([1, 13, 17], [1, 0.5, -1.5]);
      },
    },
    {
      title: 'DNS zonasini yaratish (Services → DNS)',
      simple: 'Serverga “telefon kitobi” yozuvlarini kiritayapmiz: har bir qatorda “nom → raqam”. Masalan, tatu.uz → 195.158.24.10. O‘ngdagi jadval birma-bir to‘lib boryapti — bu kitobning sahifalari.',
      text: `<p>Packet Tracer’da serverni ochib <b>Services → DNS</b> bo‘limida <b>DNS Service: On</b> qilamiz va yozuvlar qo‘shamiz: <b>Name</b>, <b>Type</b>, <b>Address</b> → <b>Add</b>.</p>
      <ul><li><b>A</b> — nom → IPv4; <b>AAAA</b> — nom → IPv6</li><li><b>CNAME</b> — taxallus (www → tatu.uz)</li><li><b>MX</b> — pochta serveri; <b>NS</b> — zona nom serveri; <b>PTR</b> — teskari (IP → nom)</li></ul>`,
      async run(ctx) {
        await ctx.focus('NS-tatu', 8, 5);
        ctx.note('dnsform', 'NS-tatu — Services → DNS', `
          <div class="form">
            <label>DNS Service<select><option>On</option></select></label>
            <label>Name<input value="tatu.uz" readonly></label>
            <label>Type<select><option>A Record</option></select></label>
            <label>Address<input value="195.158.24.10" readonly></label>
          </div>`, '⚙');
        const z = ctx.table('zone', 'Zona: tatu.uz (Resource Records)', ['Nom', 'Turi', 'Qiymat'], '☰');
        const recs = [
          ['tatu.uz', 'NS', 'ns1.tatu.uz'],
          ['ns1.tatu.uz', 'A', '195.158.24.2'],
          ['tatu.uz', 'A', '195.158.24.10'],
          ['tatu.uz', 'AAAA', '2001:db8:24::10'],
          ['www.tatu.uz', 'CNAME', 'tatu.uz'],
          ['tatu.uz', 'MX', '10 mail.tatu.uz'],
          ['10.24.158.195.in-addr.arpa', 'PTR', 'tatu.uz'],
        ];
        for (const r of recs) {
          z.add(r);
          ctx.d['NS-tatu'].pulse(C.dns, 1.2);
          await ctx.wait(0.45);
        }
        ctx.d['NS-tatu'].badge('DNS: On', '#35e0a1');
        ctx.d['DNS-Local'].badge('DNS: On', '#35e0a1');
        ctx.caption('Zona tayyor: 7 ta yozuv', 'ok');
      },
    },
    {
      title: 'Mijozda DNS server manzilini ko‘rsatish',
      simple: 'Kompyuterga “savol tug‘ilsa, mana shu ma’lumotnomaga qo‘ng‘iroq qil” deb aytamiz — DNS server manzilini (192.168.1.2) yozib qo‘yamiz. Kompyuter ustida sariq belgi paydo bo‘ldi.',
      text: `<p>PC0 → <b>Desktop → IP Configuration</b>: IP 192.168.1.10, maska 255.255.255.0, shlyuz 192.168.1.1, <b>DNS Server 192.168.1.2</b>.</p>
      <p>Endi PC0 har bir nom uchun avval shu lokal DNS serverga murojaat qiladi.</p>`,
      async run(ctx) {
        await ctx.focus('PC0', 8, 4);
        ctx.note('ipcfg', 'PC0 — IP Configuration', `
          <div class="kv"><span>IPv4 Address</span><span>192.168.1.10</span><span>Subnet Mask</span><span>255.255.255.0</span>
          <span>Default Gateway</span><span>192.168.1.1</span><span>DNS Server</span><span>192.168.1.2</span></div>`, '🖧');
        ctx.d.PC0.set({ dns: '192.168.1.2' });
        ctx.d.PC0.badge('DNS 192.168.1.2', '#ffb547');
        await ctx.wait(1);
      },
    },
    {
      title: 'Rekursiv va iterativ so‘rov: www.tatu.uz',
      simple: 'Kompyuter lokal DNS’dan “www.tatu.uz qayerda?” deb so‘raydi. Lokal DNS javobni bilmaydi, shuning uchun o‘zi bosqichma-bosqich so‘rab chiqadi: avval bosh ma’lumotnomadan (Root), keyin “.uz” bo‘limidan, oxirida tatu.uz egasidan. Xuddi kutubxonada avval katalogga, keyin bo‘limga, keyin javonga borgandek. Ekranda sariq paketlar — savollar, yashillar — javoblar.',
      text: `<p>PC0 lokal DNS ga <b>rekursiv</b> so‘rov yuboradi: “to‘liq javobni topib ber”. Lokal DNS esa <b>iterativ</b> ishlaydi:</p>
      <ul><li><b>Root</b>: “.uz ni bilmayman, lekin .uz TLD serveri — 185.4.12.1”</li><li><b>TLD .uz</b>: “tatu.uz zonasi ns1.tatu.uz da”</li><li><b>Avtoritar</b>: “www.tatu.uz = CNAME tatu.uz = <b>195.158.24.10</b>”</li></ul>`,
      async run(ctx) {
        const cache = ctx.table('cache', 'DNS-Local — kesh', ['Nom', 'Turi', 'Qiymat', 'TTL'], '⏱');
        await ctx.view([1, 12, 16], [1, 0.5, -2]);
        ctx.caption('1. Kompyuter lokal DNS’dan so‘raydi: <b>www.tatu.uz qayerda?</b>');
        await ctx.route(['PC0', 'SW1', 'DNS-Local'], { color: C.dns, label: 'Q www.tatu.uz', sub: 'UDP 53, RD=1' });
        ctx.caption('2. Lokal DNS bosh ma’lumotnomadan (Root) so‘raydi');
        await ctx.route([...UP, 'Root'], { color: C.dns, label: 'Q www.tatu.uz', hopDelay: 0.04 });
        ctx.d.Root.pulse(C.ref);
        await ctx.route(['Root', ...rev(UP)], { color: C.ref, label: 'Referral', sub: '.uz NS → 185.4.12.1', hopDelay: 0.04 });
        cache.add(['uz.', 'NS', '185.4.12.1', '172800']);
        ctx.caption('3. Root: “.uz bo‘limidan so‘ra” → lokal DNS .uz serveriga boradi');
        await ctx.route([...UP, 'TLD-uz'], { color: C.dns, label: 'Q www.tatu.uz', hopDelay: 0.04 });
        await ctx.route(['TLD-uz', ...rev(UP)], { color: C.ref, label: 'Referral', sub: 'tatu.uz NS → 195.158.24.2', hopDelay: 0.04 });
        cache.add(['tatu.uz.', 'NS', 'ns1.tatu.uz', '86400']);
        ctx.caption('4. .uz: “tatu.uz egasidan so‘ra” → ns1.tatu.uz ga boradi');
        await ctx.route([...UP, 'NS-tatu'], { color: C.dns, label: 'Q www.tatu.uz', hopDelay: 0.04 });
        await ctx.route(['NS-tatu', ...rev(UP)], { color: C.ans, label: 'A 195.158.24.10', sub: 'AA (avtoritar javob)', hopDelay: 0.04 });
        cache.add(['www.tatu.uz.', 'CNAME', 'tatu.uz', '3600']);
        cache.add(['tatu.uz.', 'A', '195.158.24.10', '3600']);
        ctx.caption('5. Javob kompyuterga qaytdi: <b>195.158.24.10</b>');
        await ctx.route(['DNS-Local', 'SW1', 'PC0'], { color: C.ans, label: 'A 195.158.24.10' });
        ctx.caption('Nom aniqlandi: www.tatu.uz → 195.158.24.10', 'ok');
      },
    },
    {
      title: 'nslookup va keshdan javob',
      simple: 'Terminalda nslookup buyrug‘i bilan “bu nom qaysi manzilda?” deb tekshiryapmiz. Ikkinchi safar javob juda tez keladi, chunki lokal DNS uni eslab qolgan (kesh) — telefon raqamini bir marta yozib qo‘ygandan keyin qayta qidirmaganingiz kabi.',
      text: `<p><code>nslookup</code> — DNS so‘rovini qo‘lda tekshirish buyrug‘i. Ikkinchi marta so‘ralganda lokal DNS Internetga chiqmaydi: javob <b>keshdan</b> (TTL tugaguncha) darhol beriladi — <b>non-authoritative answer</b>.</p>`,
      async run(ctx) {
        ctx.table('cache', 'DNS-Local — kesh', ['Nom', 'Turi', 'Qiymat', 'TTL'], '⏱');
        const t = ctx.term('pc0', 'PC0 — Command Prompt');
        await ctx.focus('SW1', 11, 6);
        await t.cmd('C:\\>', 'nslookup www.tatu.uz');
        await ctx.route(['PC0', 'SW1', 'DNS-Local'], { color: C.dns, label: 'Q www.tatu.uz' });
        ctx.d['DNS-Local'].badge('kesh ✓', '#35e0a1');
        await ctx.route(['DNS-Local', 'SW1', 'PC0'], { color: C.ans, label: 'A 195.158.24.10', sub: 'keshdan' });
        t.out('Server:  192.168.1.2\nAddress: 192.168.1.2\n\nNon-authoritative answer:\nName:    tatu.uz\nAddress: 195.158.24.10\nAliases: www.tatu.uz', 'ok');
        await t.cmd('C:\\>', 'nslookup -type=mx tatu.uz');
        await ctx.route(['PC0', 'SW1', 'DNS-Local'], { color: C.dns, label: 'Q MX tatu.uz' });
        await ctx.route([...UP, 'NS-tatu'], { color: C.dns, label: 'Q MX', hopDelay: 0.03 });
        await ctx.route(['NS-tatu', ...rev(UP)], { color: C.ans, label: 'MX 10 mail', hopDelay: 0.03 });
        await ctx.route(['DNS-Local', 'SW1', 'PC0'], { color: C.ans, label: 'MX 10 mail.tatu.uz' });
        t.out('tatu.uz  MX preference = 10, mail exchanger = mail.tatu.uz', 'ok');
        ctx.caption('Kesh DNS javob vaqtini millisekundlarga qisqartiradi', 'ok');
      },
    },
    {
      title: 'Veb-saytga murojaat (HTTP)',
      simple: 'Endi manzil ma’lum, brauzer to‘g‘ridan-to‘g‘ri saytga boradi va “bosh sahifani ber” deydi (GET). Sayt “mana, ol” (200 OK) deb sahifani qaytaradi. Ko‘k paket — so‘rov, yashil — javob.',
      text: `<p>IP manzil aniqlangach brauzer <b>195.158.24.10</b> bilan TCP (80-port) ulanish o‘rnatadi va <code>GET /</code> so‘rovini yuboradi. Server <b>200 OK</b> va HTML sahifani qaytaradi.</p>`,
      async run(ctx) {
        await ctx.view([2, 11, 15], [3, 0.5, -0.5]);
        ctx.caption('Brauzer: http://www.tatu.uz → 195.158.24.10:80');
        const path = ['PC0', 'SW1', 'R0', 'Internet', 'Web-tatu'];
        await ctx.route(path, { color: C.http, label: 'GET /', sub: 'Host: www.tatu.uz', hopDelay: 0.04 });
        await ctx.route(rev(path), { color: C.ans, label: '200 OK', sub: 'text/html', hopDelay: 0.04 });
        ctx.d.PC0.screen.desktop(['www.tatu.uz', '195.158.24.10']);
        ctx.d.PC0.badge('Sahifa ochildi', '#4aa3ff');
        ctx.caption('Sahifa yuklandi', 'ok');
      },
    },
    {
      title: 'FTP serverni sozlash va fayl almashish',
      simple: 'FTP — fayllar uchun “pochta qutisi”. Terminalda login va parol bilan serverga kiramiz, put — faylni serverga qo‘yish, get — serverdan olish. Ekranda fayl bo‘laklari (DATA) kabel bo‘ylab ketayotganini ko‘ryapsiz.',
      text: `<p><b>FTP</b> (File Transfer Protocol) — fayllarni uzatish protokoli. Ikki kanal: <b>21-port</b> — boshqaruv (buyruqlar), <b>20-port</b> — ma’lumot (fayl).</p>
      <p>Server: <b>Services → FTP</b> → foydalanuvchi <code>cisco</code>/<code>cisco</code>, huquqlar: Write, Read, Delete, Rename, List.</p>`,
      async run(ctx) {
        const t = ctx.term('pc0', 'PC0 — Command Prompt');
        const ftp = ctx.d['FTP-Server'];
        await ctx.focus('SW1', 10, 6);
        ftp.badge('FTP: On', '#c38bff');
        const P = ['PC0', 'SW1', 'FTP-Server'];
        await t.cmd('C:\\>', 'ftp 192.168.1.5', 'Trying to connect...192.168.1.5\nConnected to 192.168.1.5\n220- Welcome to PT Ftp server');
        await ctx.route(P, { color: C.ftp, label: 'TCP SYN :21' });
        await ctx.route(rev(P), { color: C.ftp, label: '220 Welcome' });
        await t.cmd('Username:', 'cisco', '331- Username ok, need password');
        await t.cmd('Password:', '*****', '230- Logged in\n(passive mode On)');
        await ctx.route(P, { color: C.ftp, label: 'USER/PASS', sub: ':21' });
        await ctx.route(rev(P), { color: C.ans, label: '230 Logged in' });
        await t.cmd('ftp>', 'put sampleFile.txt', 'Writing file sampleFile.txt to 192.168.1.5:\nFile transfer in progress...\n[Transfer complete - 2.6 KB]');
        for (let i = 0; i < 3; i++) await ctx.route(P, { color: C.data, label: 'DATA', sub: `:20 · blok ${i + 1}`, hopDelay: 0.02 });
        await t.cmd('ftp>', 'dir', 'Listing /ftp directory from 192.168.1.5:\n0   : asa842-k8.bin   5571584\n1   : sampleFile.txt  2650');
        await t.cmd('ftp>', 'get sampleFile.txt', '[Transfer complete - 2.6 KB]');
        await ctx.route(rev(P), { color: C.data, label: 'DATA', sub: ':20 ← fayl' });
        await t.cmd('ftp>', 'quit', '221- Service closing control connection.');
        ctx.caption('Fayl serverga yuklandi va qayta olindi', 'ok');
      },
    },
    {
      title: 'Xulosa',
      simple: 'Har safar sayt ochganingizda avval DNS “nomni raqamga” aylantiradi, keyin brauzer o‘sha raqamga boradi. Shu dars davomida bu ikkalasini ham ko‘rdingiz.',
      text: `<ul><li>DNS zonasi yozuvlardan iborat: <b>A, AAAA, CNAME, MX, NS, PTR</b>.</li><li>Mijoz → lokal DNS: <b>rekursiv</b>; lokal DNS → root → TLD → avtoritar: <b>iterativ</b>.</li><li>Kesh TTL davomida javoblarni tezlashtiradi; tekshirish — <code>nslookup</code>.</li><li>FTP: 21 — boshqaruv, 20 — ma’lumot kanali.</li></ul>`,
      async run(ctx) {
        await ctx.view([1, 14, 18], [1, 0.5, -1.5], 1.6);
        await ctx.route(['PC0', 'SW1', 'DNS-Local'], { color: C.dns, label: 'DNS' });
        await ctx.route(['PC0', 'SW1', 'R0', 'Internet', 'Web-tatu'], { color: C.http, label: 'HTTP', hopDelay: 0.03 });
      },
    },
  ],
};
