// 3-amaliy: IP manzillash amaliyoti
const C = { icmp: 0x4aa3ff, reply: 0x35e0a1, arp: 0xffb547, bad: 0xff5d5d };

const toInt = (ip) => ip.split('.').reduce((a, o) => (a * 256 + (+o)) >>> 0, 0);
const toIp = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
const maskOf = (p) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
const bin8 = (o) => (+o).toString(2).padStart(8, '0');

function calc(ip, p) {
  const n = toInt(ip), m = maskOf(p);
  const net = (n & m) >>> 0, bc = (net | (~m >>> 0)) >>> 0;
  const hosts = p >= 31 ? (p === 31 ? 2 : 1) : 2 ** (32 - p) - 2;
  const f = n >>> 24;
  const cls = f < 128 ? 'A' : f < 192 ? 'B' : f < 224 ? 'C' : f < 240 ? 'D (multicast)' : 'E (tajriba)';
  const priv = f === 10 || (f === 172 && ((n >>> 16) & 255) >= 16 && ((n >>> 16) & 255) <= 31) || (f === 192 && ((n >>> 16) & 255) === 168);
  return { net: toIp(net), bc: toIp(bc), mask: toIp(m), first: p < 31 ? toIp(net + 1) : toIp(net), last: p < 31 ? toIp(bc - 1) : toIp(bc), hosts, cls, priv };
}

function bitsHtml(ip, p, title) {
  const b = ip.split('.').map(bin8).join('');
  let h = '';
  for (let i = 0; i < 32; i++) {
    if (i && i % 8 === 0) h += '<span class="sep" style="width:5px"></span>';
    h += `<span class="${p === undefined ? '' : i < p ? 'n' : 'h'}" style="width:9px;height:20px;font-size:10px;border-radius:2px">${b[i]}</span>`;
  }
  return `<div style="margin:6px 0 2px;font-size:11.5px;color:#9fb0c5">${title}</div><div class="bits" style="gap:1px;flex-wrap:nowrap">${h}</div>`;
}

