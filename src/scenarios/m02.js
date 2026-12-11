// 2-ma'ruza: IP manzillash va subnetting
const C = { data: 0x4aa3ff, ok: 0x35e0a1, bad: 0xff5d5d, bc: 0xffb547 };
const SUB = ['#4aa3ff', '#35e0a1', '#ffb547', '#ff6bd5'];

const ip2n = (s) => s.split('.').reduce((a, o) => ((a << 8) | (+o & 255)) >>> 0, 0);
const n2ip = (n) => [24, 16, 8, 0].map((b) => (n >>> b) & 255).join('.');
const maskN = (p) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
const bin8 = (n) => [24, 16, 8, 0].map((b) => ((n >>> b) & 255).toString(2).padStart(8, '0'));

/** ikkilik bitlar: prefiksgacha .n (tarmoq), keyin .h (host) */
function bitsHtml(n, prefix) {
  let i = 0, out = '';
  for (const oct of bin8(n)) {
    for (const b of oct) { out += `<span class="${i < prefix ? 'n' : 'h'}" style="width:9px;height:19px;font-size:10px;border-radius:2px">${b}</span>`; i++; }
    if (i < 32) out += '<span class="sep" style="width:3px"></span>';
  }
  return `<div class="bits" style="gap:1px;flex-wrap:nowrap">${out}</div>`;
}

function calc(ip, p) {
  const n = ip2n(ip), m = maskN(p);
  const net = (n & m) >>> 0, bc = (net | (~m >>> 0)) >>> 0;
  const hosts = p >= 31 ? (p === 31 ? 2 : 1) : 2 ** (32 - p) - 2;
  return { net, bc, m, first: p >= 31 ? net : net + 1, last: p >= 31 ? bc : bc - 1, hosts };
}

const PCS = ['PC1', 'PC2', 'PC3', 'PC4'];

