// 8-amaliy: Kirishni nazorat qilish ro'yxatlari (ACL)
const C = { ok: 0x4aa3ff, rep: 0x35e0a1, bad: 0xff5d5d, web: 0x4aa3ff, ftp: 0xc38bff, tel: 0xffb547 };

function aclTable(ctx, ext) {
  return ext
    ? ctx.table('acl', 'R1 — extended ACL 110 (G0/0 in)', ['#', 'Amal', 'Shart', 'Mos'], '⛨')
    : ctx.table('acl', 'R1 — standard ACL 10 (G0/1 out)', ['#', 'Amal', 'Shart', 'Mos'], '⛨');
}

/** ACE qatorlarini yuqoridan pastga tekshirish animatsiyasi */
async function evaluate(ctx, tbl, upto, permit) {
  for (let i = 0; i <= upto; i++) {
    tbl.mark(i);
    await ctx.wait(0.4);
  }
  tbl.flash(upto, 'hit');
  ctx.s.cnt = ctx.s.cnt || {};
  ctx.s.cnt[upto] = (ctx.s.cnt[upto] || 0) + 1;
  ctx.d.R1.pulse(permit ? 0x35e0a1 : 0xff5d5d, 2);
}

export default {
  kind: 'lab',
  num: 8,
  title: 'Kirishni nazorat qilish ro‘yxatlari (ACL)',
  subtitle: 'Standart va kengaytirilgan ACL, wildcard maska, yuqoridan pastga tekshirish, yashirin deny',
  tags: ['ACL', 'standard', 'extended', 'wildcard', 'access-group'],
  intro: {
    goal: 'Routerga “kimni o‘tkazish, kimni to‘xtatish” ro‘yxatini (ACL) yozamiz va paketlar ro‘yxat bo‘yicha qanday tekshirilishini ko‘ramiz.',
    analogy: 'Bino eshigidagi qo‘riqchi qo‘lida ro‘yxat bor. U har bir kelgan odamni ro‘yxatning yuqorisidan pastiga qarab tekshiradi va birinchi mos qatorga qarab “kirsin” yoki “kirmasin” deydi. Ro‘yxatda yo‘q odam — kiritilmaydi.',
    learn: ['Oddiy (standart) ACL: manba manzil bo‘yicha taqiqlash', 'Kengaytirilgan ACL: xizmat turi bo‘yicha (veb, FTP) ruxsat yoki taqiq', 'ACL qoidalari yuqoridan pastga tekshirilishini', 'Ro‘yxat oxirida “qolgan hammasi taqiqlangan” degan yashirin qoida borligini'],
  },

  setup(ctx) {
    ctx.dev('pc', 'PC-A1', [-11, 5.5], { ip: '192.168.10.10', prefix: 24, gw: '192.168.10.1' });
    ctx.dev('pc', 'PC-A2', [-5.5, 6], { ip: '192.168.10.11', prefix: 24, gw: '192.168.10.1', role: 'Mehmon' });
    ctx.dev('switch', 'SW-A', [-7.5, 0]);
    ctx.dev('router', 'R1', [0, -3], { info: { 'G0/0': '192.168.10.1', 'G0/1': '192.168.20.1' } });
    ctx.dev('switch', 'SW-B', [7.5, 0]);
    ctx.dev('server', 'Server', [11, -4], { ip: '192.168.20.100', role: 'WEB :80 · FTP :21' });
    ctx.dev('pc', 'PC-B', [6, 6], { ip: '192.168.20.10', prefix: 24, gw: '192.168.20.1' });
    ctx.link('PC-A1', 'SW-A');
    ctx.link('PC-A2', 'SW-A');
    ctx.link('SW-A', 'R1', { portA: 'Gi0/1', portB: 'G0/0', label: '192.168.10.0/24' });
    ctx.link('R1', 'SW-B', { portA: 'G0/1', portB: 'Gi0/1', label: '192.168.20.0/24' });
    ctx.link('Server', 'SW-B');
    ctx.link('PC-B', 'SW-B');
    ctx.view([0, 15, 21], [0, 0, 1.5]);
    ctx.legend([
      { color: '#4aa3ff', text: 'HTTP (TCP 80)' },
      { color: '#c38bff', text: 'FTP (TCP 21)' },
      { color: '#ffb547', text: 'Telnet (TCP 23)' },
      { color: '#ff5d5d', text: 'ACL rad etdi' },
    ]);
  },

  steps: [
    {
      title: 'ACL nima?',
      simple: 'Hozir hech qanday cheklov yo‘q: har qanday kompyuter serverga istalgan xizmat orqali kira oladi. Bu qo‘riqchisiz bino kabi.',
      text: `<p><b>ACL (Access Control List)</b> — router interfeysida paketlarni <b>ruxsat (permit)</b> yoki <b>rad (deny)</b> etuvchi qoidalar ro‘yxati. Har bir qator — <b>ACE</b>.</p>
      <ul><li><b>Standart</b> (1–99): faqat <b>manba IP</b> bo‘yicha.</li><li><b>Kengaytirilgan</b> (100–199): manba, manzil, protokol, port.</li></ul>
      <p>Hozir ACL yo‘q — hamma serverga kira oladi.</p>`,
      async run(ctx) {
        await ctx.view([0, 15, 21], [0, 0, 1.5], 1.2);
        await Promise.all([
          ctx.route(['PC-A1', 'SW-A', 'R1', 'SW-B', 'Server'], { color: C.web, label: 'HTTP', hopDelay: 0.05 }),
          ctx.route(['PC-A2', 'SW-A', 'R1', 'SW-B', 'Server'], { color: C.ftp, label: 'FTP', hopDelay: 0.05 }),
        ]);
        ctx.caption('ACL yo‘q: barcha trafikka ruxsat');
      },
    },
    {
      title: 'Standart ACL: mehmon kompyuterini bloklash',
      simple: 'Routerga ro‘yxat yozamiz: 1-qator — “mehmon kompyuteri (PC-A2) kirmasin”, 2-qator — “qolgan xodimlar kirsin”. Keyin bu ro‘yxatni server tomondagi eshikka (portga) osib qo‘yamiz.',
      text: `<p>PC-A2 (192.168.10.11) server tarmog‘iga umuman kirmasligi kerak. <code>access-list 10 deny host 192.168.10.11</code>, keyin qolganlarga <code>permit any</code>.</p>
      <p>Standart ACL <b>manzilga yaqin</b> interfeysga qo‘yiladi: G0/1 <b>out</b>. Oxirida har doim <b>yashirin deny any</b> bor!</p>`,
      async run(ctx) {
        const t = aclTable(ctx, false);
        const term = ctx.term('r1', 'R1 — CLI');
        await ctx.focus('R1', 9, 5);
        await term.cmd('R1(config)#', 'access-list 10 deny host 192.168.10.11');
        t.add(['10', '<span style="color:#ff5d5d">deny</span>', 'host 192.168.10.11', '0']);
        await term.cmd('R1(config)#', 'access-list 10 permit 192.168.10.0 0.0.0.255', null, 'wildcard');
        t.add(['20', '<span style="color:#35e0a1">permit</span>', '192.168.10.0 0.0.0.255', '0']);
        t.add(['—', '<span style="color:#6b7c92">deny</span>', '<span style="color:#6b7c92">any (yashirin)</span>', '0']);
        await term.cmd('R1(config)#', 'interface g0/1');
        await term.cmd('R1(config-if)#', 'ip access-group 10 out');
        ctx.linkOf('R1', 'SW-B').state('up', 'ACL 10 out');
        ctx.caption('ACL 10 G0/1 chiquvchi trafikka biriktirildi', 'ok');
      },
    },
    {
      title: 'Standart ACL sinovi',
      simple: 'Ekranda kuzating: mehmon kompyuteri yuborgan paket routerda qizil bo‘lib yo‘qoladi — ro‘yxatning 1-qatori uni to‘xtatdi. Xodim kompyuteri esa 2-qatorga mos keladi va o‘tib ketadi. O‘ngdagi jadvalda qaysi qator ishlagani belgilanadi.',
      text: `<p>Router ACE’larni <b>yuqoridan pastga</b> tekshiradi va <b>birinchi mos kelgan</b> qoidani qo‘llaydi — qolganlari tekshirilmaydi.</p>
      <p>PC-A2 → 1-qatorga mos → <b>deny</b>. PC-A1 → 1-qatorga mos emas, 2-qatorga mos → <b>permit</b>.</p>`,
      async run(ctx) {
        const t = aclTable(ctx, false);
        await ctx.view([0, 14, 19], [0, 0, 1]);
        ctx.caption('PC-A2 (192.168.10.11) → Server');
        await ctx.route(['PC-A2', 'SW-A', 'R1'], { color: C.ftp, label: 'src .11', hopDelay: 0.05, keep: false });
        await evaluate(ctx, t, 0, false);
        t.set(0, ['10', '<span style="color:#ff5d5d">deny</span>', 'host 192.168.10.11', '1']);
        await ctx.send('R1', 'SW-B', { color: C.bad, label: 'DENY', stopAt: 0.25, drop: true });
        ctx.caption('1-qator: <b>deny</b> — paket tashlandi', 'bad');
        await ctx.wait(0.6);
        ctx.caption('PC-A1 (192.168.10.10) → Server');
        await ctx.route(['PC-A1', 'SW-A', 'R1'], { color: C.web, label: 'src .10', hopDelay: 0.05 });
        await evaluate(ctx, t, 1, true);
        t.set(1, ['20', '<span style="color:#35e0a1">permit</span>', '192.168.10.0 0.0.0.255', '1']);
        await ctx.route(['R1', 'SW-B', 'Server'], { color: C.web, label: 'PERMIT', hopDelay: 0.05 });
        t.mark(-1);
        ctx.caption('2-qator: <b>permit</b> — paket o‘tdi', 'ok');
      },
    },
    {
      title: 'Kengaytirilgan ACL yaratish',
      simple: 'Endi aniqroq ro‘yxat: “saytga (veb, port 80) kirsin, FTP orqali fayl yuklash mumkin emas”. Kengaytirilgan ro‘yxat nafaqat “kim”, balki “qaysi xizmatga” ekanini ham tekshiradi — qo‘riqchi “qaysi xonaga ketyapsiz?” deb ham so‘ragandek.',
      text: `<p>Endi aniqroq siyosat: 192.168.10.0/24 tarmog‘i serverga <b>faqat veb (TCP 80)</b> orqali kirsin, <b>FTP</b> taqiqlansin, ping ruxsat.</p>
      <p>Kengaytirilgan ACL <b>manbaga yaqin</b> qo‘yiladi — keraksiz trafik tarmoq bo‘ylab bekorga yurmasin: G0/0 <b>in</b>.</p>`,
      async run(ctx) {
        ctx.ui.remove('acl');
        const t = aclTable(ctx, true);
        const term = ctx.term('r1', 'R1 — CLI');
        await ctx.focus('R1', 9, 5);
        await term.cmd('R1(config)#', 'interface g0/1');
        await term.cmd('R1(config-if)#', 'no ip access-group 10 out');
        ctx.linkOf('R1', 'SW-B').state('up');
        await term.cmd('R1(config)#', 'access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.100 eq 80');
        t.add(['10', '<span style="color:#35e0a1">permit</span>', 'tcp 10.0/24 → .100 eq 80', '0']);
        await term.cmd('R1(config)#', 'access-list 110 deny tcp any host 192.168.20.100 eq 21');
        t.add(['20', '<span style="color:#ff5d5d">deny</span>', 'tcp any → .100 eq 21', '0']);
        await term.cmd('R1(config)#', 'access-list 110 permit icmp any any');
        t.add(['30', '<span style="color:#35e0a1">permit</span>', 'icmp any any', '0']);
        t.add(['—', '<span style="color:#6b7c92">deny</span>', '<span style="color:#6b7c92">ip any any (yashirin)</span>', '0']);
        await term.cmd('R1(config)#', 'interface g0/0');
        await term.cmd('R1(config-if)#', 'ip access-group 110 in');
        ctx.linkOf('SW-A', 'R1').state('up', 'ACL 110 in');
        ctx.s.cnt = {};
        ctx.caption('ACL 110 G0/0 kiruvchi trafikka biriktirildi', 'ok');
      },
    },
    {
      title: 'HTTP — ruxsat (1-qator)',
      simple: 'Kompyuter saytni ochmoqchi. Qo‘riqchi ro‘yxatga qaraydi: 1-qator “veb — ruxsat” — mos keldi, paket o‘tadi va sahifa ochiladi.',
      text: `<p>PC-A1 brauzerda <code>http://192.168.20.100</code> ni ochadi: TCP, manzil port <b>80</b>. Birinchi qator mos keladi → <b>permit</b>. Veb sahifa yuklanadi.</p>`,
      async run(ctx) {
        const t = aclTable(ctx, true);
        await ctx.view([0, 14, 19], [0, 0, 1]);
        await ctx.route(['PC-A1', 'SW-A', 'R1'], { color: C.web, label: 'HTTP', sub: 'dst port 80', hopDelay: 0.05 });
        await evaluate(ctx, t, 0, true);
        t.set(0, ['10', '<span style="color:#35e0a1">permit</span>', 'tcp 10.0/24 → .100 eq 80', String(ctx.s.cnt[0])]);
        await ctx.route(['R1', 'SW-B', 'Server'], { color: C.web, label: 'HTTP GET /', hopDelay: 0.05 });
        await ctx.route(['Server', 'SW-B', 'R1', 'SW-A', 'PC-A1'], { color: C.rep, label: '200 OK', hopDelay: 0.05 });
        t.mark(-1);
        ctx.caption('Veb sahifa ochildi', 'ok');
      },
    },
    {
      title: 'FTP — rad etildi (2-qator)',
      simple: 'Endi kompyuter FTP orqali fayl yuklamoqchi. 1-qator mos kelmaydi, 2-qator esa “FTP — taqiq” — paket routerda to‘xtatiladi (qizil portlash).',
      text: `<p>PC-A1 FTP (port <b>21</b>) orqali ulanmoqchi. 1-qator mos emas (port 80 emas), 2-qator mos → <b>deny</b>. Router paketni tashlaydi va manbaga ICMP “administratively prohibited” yuborishi mumkin.</p>`,
      async run(ctx) {
        const t = aclTable(ctx, true);
        const term = ctx.term('pca1', 'PC-A1 — Command Prompt');
        await ctx.view([-4, 11, 15], [-4, 0, 1.5]);
        await term.cmd('C:\\>', 'ftp 192.168.20.100', 'Trying to connect...192.168.20.100');
        await ctx.route(['PC-A1', 'SW-A', 'R1'], { color: C.ftp, label: 'FTP', sub: 'dst port 21', hopDelay: 0.05, drop: false });
        await evaluate(ctx, t, 1, false);
        t.set(1, ['20', '<span style="color:#ff5d5d">deny</span>', 'tcp any → .100 eq 21', String(ctx.s.cnt[1])]);
        await ctx.send('R1', 'SW-B', { color: C.bad, label: 'DENY', stopAt: 0.2, drop: true });
        term.out('%Error opening ftp://192.168.20.100/ (Timed out)', 'err');
        t.mark(-1);
        ctx.caption('FTP bloklandi', 'bad');
      },
    },
    {
      title: 'Telnet — yashirin deny',
      simple: 'Telnet ro‘yxatning hech bir qatoriga mos kelmadi. Bunday holatda qoida oddiy: ro‘yxatda yo‘q bo‘lsa — kiritilmaydi. Bu ro‘yxat oxiridagi ko‘rinmas “qolgan hammasi taqiqlangan” qatori.',
      text: `<p>PC-A2 serverga <b>Telnet (23)</b> qilmoqchi. Hech bir aniq qator mos kelmaydi: port 80 emas, 21 emas, ICMP emas. Oxirida <b>yashirin <code>deny ip any any</code></b> ishlaydi.</p>
      <p>Shuning uchun har bir ACL’da kamida bitta <b>permit</b> bo‘lishi shart — aks holda u hamma trafikni bloklaydi!</p>`,
      async run(ctx) {
        const t = aclTable(ctx, true);
        await ctx.view([-4, 11, 15], [-4, 0, 1.5]);
        await ctx.route(['PC-A2', 'SW-A', 'R1'], { color: C.tel, label: 'Telnet', sub: 'dst port 23', hopDelay: 0.05 });
        await evaluate(ctx, t, 3, false);
        await ctx.send('R1', 'SW-B', { color: C.bad, label: 'implicit deny', stopAt: 0.2, drop: true });
        t.mark(-1);
        ctx.caption('Ro‘yxatda mos qator yo‘q → <b>avtomatik taqiq</b> (yashirin deny)', 'bad');
      },
    },
    {
      title: 'Tekshirish: show access-lists',
      simple: 'Routerdan ro‘yxatni ko‘rsatishni so‘raymiz. Har bir qator yonida nechta paket unga mos kelgani yozilgan — qo‘riqchi kun davomida kimni o‘tkazib, kimni qaytarganini hisoblab borgandek.',
      text: `<p><code>show access-lists</code> har bir ACE uchun <b>mos kelishlar soni (matches)</b>ni ko‘rsatadi — siyosat to‘g‘ri ishlayotganini tekshirish uchun eng muhim buyruq. <code>show ip interface g0/0</code> esa qaysi ACL biriktirilganini ko‘rsatadi.</p>`,
      async run(ctx) {
        const term = ctx.term('r1', 'R1 — CLI');
        await ctx.focus('R1', 9, 5);
        const c = ctx.s.cnt || {};
        await term.cmd('R1#', 'show access-lists',
          `Extended IP access list 110\n    10 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.100 eq www (${c[0] || 1} match(es))\n    20 deny tcp any host 192.168.20.100 eq ftp (${c[1] || 1} match(es))\n    30 permit icmp any any`);
        await term.cmd('R1#', 'show ip interface g0/0 | include access list', '  Outgoing access list is not set\n  Inbound  access list is 110');
      },
    },
    {
      title: 'Xulosa: ACL qoidalari',
      simple: 'ACL — qo‘riqchi ro‘yxati: yuqoridan pastga tekshiriladi, birinchi mos qator hal qiladi, ro‘yxatda yo‘q narsa taqiqlanadi. Shuning uchun aniq qoidalarni yuqoriga yozish kerak.',
      text: `<ul><li>Tekshiruv <b>yuqoridan pastga</b>, birinchi mos kelgan qoida qo‘llanadi — tartib muhim.</li><li>Oxirida <b>yashirin deny any</b>.</li><li>Wildcard maska: 0 — tekshir, 1 — e’tiborsiz (<code>0.0.0.255</code> = /24).</li><li>Standart ACL — manzilga yaqin; kengaytirilgan — manbaga yaqin.</li><li>Bir interfeysda, bir yo‘nalishda, bir protokol uchun <b>bitta</b> ACL.</li></ul>`,
      async run(ctx) {
        await ctx.view([0, 15, 21], [0, 0, 1.5], 1.4);
      },
    },
  ],
};
