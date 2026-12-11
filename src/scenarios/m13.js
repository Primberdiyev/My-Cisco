// 13-ma'ruza: Sun'iy intellekt asosida tarmoq xavfsizligi
const C = { ok: 0x35e0a1, scan: 0xffb547, ddos: 0xff5d5d, alert: 0xff6bd5, c2: 0xc38bff, mail: 0x5fd0ff };

function scoreMeter(ctx, v, label = 'Hujum ehtimoli (ML)') {
  const c = v > 0.8 ? '#ff5d5d' : v > 0.5 ? '#ffb547' : '#35e0a1';
  ctx.note('score', 'NGFW — AI model bahosi', `<div class="meter-row"><span>${label}</span><div class="bar" style="--c:${c}"><i style="--w:${Math.round(v * 100)}%"></i></div><b>${v.toFixed(2)}</b></div>`, '🧠');
}

export default {
  kind: 'lecture',
  num: 13,
  title: 'AI asosida tarmoq xavfsizligi',
  subtitle: 'CIA triadasi, tahdidlar, IDS/IPS, mashinaviy o‘qitish bilan port skan, DDoS, zero-day va fishingni aniqlash, SOC',
  tags: ['CIA', 'IDS/IPS', 'DDoS', 'ML', 'Anomaliya', 'SOC', 'SIEM'],
  intro: {
    goal: "Tarmoqqa qanday hujumlar bo‘lishini va sun’iy intellekt ularni qanday sezib, to‘xtatishini jonli ko‘ramiz.",
    analogy: "Tarmoq — qo‘riqlanadigan bino. Firewall — eshikdagi qo‘riqchi, IDS — kuzatuv kameralari, AI esa kameralarni kecha-kunduz kuzatib, shubhali xatti-harakatni darhol sezadigan tajribali xavfsizlik xodimi.",
    learn: ["Xavfsizlikning 3 asosiy maqsadi (maxfiylik, yaxlitlik, mavjudlik)", "Port skanerlash, DDoS va fishing hujumlari qanday ko‘rinadi", "AI qanday qilib “g‘alati” xatti-harakatni sezadi", "AI ham xato qilishi mumkinligi va inson nazorati nega kerakligi"],
  },

  setup(ctx) {
    ctx.dev('hacker', 'Hacker', [-9, -10], { ip: '45.33.12.7' });
    ctx.dev('laptop', 'Bot-1', [-5, -11.5], { role: 'botnet' });
    ctx.dev('laptop', 'Bot-2', [5, -11.5], { role: 'botnet' });
    ctx.dev('laptop', 'Mijoz', [10.5, -9.5], { ip: '91.213.5.40', role: 'oddiy foydalanuvchi' });
    ctx.dev('cloud', 'Internet', [0, -7]);
    ctx.dev('firewall', 'NGFW', [0, -2], { role: 'Firewall · IPS · AI', ip: '203.0.113.1' });
    ctx.dev('switch', 'SW-Core', [0, 3]);
    ctx.dev('server', 'Web', [-7, 3.5], { role: 'DMZ veb-server', ip: '10.0.10.5' });
    ctx.dev('pc', 'Xodim-PC', [-3, 7], { ip: '10.0.20.15' });
    ctx.dev('server', 'SOC', [7, 5], { role: 'SIEM · SOC' });
    for (const b of ['Hacker', 'Bot-1', 'Bot-2', 'Mijoz']) ctx.link(b, 'Internet');
    ctx.link('Internet', 'NGFW', { type: 'fiber' });
    ctx.link('NGFW', 'SW-Core');
    ctx.link('SW-Core', 'Web');
    ctx.link('SW-Core', 'Xodim-PC');
    ctx.link('SW-Core', 'SOC');
    ctx.view([0, 17, 14], [0, 0, -1.5]);
    ctx.legend([
      { color: '#35e0a1', text: 'Qonuniy trafik' }, { color: '#ffb547', text: 'Skanerlash' }, { color: '#ff5d5d', text: 'DDoS' },
      { color: '#c38bff', text: 'Zararli C2 aloqa' }, { color: '#ff6bd5', text: 'SOC ogohlantirish' },
    ]);
  },

  steps: [
    {
      title: 'Tarmoq xavfsizligi: CIA triadasi',
      simple: "Xavfsizlik 3 narsani himoya qiladi: <b>maxfiylik</b> (xatni begona o‘qimasin), <b>yaxlitlik</b> (xatni yo‘lda hech kim o‘zgartirmasin), <b>mavjudlik</b> (pochta doim ishlab tursin). Hozir ekranda himoyalanayotgan tarmoq, firewall va tashqaridagi tajovuzkorni ko‘ryapsiz.",
      text: `<p>Tarmoq xavfsizligi — tarmoq, resurslar va ma’lumotlarni ruxsatsiz kirish, o‘zgartirish, o‘g‘irlash va xizmatni to‘xtatishdan himoya qiluvchi choralar majmuasi.</p>
      <p>Asosiy maqsadlar — <b>CIA</b>: <b>Maxfiylik</b> (shifrlash, MFA), <b>Yaxlitlik</b> (xesh, raqamli imzo), <b>Mavjudlik</b> (zaxira, DDoS himoyasi).</p>`,
      async run(ctx) {
        ctx.note('cia', 'CIA triadasi', `<div class="kv">
          <span>🔒 Confidentiality</span><span>maxfiylik — faqat vakolatli shaxslar</span>
          <span>🧩 Integrity</span><span>yaxlitlik — ruxsatsiz o‘zgartirilmaydi</span>
          <span>⚡ Availability</span><span>mavjudlik — kerak paytda ishlaydi</span></div>`, '🛡');
        const t = ctx.table('threats', 'Asosiy tahdidlar', ['Tahdid', 'Buziladi']);
        t.rows([['Zararli dastur, ransomware', 'C · I · A'], ['Fishing', 'C'], ['DDoS', 'A'], ['Man-in-the-Middle', 'C · I'], ['SQL in’eksiya', 'C · I'], ['APT, ichki tahdid', 'C · I']]);
        await ctx.route(['Mijoz', 'Internet', 'NGFW', 'SW-Core', 'Web'], { color: C.ok, label: 'HTTPS', hopDelay: 0.05 });
      },
    },
    {
      title: 'Chuqurlashtirilgan himoya va an’anaviy vositalar',
      simple: "Firewall — ro‘yxat bo‘yicha ishlaydigan qo‘riqchi: “veb-sayt so‘roviga ruxsat, Telnet orqali kirishga ruxsat yo‘q”. Ekranda yashil paket o‘tdi, qizil paket esa eshikda to‘xtatildi. Himoya bir necha qavatli bo‘ladi — xuddi bankda eshik, seyf va signalizatsiya birga ishlagandek.",
      text: `<p><b>Defense in depth</b>: siyosat → perimetr (firewall, WAF) → tarmoq (segmentatsiya, IDS/IPS) → endpoint (EDR) → ilova → ma’lumot (shifrlash, DLP). Bitta qatlam yorilsa ham keyingisi to‘xtatadi.</p>
      <p>An’anaviy <b>firewall</b> port/IP qoidalari bilan, <b>IDS/IPS</b> esa <b>ma’lum imzolar</b> bo‘yicha ishlaydi. Barcha loglar <b>SIEM</b> ga yig‘iladi.</p>`,
      async run(ctx) {
        const t = ctx.table('fw', 'NGFW qoidalari', ['#', 'Manba', 'Manzil:port', 'Amal']);
        t.rows([['1', 'any', '10.0.10.5:443', 'permit'], ['2', 'any', '10.0.10.5:80', 'permit'], ['3', '10.0.0.0/8', 'any', 'permit'], ['4', 'any', 'any', 'deny']]);
        ctx.caption('Qonuniy so‘rov 443-portga — qoida #1: <b>permit</b>', 'ok');
        t.flash(0);
        await ctx.route(['Mijoz', 'Internet', 'NGFW', 'SW-Core', 'Web'], { color: C.ok, label: 'TCP 443', hopDelay: 0.05 });
        ctx.caption('Telnet (23) urinish — qoida #4: <b>deny</b>', 'bad');
        t.flash(3, 'hit');
        await ctx.route(['Hacker', 'Internet', 'NGFW'], { color: C.scan, label: 'TCP 23', drop: true, hopDelay: 0.05 });
      },
    },
    {
      title: 'Port skanerlash va imzo asosidagi IDS',
      simple: "Tajovuzkor binoning har bir eshigini tortib ko‘radi: “Qaysi biri ochiq?” — bu port skanerlash. IDS esa ma’lum o‘g‘rilarning “yuz suratlari” (imzolar) ro‘yxatiga ega: tanish xatti-harakatni ko‘rib, darhol ogohlantiradi.",
      text: `<p>Hujumchi avval <b>razvedka</b> qiladi: <code>nmap -sS</code> bilan yuzlab portlarga SYN yuborib, ochiq xizmatlarni qidiradi.</p>
      <p>IDS imzosi: “bir manbadan 1 soniyada &gt;100 xil portga SYN” → <b>ogohlantirish</b>. Lekin sekin skanerlash (soatiga 5 port) imzodan o‘tib ketishi mumkin.</p>`,
      async run(ctx) {
        await ctx.view([-4, 12, 9], [-3, 0, -5.5]);
        const t = ctx.table('soc', 'SOC — ogohlantirishlar', ['Vaqt', 'Manba', 'Hodisa', 'Daraja']);
        ctx.d.Hacker.screen.term(['$ nmap -sS 203.0.113.1', 'PORT    STATE', '22/tcp  filtered', '80/tcp  open', '443/tcp open'], 'root@kali');
        const ports = [21, 22, 23, 25, 80, 110, 443, 3389];
        await Promise.all(ports.map((p, i) => ctx.wait(i * 0.12).then(() => ctx.route(['Hacker', 'Internet', 'NGFW'], { color: C.scan, label: i % 2 ? undefined : `SYN :${p}`, drop: p !== 80 && p !== 443, scale: 0.7, hopDelay: 0 }))));
        ctx.d.NGFW.badge('IDS: port scan', '#ffb547');
        await ctx.route(['NGFW', 'SW-Core', 'SOC'], { color: C.alert, label: 'ALERT', hopDelay: 0.03 });
        t.add(['10:41:07', '45.33.12.7', 'TCP SYN port scan', '<span class="chip" style="--c:#ffb547">o‘rta</span>']);
        ctx.caption('IDS imzosi ishladi: <b>port skanerlash</b> aniqlandi', 'warn');
      },
    },
    {
      title: 'Mashinaviy o‘qitish xavfsizlikda',
      simple: "AI minglab oddiy va zararli trafik misollarini ko‘rib o‘rganadi — xuddi bank xodimi ko‘p soxta pullarni ko‘rib, yangisini ham ajrata oladigan bo‘lgandek. Har bir trafikka 0 dan 1 gacha “xavf bali” beradi: 0.12 — xotirjam, oddiy trafik.",
      text: `<p><b>AI</b> ⊃ <b>ML</b> (Random Forest, SVM, k-means) ⊃ <b>DL</b> (CNN, LSTM, autoencoder, Transformer).</p>
      <ul><li><b>Nazoratli</b> — yorliqlangan (normal/hujum) ma’lumot: ma’lum hujumlarni tasniflash.</li><li><b>Nazoratsiz</b> — yorliqsiz: anomaliya orqali <b>noma’lum</b> hujumlar.</li></ul>
      <p>Har bir oqimdan <b>xususiyatlar</b> olinadi va model unga ball beradi.</p>`,
      async run(ctx) {
        await ctx.view([0, 12, 10], [0, 0, -2]);
        ctx.note('feat', 'Oqim xususiyatlari → model', `<div class="kv">
          <span>paket/s</span><span>12 400</span><span>SYN / ACK nisbati</span><span>0.97</span><span>noyob portlar</span><span>1</span>
          <span>o‘rtacha paket</span><span>60 B</span><span>manba IP soni</span><span>8 300</span><span>sessiya davomiyligi</span><span>0.02 s</span></div>
          <div style="margin-top:8px;font-size:12px">→ <b>Random Forest</b> (nazoratli) + <b>Autoencoder</b> (anomaliya) → ball 0…1</div>`, '⚙');
        scoreMeter(ctx, 0.12, 'Hozirgi trafik');
        await ctx.route(['Mijoz', 'Internet', 'NGFW'], { color: C.ok, label: 'oqim', hopDelay: 0.03 });
        ctx.caption('Oddiy trafik bahosi: <b>0.12</b> — normal', 'ok');
      },
    },
    {
      title: 'DDoS hujumi va AI javobi',
      simple: "Minglab zombi kompyuterlar (botnet) bir vaqtda serverga yopirilib, uni “bo‘g‘ib qo‘yadi” — xuddi do‘kon eshigiga ming kishi birdaniga kirmoqchi bo‘lsa, haqiqiy xaridor kira olmaganidek. AI xavf balini 0.97 deb baholab, hujumchilarni avtomatik bloklaydi va oddiy mijoz yana xizmatdan foydalanadi.",
      text: `<p><b>Botnet</b> minglab qurilmadan bir vaqtda soxta so‘rovlar (SYN flood, HTTP flood) yuboradi — serverning <b>mavjudligi</b> buziladi.</p>
      <p>AI modeli trafik xususiyatlarini real vaqtda tahlil qilib, hujum oqimlarini <b>soniyalar ichida</b> aniqlaydi va bloklaydi, qonuniy foydalanuvchilar esa xizmatdan foydalanishda davom etadi.</p>`,
      async run(ctx) {
        await ctx.view([0, 16, 13], [0, 0, -2.5]);
        const web = ctx.d.Web;
        const attackers = ['Bot-1', 'Bot-2', 'Hacker'];
        ctx.caption('Hujum boshlandi: yuzlab kompyuter serverga birdaniga so‘rov yog‘dirmoqda (<b>SYN flood</b>)', 'bad');
        scoreMeter(ctx, 0.45, 'Hujum ehtimoli');
        await Promise.all(attackers.flatMap((a, i) => [0, 1].map((k) => ctx.wait(k * 0.3 + i * 0.1).then(() => ctx.route([a, 'Internet', 'NGFW', 'SW-Core', 'Web'], { color: C.ddos, label: k ? undefined : 'SYN', scale: 0.7, hopDelay: 0 })))));
        web.ring('#ff5d5d');
        web.badge('CPU 99%', '#ff5d5d');
        ctx.linkOf('NGFW', 'SW-Core').setLabel('<span style="color:#ff5d5d">▮ 98%</span>');
        scoreMeter(ctx, 0.97, 'Hujum ehtimoli');
        ctx.caption('AI: xavf bali <b>0.97</b> — hujumchilar avtomatik bloklandi', 'warn');
        ctx.d.NGFW.badge('AI: DDoS blok', '#ff5d5d');
        await ctx.wait(0.4);
        await Promise.all([
          ...attackers.flatMap((a, i) => [0, 1].map((k) => ctx.wait(k * 0.3 + i * 0.1).then(() => ctx.route([a, 'Internet', 'NGFW'], { color: C.ddos, drop: true, scale: 0.7, hopDelay: 0 })))),
          ctx.wait(0.5).then(() => ctx.route(['Mijoz', 'Internet', 'NGFW', 'SW-Core', 'Web'], { color: C.ok, label: 'qonuniy', hopDelay: 0 })),
        ]);
        web.ring(null);
        web.clearBadges();
        ctx.linkOf('NGFW', 'SW-Core').setLabel('<span style="color:#35e0a1">▮ 31%</span>');
        ctx.table('soc', 'SOC — ogohlantirishlar', ['Vaqt', 'Manba', 'Hodisa', 'Daraja']).add(['10:52:30', '8 300 IP (botnet)', 'SYN flood → bloklandi', '<span class="chip" style="--c:#ff5d5d">kritik</span>']);
        ctx.caption('Hujum to‘xtatildi, <b>Mijoz</b> xizmatdan foydalanmoqda', 'ok');
      },
    },
    {
      title: 'Zero-day: imzo yo‘q, lekin xulq-atvor g‘alati',
      simple: "Yangi, hali hech kim ko‘rmagan hujumning “surati” ro‘yxatda yo‘q. Lekin AI xatti-harakatga qaraydi: kompyuter tunda noma’lum serverga ma’lumot jo‘natyapti — bu g‘alati! Shubhali kompyuter darhol tarmoqdan ajratib qo‘yiladi (karantin).",
      text: `<p>Xodim kompyuteri noma’lum zararli dastur bilan zararlangan. U har 60 soniyada shifrlangan <b>C2 (buyruq serveri)</b> ga “mayoq” (beacon) yuboradi. Imzo bazasida bu dastur <b>yo‘q</b>.</p>
      <p><b>Anomaliya modeli</b> buni sezadi: tungi vaqt, muntazam interval, noma’lum domen, kichik hajm. Qurilma avtomatik <b>karantinga</b> olinadi.</p>`,
      async run(ctx) {
        await ctx.view([-1, 13, 14], [-1, 0, 0]);
        const pc = ctx.d['Xodim-PC'];
        pc.screen.term(['C:\\> ', 'svch0st.exe running...'], 'Task Manager');
        const t = ctx.table('cmp', 'Imzo va anomaliya asosidagi aniqlash', ['Mezon', 'Imzo / qoida', 'AI (anomaliya)']);
        t.rows([['Asos', 'ma’lum imzolar', 'o‘rganilgan xulq'], ['Zero-day', 'deyarli yo‘q', 'topishi mumkin'], ['Yangilanish', 'qo‘lda', 'qayta o‘qitish'], ['Yolg‘on signal', 'ko‘p', 'kamroq'], ['Javob', 'analitikni kutadi', 'soniyalarda']]);
        for (let i = 0; i < 2; i++) await ctx.route(['Xodim-PC', 'SW-Core', 'NGFW', 'Internet', 'Hacker'], { color: C.c2, label: 'beacon', sub: 'TLS · 312 B · har 60 s', hopDelay: 0 });
        scoreMeter(ctx, 0.88, 'Anomaliya balli');
        pc.ring('#ff5d5d');
        pc.badge('karantin', '#ff5d5d');
        ctx.linkOf('SW-Core', 'Xodim-PC').state('blocked', '🔒 karantin VLAN');
        await ctx.route(['Xodim-PC', 'SW-Core'], { color: C.c2, label: 'beacon', drop: true });
        ctx.table('soc', 'SOC — ogohlantirishlar', ['Vaqt', 'Manba', 'Hodisa', 'Daraja']).add(['11:03:12', '10.0.20.15', 'C2 beaconing (zero-day)', '<span class="chip" style="--c:#ff5d5d">kritik</span>']);
        ctx.caption('Imzo yo‘q edi — <b>xulq-atvor</b> bo‘yicha aniqlandi va izolyatsiya qilindi', 'ok');
      },
    },
    {
      title: 'Fishing va zararli fayllarni aniqlash',
      simple: "Fishing — “bankdan” kelgandek ko‘rinadigan soxta xat: parolingizni o‘g‘irlash uchun. AI xat matni, havola va jo‘natuvchini tekshirib, soxtasini karantinga yuboradi, haqiqiy xatni esa egasiga yetkazadi.",
      text: `<p>Fishing xatlari parol va karta ma’lumotlarini o‘g‘irlashga qaratilgan. <b>NLP modellari</b> (Transformer) xat matni, havola, yuboruvchi obro‘si va qo‘shimchani tahlil qiladi.</p>
      <p>Zararli fayllar <b>sandbox</b> da ishga tushirilib, ML xulq-atvor bo‘yicha baholaydi.</p>`,
      async run(ctx) {
        await ctx.view([0, 13, 14], [0, 0, -2]);
        ctx.note('mail', 'Kiruvchi xat tahlili', `<div style="font-size:12.5px"><b>Kimdan:</b> support@bank-uz.secure-login.co<br><b>Mavzu:</b> Hisobingiz bloklandi! 24 soat ichida tasdiqlang<br><b>Havola:</b> <code>http://bank-uz.secure-login.co/verify</code></div>
          <div class="meter-row" style="margin-top:8px"><span>Fishing ehtimoli</span><div class="bar" style="--c:#ff5d5d"><i style="--w:97%"></i></div><b>0.97</b></div>
          <div style="font-size:11.5px;color:#9fb0c5">Belgilar: shoshiltirish, soxta domen, mos kelmagan havola</div>`, '✉');
        await ctx.route(['Hacker', 'Internet', 'NGFW'], { color: C.mail, label: 'e-mail', sub: 'fishing', drop: true, hopDelay: 0.05 });
        await ctx.route(['Mijoz', 'Internet', 'NGFW', 'SW-Core', 'Web'], { color: C.ok, label: 'e-mail', sub: 'toza ✓', hopDelay: 0.05 });
        ctx.caption('Fishing xati karantinga, toza xat yetkazildi', 'ok');
      },
    },
    {
      title: 'SOC, SIEM va SOAR: avtomatik javob',
      simple: "SOC — xavfsizlik nazorat markazi, xuddi shahar videokuzatuv markazi kabi. SIEM barcha qurilmalardan kelgan yozuvlarni bir joyga yig‘adi, SOAR esa tayyor rejaga ko‘ra avtomatik choralar ko‘radi. Natijada javob vaqti soatlardan soniyalarga qisqaradi.",
      text: `<p><b>SIEM</b> barcha loglarni yig‘adi va korrelyatsiya qiladi; <b>SOAR</b> “playbook”lar asosida avtomatik javob beradi (IP bloklash, hostni izolyatsiya, chipta ochish). <b>LLM yordamchilar</b> analitikka hodisani tushuntiradi.</p>
      <p>IBM ma’lumotiga ko‘ra AI va avtomatlashtirishdan keng foydalangan tashkilotlar bir hodisada <b>~2,2 mln $</b> tejaydi.</p>`,
      async run(ctx) {
        await ctx.view([3, 12, 13], [3, 0, 1]);
        ctx.d.SOC.pulse(C.alert, 3);
        const t = ctx.table('pb', 'SOAR playbook: DDoS / C2', ['Qadam', 'Amal', 'Holat']);
        const pb = [['1', 'Hodisalarni korrelyatsiya', '✔'], ['2', 'IP / domenni blacklist', '✔'], ['3', 'Hostni karantin VLAN ga', '✔'], ['4', 'EDR: jarayonni to‘xtatish', '✔'], ['5', 'Chipta va hisobot (LLM)', '✔']];
        for (const r of pb) {
          t.add(r, true, 'ok');
          await ctx.route(['SOC', 'SW-Core', 'NGFW'], { color: C.alert, shape: 'key', hopDelay: 0, dur: 0.6 });
        }
        ctx.caption('O‘rtacha javob vaqti: <b>soatlar → soniyalar</b>', 'ok');
      },
    },
    {
      title: 'Xavf va cheklovlar, xulosa',
      simple: "AI ham xato qiladi: mijozning katta fayl yuklashini hujum deb o‘ylashi mumkin (yolg‘on signal). Xakerlar ham AIni aldashga urinadi. Shuning uchun yakuniy qarorni baribir inson tekshiradi.",
      text: `<ul><li><b>Yolg‘on signallar</b> (false positive) — qonuniy foydalanuvchi bloklanishi mumkin.</li><li><b>Adversarial hujumlar</b> — modelni aldash uchun maxsus o‘zgartirilgan trafik; <b>data poisoning</b> — o‘qitish ma’lumotini buzish.</li><li><b>Tushuntirilish</b> (XAI), maxfiylik, malakali kadrlar.</li></ul>
      <p>Eng yaxshi natija — <b>gibrid</b>: qoidalar + AI + inson nazorati. Baholash: Precision, Recall, F1, ROC-AUC.</p>`,
      async run(ctx) {
        await ctx.view([0, 17, 14], [0, 0, -1.5], 1.3);
        const t = ctx.table('metrics', 'Model baholash (test to‘plami)', ['Metrika', 'Qiymat']);
        t.rows([['Precision', '0.96'], ['Recall', '0.93'], ['F1', '0.94'], ['False positive', '1.8 %']]);
        ctx.caption('Yolg‘on signal: Mijozning katta fayl yuklashi “anomaliya” deb baholandi — inson tekshiruvi kerak', 'warn');
        await ctx.route(['Mijoz', 'Internet', 'NGFW'], { color: C.scan, label: 'upload 2 GB', sub: 'ball 0.71?', hopDelay: 0.05 });
        await ctx.route(['NGFW', 'SW-Core', 'Web'], { color: C.ok, label: 'analitik: ruxsat ✓', hopDelay: 0.05 });
      },
    },
  ],
};