export default {
  kind: 'lab',
  num: 3,
  title: 'IP manzillash amaliyoti',
  subtitle: 'Manzil sinflari, tarmoq va broadcast manzillarni hisoblash, subnetting va Packet Tracer’da tekshirish',
  tags: ['IPv4', 'sinflar', 'maska', 'broadcast', 'subnetting', 'ping'],
  intro: {
    goal: "IP manzil qanday tuzilganini, undan tarmoq va qurilma qismini qanday ajratishni hisoblab, natijani kompyuterlarda sinab ko‘ramiz.",
    analogy: "IP manzil — pochta manziliga o‘xshaydi: “Toshkent, Chilonzor ko‘chasi” qismi — tarmoq (mahalla), “15-uy” qismi — aniq qurilma. Maska esa manzilning qayeri ko‘cha, qayeri uy raqami ekanini ko‘rsatadi.",
    learn: ["IP manzil va maska qanday o‘qiladi", "Tarmoq manzili, broadcast va qurilmalar sonini hisoblash", "Tarmoqni kichik qismlarga bo‘lish (subnetting)", "Noto‘g‘ri manzil berilsa nima bo‘lishi"],
  },

  setup(ctx) {
    ctx.dev('switch', 'SW1', [-3, 0]);
    ctx.dev('pc', 'PC1', [-8.5, 5]);
    ctx.dev('pc', 'PC2', [-3, 6.5]);
    ctx.dev('pc', 'PC3', [2.5, 5.5]);
    ctx.dev('router', 'R1', [3.5, -4]);
    ctx.dev('switch', 'SW2', [9.5, -1]);
    ctx.dev('pc', 'PC4', [10, 5]);
    ctx.link('PC1', 'SW1');
    ctx.link('PC2', 'SW1');
    ctx.link('PC3', 'SW1');
    ctx.link('SW1', 'R1', { label: '192.168.1.0/24' });
    ctx.link('R1', 'SW2', { label: '192.168.2.0/24' });
    ctx.link('SW2', 'PC4');
    ctx.view([0.5, 12, 16], [0.5, 0.5, 0.5]);
    ctx.legend([{ color: '#4aa3ff', text: 'Tarmoq qismi (bitlar)' }, { color: '#35e0a1', text: 'Xost qismi (bitlar)' }]);
  },

  steps: [
    {
      title: 'IPv4 manzil tuzilishi',
      simple: "IP manzil 4 ta sondan iborat (har biri 0–255), kompyuter uchun esa bu 32 ta 0 va 1. Maska (/24) birinchi 24 ta bit “mahalla” (tarmoq), qolgan 8 tasi “uy raqami” (qurilma) ekanini bildiradi. O‘ngdagi rangli bitlarda ko‘k — tarmoq, yashil — qurilma qismi.",
      text: `<p>IPv4 manzil — <b>32 bit</b>, 8 bitdan iborat <b>4 ta oktet</b>; har bir oktet 0–255. Yozilishi: <code>192.168.10.25</code>.</p>
      <p>Manzil ikki qismdan iborat: <b>tarmoq qismi</b> (qaysi tarmoq) va <b>xost qismi</b> (tarmoqdagi qaysi qurilma). Chegarani <b>maska</b> yoki <b>prefiks</b> (/24) belgilaydi.</p>`,
      async run(ctx) {
        const el = ctx.note('bits', '192.168.10.25 — ikkilik ko‘rinish', '', '01');
        const oct = '192.168.10.25'.split('.');
        let html = `<div class="kv">${oct.map((o, i) => `<span>${i + 1}-oktet</span><span>${o} = ${bin8(o)}</span>`).join('')}</div>`;
        el.innerHTML = html + bitsHtml('192.168.10.25', undefined, '32 bit:');
        await ctx.wait(0.8);
        el.innerHTML = html + bitsHtml('192.168.10.25', 24, '/24 prefiks: 24 bit tarmoq + 8 bit xost') + bitsHtml('255.255.255.0', 24, 'Maska 255.255.255.0:');
        ctx.caption('<b>/24</b> = 255.255.255.0 → birinchi 24 bit tarmoqni bildiradi');
      },
    },
    {
      title: 'Manzil sinflari va xususiy manzillar',
      simple: "Manzillar birinchi soniga qarab sinflarga bo‘linadi: A — juda katta tarmoqlar, B — o‘rtacha, C — kichik. Ba’zi manzillar (10.x, 172.16–31.x, 192.168.x) “xususiy” — ular faqat uy yoki ofis ichida ishlatiladi, xuddi binodagi ichki xona raqamlari kabi.",
      text: `<p>Klassik bo‘linish birinchi oktet bo‘yicha: <b>A</b> 1–126 (/8), <b>B</b> 128–191 (/16), <b>C</b> 192–223 (/24), <b>D</b> 224–239 (multicast), <b>E</b> 240–255 (tajriba). 127.x.x.x — loopback.</p>
      <p><b>Xususiy (private)</b> diapazonlar (RFC 1918): <code>10.0.0.0/8</code>, <code>172.16.0.0/12</code>, <code>192.168.0.0/16</code> — Internetda marshrutlanmaydi.</p>`,
      async run(ctx) {
        const t = ctx.table('cls', 'Manzillarni tasniflash', ['Manzil', 'Sinf', 'Turi', 'Standart maska']);
        const masks = { A: '255.0.0.0', B: '255.255.0.0', C: '255.255.255.0' };
        for (const ip of ['10.15.3.7', '172.20.1.1', '192.168.0.100', '8.8.8.8', '150.10.20.30', '224.0.0.5']) {
          const r = calc(ip, 24);
          t.add([ip, r.cls, r.cls.startsWith('D') ? 'multicast' : r.priv ? 'xususiy' : 'ommaviy', masks[r.cls] || '—'], true, r.priv ? 'ok' : '');
          await ctx.wait(0.5);
        }
      },
    },
    {
      title: 'Masala 1: tarmoq va broadcast (192.168.10.25/24)',
      simple: "Hisoblaymiz: qurilma qismini nollar bilan to‘ldirsak — tarmoq manzili (mahalla nomi), birlar bilan to‘ldirsak — broadcast (hammaga e’lon manzili). Qolganlari — kompyuterlarga beriladigan manzillar: bu yerda 254 ta.",
      text: `<p><b>Tarmoq manzili</b> = IP <b>AND</b> maska (xost bitlari 0 ga). <b>Broadcast</b> = xost bitlarining hammasi 1.</p>
      <p>192.168.10.25/24 → tarmoq <code>192.168.10.0</code>, broadcast <code>192.168.10.255</code>, foydalanish mumkin: <code>.1 – .254</code> (2⁸ − 2 = <b>254</b> xost).</p>`,
      async run(ctx) {
        const el = ctx.note('bits', '192.168.10.25/24 — hisoblash', '', '01');
        const r = calc('192.168.10.25', 24);
        const parts = [
          bitsHtml('192.168.10.25', 24, 'IP manzil'),
          bitsHtml('255.255.255.0', 24, 'Maska (AND)'),
          bitsHtml(r.net, 24, `Tarmoq = ${r.net} (xost bitlari 0)`),
          bitsHtml(r.bc, 24, `Broadcast = ${r.bc} (xost bitlari 1)`),
        ];
        let html = '';
        for (const p of parts) { html += p; el.innerHTML = html; await ctx.wait(0.7); }
        el.innerHTML = html + `<div class="kv" style="margin-top:8px"><span>Tarmoq</span><span>${r.net}</span><span>Broadcast</span><span>${r.bc}</span><span>Diapazon</span><span>${r.first} – ${r.last}</span><span>Xostlar</span><span>${r.hosts}</span></div>`;
        ctx.caption(`Tarmoq <b>${r.net}</b> · Broadcast <b>${r.bc}</b> · ${r.hosts} ta xost`, 'ok');
      },
    },
    {
      title: 'Masala 2: subnetting — 192.168.1.0/24 ni 4 ga bo‘lish',
      simple: "Bitta katta tarmoqni 4 ta kichik bo‘limga ajratamiz — xuddi katta zalni devorlar bilan 4 ta xonaga bo‘lgandek. Har bir bo‘limda 62 ta qurilmaga joy bor. Ekranda har bir bo‘lim o‘z rangida.",
      text: `<p>4 ta kichik tarmoq kerak → 2 bit qarz olamiz (2² = 4). Yangi prefiks <b>/26</b> (255.255.255.192), har birida 64 manzil, <b>62 xost</b>.</p>
      <p>Qadam (blok o‘lchami) = 256 − 192 = <b>64</b>: .0, .64, .128, .192.</p>`,
      async run(ctx) {
        const t = ctx.table('sub', '192.168.1.0/24 → 4 × /26', ['Subnet', 'Tarmoq', 'Diapazon', 'Broadcast']);
        const el = ctx.note('bits', '/26 maska', bitsHtml('255.255.255.192', 26, '255.255.255.192 — 26 bit tarmoq, 6 bit xost'), '01');
        for (let i = 0; i < 4; i++) {
          const r = calc(`192.168.1.${i * 64}`, 26);
          t.add([`#${i + 1}`, `${r.net}/26`, `${r.first.split('.')[3]}–${r.last.split('.')[3]}`, r.bc]);
          await ctx.wait(0.6);
        }
        const r = calc('192.168.1.100', 26);
        el.innerHTML += bitsHtml('192.168.1.100', 26, `Misol: 192.168.1.100/26 → tarmoq ${r.net}, broadcast ${r.bc}`);
        t.mark(1);
        ctx.caption('192.168.1.100 — <b>2-subnet</b> (192.168.1.64/26) ga tegishli');
      },
    },
    {
      title: 'Packet Tracer: PC’larga IP berish va ping',
      simple: "Bir tarmoqdagi kompyuterlarga manzil berdik va ping bilan tekshirdik. Ular bitta “mahallada”, shuning uchun bir-birini to‘g‘ridan-to‘g‘ri topadi — javob darhol keldi.",
      text: `<p>Topshiriq: PC1 = <code>192.168.1.10/24</code>, PC2 = <code>192.168.1.11/24</code>, ikkalasi SW1 ga ulangan (<b>Desktop → IP Configuration</b>).</p>
      <p>Ikkala manzil <b>bitta tarmoqda</b> (192.168.1.0/24) — shuning uchun ular marshrutizatorsiz, to‘g‘ridan-to‘g‘ri aloqa qiladi.</p>`,
      async run(ctx) {
        const { d } = ctx;
        d.PC1.set({ ip: '192.168.1.10', prefix: 24, gw: '192.168.1.1' });
        d.PC2.set({ ip: '192.168.1.11', prefix: 24, gw: '192.168.1.1' });
        d.R1.info['G0/1'] = '192.168.2.1';
        d.R1.set({ ip: '192.168.1.1' });
        d.PC4.set({ ip: '192.168.2.10', prefix: 24, gw: '192.168.2.1' });
        await ctx.view([-4, 8, 12], [-4.5, 0.5, 2.5]);
        const term = ctx.term('pc1', 'PC1 — Command Prompt');
        await term.cmd('C:\\>', 'ping 192.168.1.11', 'Pinging 192.168.1.11 with 32 bytes of data:');
        await ctx.send('PC1', 'SW1', { color: C.arp, label: 'ARP ?', shape: 'frame' });
        await ctx.flood('SW1', { color: C.arp, label: 'ARP ?', shape: 'frame' }, ['PC1']);
        await ctx.route(['PC2', 'SW1', 'PC1'], { color: C.reply, label: 'ARP ✓', shape: 'frame', hopDelay: 0 });
        for (let i = 0; i < 2; i++) {
          await ctx.route(['PC1', 'SW1', 'PC2'], { color: C.icmp, label: 'Echo Req', hopDelay: 0 });
          await ctx.route(['PC2', 'SW1', 'PC1'], { color: C.reply, label: 'Echo Reply', hopDelay: 0 });
          term.out('Reply from 192.168.1.11: bytes=32 time<1ms TTL=128', 'ok');
        }
        ctx.caption('Bitta tarmoq ichida — ping muvaffaqiyatli', 'ok');
      },
    },
    {
      title: 'Boshqa tarmoqqa: shlyuz orqali',
      simple: "Boshqa tarmoqdagi kompyuterga yozish uchun xat mahalladagi pochta bo‘limiga — routerga (shlyuz) topshiriladi, u esa keyingi tarmoqqa yetkazadi. Javobdagi TTL 1 ga kamaygan — bu paket bitta routerdan o‘tganini bildiradi.",
      text: `<p>PC4 = <code>192.168.2.10/24</code> — <b>boshqa tarmoq</b>. PC1 maskani qo‘llab buni aniqlaydi va paketni <b>default gateway</b> — R1 (192.168.1.1) ga yuboradi.</p>
      <p>R1 ikki tarmoqni bog‘laydi: G0/0 = 192.168.1.1, G0/1 = 192.168.2.1.</p>`,
      async run(ctx) {
        await ctx.view([1.5, 11, 15], [1.5, 0.5, 0.5]);
        const term = ctx.term('pc1', 'PC1 — Command Prompt');
        await term.cmd('C:\\>', 'ping 192.168.2.10', 'Pinging 192.168.2.10 with 32 bytes of data:');
        ctx.caption('192.168.2.10 boshqa tarmoqda — paket shlyuzga (<b>192.168.1.1</b>) yuboriladi');
        await ctx.route(['PC1', 'SW1', 'R1', 'SW2', 'PC4'], { color: C.icmp, label: 'Echo Req', hopDelay: 0.05 });
        await ctx.route(['PC4', 'SW2', 'R1', 'SW1', 'PC1'], { color: C.reply, label: 'Echo Reply', hopDelay: 0.05 });
        term.out('Reply from 192.168.2.10: bytes=32 time=1ms TTL=127', 'ok');
        ctx.caption('TTL=127 — paket bitta marshrutizatordan o‘tdi', 'ok');
      },
    },
    {
      title: 'Xato sozlash: noto‘g‘ri tarmoq manzili',
      simple: "PC3 ga xato manzil berilgan — u go‘yo boshqa mahallada yashayotgandek. Shuning uchun uni hech kim topa olmaydi va ping ishlamaydi (qizil). Manzilni to‘g‘rilaganimizdan keyin aloqa tiklandi — xatolarni topishda shu usul ko‘p ishlatiladi.",
      text: `<p>PC3 SW1 ga ulangan, lekin unga xato manzil berilgan: <code>192.168.2.11/24</code>. PC1 uni <b>boshqa tarmoqda</b> deb hisoblaydi va paketni R1 ga yuboradi. R1 uni 192.168.2.0 tarmog‘iga (SW2 tomonga) jo‘natadi — u yerda bunday xost yo‘q!</p>
      <p>Natija: <b>Request timed out</b>. Tuzatish: PC3 ga <code>192.168.1.12/24</code> berish.</p>`,
      async run(ctx) {
        const { d } = ctx;
        d.PC3.set({ ip: '192.168.2.11', prefix: 24 });
        d.PC3.ring('#ff5d5d');
        d.PC3.badge('xato IP', '#ff5d5d');
        await ctx.view([1.5, 11, 15], [1.5, 0.5, 0.5]);
        const term = ctx.term('pc1', 'PC1 — Command Prompt');
        await term.cmd('C:\\>', 'ping 192.168.2.11', 'Pinging 192.168.2.11 with 32 bytes of data:');
        await ctx.route(['PC1', 'SW1', 'R1', 'SW2'], { color: C.icmp, label: 'Echo Req', hopDelay: 0.05 });
        ctx.caption('R1 so‘raydi: “192.168.2.11 kim?” — <b>hech kim javob bermadi</b>', 'bad');
        await ctx.flood('SW2', { color: C.arp, label: 'ARP 2.11?', shape: 'frame', drop: true }, ['R1']);
        term.out('Request timed out.', 'err');
        term.out('Request timed out.', 'err');
        await ctx.wait(0.6);
        d.PC3.set({ ip: '192.168.1.12', prefix: 24, gw: '192.168.1.1' });
        d.PC3.ring(null);
        d.PC3.clearBadges();
        d.PC3.badge('tuzatildi', '#35e0a1');
        await term.cmd('C:\\>', 'ping 192.168.1.12', '');
        await ctx.route(['PC1', 'SW1', 'PC3'], { color: C.icmp, label: 'Echo Req', hopDelay: 0 });
        await ctx.route(['PC3', 'SW1', 'PC1'], { color: C.reply, label: 'Echo Reply', hopDelay: 0 });
        term.out('Reply from 192.168.1.12: bytes=32 time<1ms TTL=128', 'ok');
        ctx.caption('Manzil tuzatildi — PC3 javob bermoqda', 'ok');
      },
    },
    {
      title: 'Mustaqil mashq: kalkulyator va test',
      simple: "Endi o‘zingiz sinab ko‘ring: o‘ngdagi kalkulyatorga istalgan IP manzil va maskani yozing — tarmoq, broadcast va qurilmalar soni darhol chiqadi. Keyin test savollariga javob bering.",
      text: `<p>O‘ng paneldagi <b>kalkulyator</b>ga istalgan IP va prefiksni kiriting — tarmoq, broadcast, diapazon va sinf hisoblanadi.</p>
      <p>So‘ng <b>nazorat savoli</b>ga javob bering: <code>192.168.0.100/24</code> ning tarmoq va broadcast manzili qanday?</p>`,
      async run(ctx) {
        const el = ctx.note('calc', 'IP kalkulyator', `
          <div class="form">
            <div style="display:grid;grid-template-columns:1fr 70px;gap:8px">
              <label>IP manzil<input id="c-ip" value="172.16.45.200"></label>
              <label>Prefiks<input id="c-p" type="number" min="0" max="32" value="20"></label>
            </div>
            <div id="c-out"></div>
          </div>`, '🧮');
        const run = () => {
          const ip = el.querySelector('#c-ip').value.trim(), p = +el.querySelector('#c-p').value;
          const out = el.querySelector('#c-out');
          if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip) || ip.split('.').some((o) => +o > 255) || !(p >= 0 && p <= 32)) {
            out.innerHTML = '<div style="color:#ff5d5d;font-size:12px">Noto‘g‘ri manzil yoki prefiks</div>';
            return;
          }
          const r = calc(ip, p);
          out.innerHTML = bitsHtml(ip, p, 'Ikkilik ko‘rinish') + `<div class="kv" style="margin-top:8px">
            <span>Maska</span><span>${r.mask}</span><span>Tarmoq</span><span>${r.net}/${p}</span><span>Broadcast</span><span>${r.bc}</span>
            <span>Diapazon</span><span>${r.first} – ${r.last}</span><span>Xostlar</span><span>${r.hosts.toLocaleString()}</span>
            <span>Sinf</span><span>${r.cls} · ${r.priv ? 'xususiy' : 'ommaviy'}</span></div>`;
        };
        el.querySelector('#c-ip').oninput = run;
        el.querySelector('#c-p').oninput = run;
        run();
        const q = ctx.note('quiz', 'Nazorat savoli', `
          <p><b>192.168.0.100/24</b> uchun:</p>
          <div class="form">
            <label>Tarmoq manzili<input id="q-n" placeholder="masalan 10.0.0.0"></label>
            <label>Broadcast manzili<input id="q-b" placeholder="masalan 10.0.0.255"></label>
            <button class="btn" id="q-go">Tekshirish</button>
            <div id="q-r" style="font-size:12.5px"></div>
          </div>`, '?');
        q.querySelector('#q-go').onclick = () => {
          const n = q.querySelector('#q-n').value.trim(), b = q.querySelector('#q-b').value.trim();
          const ok1 = n === '192.168.0.0' || n === '192.168.0.0/24', ok2 = b === '192.168.0.255';
          q.querySelector('#q-r').innerHTML = `<div style="color:${ok1 ? '#35e0a1' : '#ff5d5d'}">Tarmoq: ${ok1 ? '✔ to‘g‘ri' : '✘ xato'}</div><div style="color:${ok2 ? '#35e0a1' : '#ff5d5d'}">Broadcast: ${ok2 ? '✔ to‘g‘ri' : '✘ xato'}</div>`;
        };
        await ctx.view([0.5, 12, 16], [0.5, 0.5, 0.5], 1.2);
      },
    },
  ],
};