export default {
  kind: 'lecture',
  num: 2,
  title: 'IP manzillash va subnetting',
  subtitle: 'IPv4 tuzilishi, ikkilik ko‘rinish, sinflar, maska/CIDR, subnetting, VLSM va IPv6',
  tags: ['IPv4', 'Maska', 'CIDR', 'Subnetting', 'VLSM', 'IPv6'],
  intro: {
    goal: 'Kompyuterning tarmoqdagi “uy manzili” — IP manzil qanday tuzilganini va katta tarmoqni kichik qismlarga qanday bo‘lishni ko‘ramiz.',
    analogy: 'IP manzil — pochta manzili kabi: “shahar, ko‘cha” qismi (tarmoq) va “uy raqami” qismi (qurilma). Bir ko‘chadagi uylar bir-biriga to‘g‘ridan-to‘g‘ri borishi mumkin, boshqa ko‘chaga esa pochta (router) orqali.',
    learn: ['IP manzil nimadan iborat va nega 4 ta sondan tuzilgan', 'Maska manzilning qaysi qismi “ko‘cha”, qaysi qismi “uy” ekanini qanday ko‘rsatadi', 'Bitta tarmoqni bir nechta kichik tarmoqlarga qanday bo‘lish mumkin', 'Kalkulyator yordamida o‘zingiz hisoblashni'],
  },

  setup(ctx) {
    ctx.dev('l3switch', 'Core', [0, -3], { role: 'L3 marshrutlash' });
    const pos = [[-9, 3.5], [-3, 5.5], [3, 5.5], [9, 3.5]];
    PCS.forEach((n, i) => {
      ctx.dev('pc', n, pos[i], { ip: `192.168.1.${(i + 1) * 10}`, prefix: 24, mac: `00:50:56:0${i}:AB:1${i}` });
      ctx.link(n, 'Core');
    });
    ctx.view([0, 9.5, 16], [0, 0.8, 0.5]);
    ctx.legend([{ color: '#4aa3ff', text: 'Tarmoq qismi (network)' }, { color: '#35e0a1', text: 'Host qismi' }, { color: '#ffb547', text: 'Broadcast' }]);
  },

  steps: [
    {
      title: 'IP manzil nima?',
      simple: 'Hozir ekranda bitta ofisdagi kompyuterlarni ko‘ryapsiz, har birining ustida o‘z “uy manzili” — IP manzili yozilgan. PC1 PC3 ga xat yuboryapti: ular bitta “ko‘cha”da (bitta tarmoqda) yashagani uchun xat to‘g‘ridan-to‘g‘ri boradi.',
      text: `<p><b>IP manzil</b> — tarmoqdagi har bir qurilmaning noyob <b>mantiqiy</b> identifikatori. U ikki qismdan iborat: <span class="hl">tarmoq (network)</span> va <span class="hl">qurilma (host)</span> qismi.</p>
      <p>MAC — fizik (kartaga yozilgan), IP — mantiqiy va o‘zgaruvchan (statik yoki DHCP orqali). Bitta tarmoqdagi barcha qurilmalarda tarmoq qismi bir xil.</p>`,
      async run(ctx) {
        ctx.note('ipmac', 'IP va MAC farqi', `<div class="kv"><span>IP (L3)</span><span>192.168.1.10 — 32 bit</span><span>MAC (L2)</span><span>00:50:56:00:AB:10 — 48 bit</span><span>IP beriladi</span><span>statik / DHCP</span><span>MAC beriladi</span><span>ishlab chiqaruvchi</span></div>`, '⇄');
        await ctx.view([0, 9.5, 16], [0, 0.8, 0.5]);
        ctx.caption('PC1 (192.168.1.10) → PC3 (192.168.1.30): bitta tarmoq 192.168.1.0/24');
        await ctx.route(['PC1', 'Core', 'PC3'], { color: C.data, label: '→ 192.168.1.30' });
        await ctx.route(['PC3', 'Core', 'PC1'], { color: C.ok, label: 'javob' });
      },
    },
    {
      title: 'IPv4 ning ikkilik ko‘rinishi',
      simple: 'Biz IP manzilni 192.168.1.10 deb o‘qiymiz, kompyuter esa uni faqat 0 va 1 lardan iborat 32 ta belgi sifatida ko‘radi. O‘ngdagi panelda ko‘k bitlar — “ko‘cha nomi” (tarmoq qismi), yashil bitlar — “uy raqami” (qurilma qismi).',
      text: `<p>IPv4 manzil — <b>32 bit</b>, 4 ta <b>oktet</b> (har biri 8 bit, 0–255). Inson uchun o‘nlik-nuqtali yoziladi, kompyuter esa ikkilikda ishlaydi.</p>
      <p>192 = 128+64 → <code>11000000</code>; 168 = 128+32+8 → <code>10101000</code>. /24 da birinchi 24 bit — tarmoq, oxirgi 8 bit — host.</p>`,
      async run(ctx) {
        const el = ctx.note('bin', '192.168.1.10 /24 — ikkilikda', `${bitsHtml(ip2n('192.168.1.10'), 24)}<p style="margin-top:8px">Oktet vaznlari: <code>128 64 32 16 8 4 2 1</code></p>`, '01');
        await ctx.focus('PC1', 8, 4);
        const pkt = ctx.packet({ color: C.data, label: '192.168.1.10', sub: '11000000.10101000.00000001.00001010' });
        await pkt.to(ctx.d['PC1'].pos.clone().setY(3.2), 0.01);
        await ctx.wait(2.2);
        pkt.remove();
        el.querySelectorAll('.bits span').forEach((s) => s.classList.contains('n') && (s.title = 'tarmoq'));
        ctx.caption('Ko‘k — “ko‘cha” (tarmoq) qismi, yashil — “uy raqami” (qurilma) qismi');
      },
    },
    {
      title: 'Manzil sinflari va xususiy diapazonlar',
      simple: 'Manzillar telefon raqamlariga o‘xshab guruhlarga bo‘lingan. Ba’zi manzillar “ichki” — faqat uy yoki ofis ichida ishlaydi (ichki telefon raqamlari kabi) va Internetda ishlatilmaydi. 192.168.x.x aynan shunday ichki manzil.',
      text: `<p>Dastlab (1981) manzillar birinchi bitlari bo‘yicha <b>sinflarga</b> bo‘lingan. Bugun <b>CIDR</b> ishlatiladi, lekin sinflar asos sifatida o‘rganiladi.</p>
      <p><b>Xususiy (RFC 1918)</b> manzillar internetda marshrutlanmaydi: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16. Maxsus: 127.0.0.1 (loopback), 169.254.x.x (APIPA).</p>`,
      async run(ctx) {
        const t = ctx.table('cls', 'IPv4 sinflari', ['Sinf', '1-oktet', 'Bitlar', 'Maska', 'Vazifa']);
        const rows = [
          ['A', '1–126', '0xxx', '/8', 'yirik tarmoqlar'],
          ['B', '128–191', '10xx', '/16', 'o‘rta tarmoqlar'],
          ['C', '192–223', '110x', '/24', 'kichik tarmoqlar'],
          ['D', '224–239', '1110', '—', 'multicast'],
          ['E', '240–255', '1111', '—', 'tajriba uchun'],
        ];
        for (const r of rows) { t.add(r); await ctx.wait(0.35); }
        t.mark(2);
        ctx.table('priv', 'Xususiy manzillar (RFC 1918)', ['Diapazon', 'Prefiks']).rows([['10.0.0.0 – 10.255.255.255', '/8'], ['172.16.0.0 – 172.31.255.255', '/12'], ['192.168.0.0 – 192.168.255.255', '/16']]);
        PCS.forEach((n) => ctx.d[n].badge('C sinf', '#ffb547'));
        ctx.caption('192.168.1.x — C sinfiga mansub xususiy manzil');
        await ctx.wait(1);
      },
    },
    {
      title: 'Tarmoq maskasi va CIDR',
      simple: 'Maska kompyuterga “sening ko‘chang qayergacha” ekanini aytadi. Ekranda bitta kompyuterga boshqa ko‘chaning manzili noto‘g‘ri yozilgan: u qo‘shnisini “boshqa ko‘chada” deb o‘ylaydi, pochtachi (shlyuz) ham yo‘q — shuning uchun xat yetib bormay, yo‘qolib ketyapti.',
      text: `<p><b>Maska</b> qaysi bitlar tarmoqqa tegishli ekanini ko‘rsatadi: 255.255.255.0 = <code>/24</code> (24 ta “1”). Tarmoq manzili = <b>IP AND maska</b>.</p>
      <p>Qurilma qabul qiluvchi o‘z tarmog‘ida ekanini shunday aniqlaydi. Agar PC3 manzili 192.168.<b>2</b>.30 ga o‘zgarsa, PC1 uchun u <b>boshqa tarmoq</b> — shlyuzsiz paket yetib bormaydi.</p>`,
      async run(ctx) {
        PCS.forEach((n) => ctx.d[n].clearBadges());
        ctx.note('and', 'IP AND Maska = Tarmoq manzili', `
          <p>IP: 192.168.1.10</p>${bitsHtml(ip2n('192.168.1.10'), 24)}
          <p style="margin-top:6px">Maska: 255.255.255.0 (/24)</p>${bitsHtml(maskN(24), 24)}
          <p style="margin-top:6px">Tarmoq: <b>192.168.1.0</b></p>${bitsHtml(ip2n('192.168.1.0'), 24)}`, '∧');
        await ctx.view([0, 9.5, 16], [0, 0.8, 0.5]);
        ctx.d['PC3'].set({ ip: '192.168.2.30' });
        ctx.d['PC3'].badge('boshqa tarmoq', '#ff5d5d');
        ctx.caption('PC1 noto‘g‘ri sozlangan: qo‘shnisini “boshqa ko‘chada” deb o‘ylaydi, pochtachi (shlyuz) esa yo‘q');
        await ctx.send('PC1', 'Core', { color: C.bad, label: '→ 192.168.2.30', drop: true });
        ctx.caption('Paket tashlandi: “Destination host unreachable”', 'bad');
        await ctx.wait(1);
        ctx.d['PC3'].set({ ip: '192.168.1.30' });
        ctx.d['PC3'].clearBadges();
      },
    },
    {
      title: 'Subnetting: /24 ni 4 ta /26 ga bo‘lish',
      simple: 'Bitta katta ko‘chani 4 ta kichik ko‘chaga bo‘ldik — har biri o‘z rangida (poldagi halqalar). Ekranda boshqa ko‘chaga xat markaziy qurilma (Core) orqali o‘tyapti, “hammaga e’lon” (broadcast) esa faqat o‘z ko‘chasida qolyapti.',
      text: `<p>Hostdan <b>2 bit</b> “qarz” olamiz: /24 → <b>/26</b> (255.255.255.192). 2² = <b>4 ta subnet</b>, har birida 2⁶ − 2 = <b>62 ta host</b> (tarmoq va broadcast manzillari ishlatilmaydi).</p>
      <p>Endi har bir PC alohida subnetda — ular orasidagi trafik <b>L3 kommutator</b> (marshrutlash) orqali o‘tadi, broadcast esa subnet ichida qoladi.</p>`,
      async run(ctx) {
        const t = ctx.table('sub', '192.168.1.0/24 → 4 × /26', ['Subnet', 'Hostlar', 'Broadcast']);
        await ctx.view([0, 10, 15.5], [0, 0.8, 0.5]);
        for (let i = 0; i < 4; i++) {
          const net = 192 * 0 + i * 64;
          const d = ctx.d[PCS[i]];
          d.set({ ip: `192.168.1.${net + 10}`, prefix: 26 });
          d.ring(SUB[i]);
          t.add([`<span style="color:${SUB[i]}">192.168.1.${net}/26</span>`, `.${net + 1} – .${net + 62}`, `.${net + 63}`]);
          d.pulse(SUB[i], 2);
          await ctx.wait(0.4);
        }
        ctx.caption('PC1 boshqa “ko‘cha”dagi PC3 ga yozyapti — xat markaziy Core orqali o‘tadi');
        await ctx.route(['PC1', 'Core', 'PC3'], { color: C.data, label: '.10 → .138' });
        ctx.caption('Broadcast 192.168.1.63 faqat 0-subnet ichida — Core uni boshqa subnetlarga o‘tkazmaydi', 'warn');
        await ctx.send('PC1', 'Core', { color: C.bc, label: 'broadcast .63', drop: true, dropColor: C.bc });
      },
    },
    {
      title: 'VLSM: o‘zgaruvchan uzunlikdagi maska',
      simple: 'Har bir bo‘limga kerakli o‘lchamda “ko‘cha” beramiz: 50 kishilik bo‘limga katta, 2 ta router orasidagi ulanishga juda kichik. Xuddi turli oilalarga turli o‘lchamdagi uy bergandek — manzillar behuda ketmaydi.',
      text: `<p><b>VLSM</b> — har bir subnetga ehtiyojga qarab turli prefiks beriladi, manzillar tejaladi. Avval eng katta subnet ajratiladi:</p>
      <ul><li>100 host → <b>/25</b> (126 host)</li><li>50 host → <b>/26</b> (62)</li><li>20 host → <b>/27</b> (30)</li><li>Router–router ulanish → <b>/30</b> (2)</li></ul>`,
      async run(ctx) {
        const plan = [['192.168.1.0', 25, 'Bo‘lim A (100)'], ['192.168.1.128', 26, 'Bo‘lim B (50)'], ['192.168.1.192', 27, 'Bo‘lim C (20)'], ['192.168.1.224', 30, 'WAN (2)']];
        const t = ctx.table('vlsm', 'VLSM rejasi', ['Subnet', 'Maska', 'Host', 'Bo‘lim']);
        const bar = ctx.note('vbar', 'Manzil maydoni (256 ta)', `<div style="display:flex;height:26px;border-radius:6px;overflow:hidden;font:700 10px monospace">${plan.map(([n, p], i) => `<div style="flex:${2 ** (32 - p)};background:${SUB[i]};color:#04101d;display:grid;place-items:center">/${p}</div>`).join('')}<div style="flex:28;background:#1a2433;color:#6b7c92;display:grid;place-items:center">bo‘sh</div></div>`, '▭');
        void bar;
        for (let i = 0; i < 4; i++) {
          const [n, p, name] = plan[i];
          const r = calc(n, p);
          t.add([`<span style="color:${SUB[i]}">${n}/${p}</span>`, n2ip(r.m), r.hosts, name]);
          ctx.d[PCS[i]].set({ ip: n2ip(r.first), prefix: p });
          ctx.d[PCS[i]].pulse(SUB[i], 2);
          await ctx.wait(0.45);
        }
        ctx.caption('Hech bir subnet ortiqcha katta emas — manzillar tejaldi', 'ok');
      },
    },
    {
      title: 'Interaktiv subnet kalkulyatori',
      simple: 'O‘ngdagi kalkulyatorga istalgan IP manzil va prefiksni yozing — u tarmoq manzili, birinchi va oxirgi qurilma manzili hamda nechta qurilma sig‘ishini darhol hisoblab beradi. O‘zingiz sinab ko‘ring!',
      text: `<p>O‘ng paneldagi kalkulyatorda istalgan IP manzil va prefiksni kiriting — tarmoq manzili, broadcast, hostlar diapazoni va ikkilik maska darhol hisoblanadi.</p>
      <p>Mashq: <code>172.16.45.200/20</code> uchun tarmoq manzilini toping va tekshiring.</p>`,
      async run(ctx) {
        const el = ctx.note('calc', 'Subnet kalkulyatori', `
          <div class="form">
            <label>IP manzil<input id="sc-ip" value="172.16.45.200"></label>
            <label>Prefiks (/0–32)<input id="sc-p" type="number" min="0" max="32" value="20"></label>
          </div><div id="sc-out" style="margin-top:10px"></div>`, '🧮');
        const out = el.querySelector('#sc-out');
        const upd = () => {
          const ip = el.querySelector('#sc-ip').value.trim();
          const p = Math.max(0, Math.min(32, +el.querySelector('#sc-p').value || 0));
          if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip) || ip.split('.').some((o) => +o > 255)) { out.innerHTML = '<p style="color:#ff5d5d">Noto‘g‘ri IP manzil</p>'; return; }
          const r = calc(ip, p);
          out.innerHTML = `<div class="kv"><span>Tarmoq</span><span>${n2ip(r.net)}/${p}</span><span>Maska</span><span>${n2ip(r.m)}</span><span>Birinchi host</span><span>${n2ip(r.first)}</span><span>Oxirgi host</span><span>${n2ip(r.last)}</span><span>Broadcast</span><span>${n2ip(r.bc)}</span><span>Hostlar soni</span><span>${r.hosts.toLocaleString()}</span></div>
            <p style="margin:8px 0 4px">IP (ikkilik):</p>${bitsHtml(ip2n(ip), p)}<p style="margin:8px 0 4px">Maska:</p>${bitsHtml(r.m, p)}`;
        };
        el.querySelectorAll('input').forEach((i) => i.addEventListener('input', upd));
        upd();
        ctx.caption('Kalkulyatorga qiymat kiriting →');
        await ctx.wait(0.5);
      },
    },
    {
      title: 'IPv6 haqida qisqacha',
      simple: 'Eski manzillar (IPv4) butun dunyoga yetmay qoldi — xuddi shaharda telefon raqamlari tugab qolgandek. Yangi IPv6 manzillar juda uzun, shuning uchun ular yer yuzidagi har bir qurilmaga yetadi.',
      text: `<p>IPv4 da atigi ~4,3 mlrd manzil bor — ular tugadi. <b>IPv6</b> — <b>128 bit</b>, 8 ta 16-lik guruh (hex): <code>2001:0db8:0000:0000:0000:0000:0000:0001</code> → qisqartirilgan: <code>2001:db8::1</code>.</p>
      <p>Odatda <b>/64</b> prefiks: birinchi 64 bit — tarmoq, qolgani — interfeys ID. Broadcast yo‘q (multicast), NAT kerak emas.</p>`,
      async run(ctx) {
        PCS.forEach((n, i) => { ctx.d[n].set({ ipv6: `2001:db8:${i}::${(i + 1) * 10}/64` }); });
        ctx.table('v46', 'IPv4 va IPv6', ['', 'IPv4', 'IPv6']).rows([
          ['Uzunlik', '32 bit', '128 bit'], ['Yozuv', 'o‘nlik, nuqta', '16-lik, ikki nuqta'], ['Manzillar', '4,3·10⁹', '3,4·10³⁸'], ['Broadcast', 'bor', 'yo‘q (multicast)'], ['Sozlash', 'DHCP / statik', 'SLAAC / DHCPv6'],
        ]);
        await ctx.view([0, 9.5, 16], [0, 0.8, 0.5]);
        await ctx.route(['PC2', 'Core', 'PC4'], { color: 0xc38bff, label: 'IPv6', sub: '2001:db8:1::20 → 2001:db8:3::40' });
        ctx.caption('IPv6 haqida batafsil — 14-ma’ruzada', 'ok');
      },
    },
  ],
};
