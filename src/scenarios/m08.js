// 8-ma'ruza: Marshrutlash — statik va dinamik (RIP, OSPF, BGP), marshrutlash jadvali
const C = { data: 0x4aa3ff, rip: 0xffb547, hello: 0x5fd0ff, lsa: 0xc38bff, bgp: 0xff6bd5, ok: 0x35e0a1, bad: 0xff5d5d };
const ROUTERS = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'];
const EDGES = [['R1', 'R2', 64], ['R1', 'R3', 1], ['R2', 'R6', 64], ['R2', 'R4', 1], ['R3', 'R4', 1], ['R4', 'R5', 1], ['R5', 'R6', 1]];
const COLS = ['Kod', 'Tarmoq', '[AD/metrika]', 'Keyingi hop', 'Interfeys'];
const CONNECTED = [
  ['C', '192.168.1.0/24', '—', 'bevosita', 'G0/0'],
  ['C', '10.0.12.0/30', '—', 'bevosita', 'S0/0/0'],
  ['C', '10.0.13.0/30', '—', 'bevosita', 'G0/1'],
];

function dijkstra(src, edges) {
  const dist = {}, prev = {}, done = new Set(), order = [];
  ROUTERS.forEach((r) => (dist[r] = Infinity));
  dist[src] = 0;
  while (done.size < ROUTERS.length) {
    let u = null;
    for (const r of ROUTERS) if (!done.has(r) && (u === null || dist[r] < dist[u])) u = r;
    if (dist[u] === Infinity) break;
    done.add(u);
    order.push(u);
    for (const [a, b, w] of edges) {
      const v = a === u ? b : b === u ? a : null;
      if (v && !done.has(v) && dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
  }
  return { dist, prev, order };
}

function hl(link, color) {
  const m = link.mesh.material;
  if (!color) { m.color.copy(link.color); m.emissive?.set(0x000000); return; }
  m.color.set(color);
  m.emissive?.set(color);
  m.emissiveIntensity = 0.7;
}

function clearMarks(ctx) {
  for (const l of ctx.links) if (l.status !== 'down') hl(l, null);
  for (const r of ROUTERS) { ctx.d[r].ring(null); ctx.d[r].clearBadges(); }
}

function pathOf(prev, dst) {
  const p = [dst];
  while (prev[p[0]]) p.unshift(prev[p[0]]);
  return p;
}

async function spf(ctx, edges, tableId) {
  const { dist, prev, order } = dijkstra('R1', edges);
  const t = ctx.table(tableId, 'R1 — SPF (Dijkstra) hisobi', ['№', 'Tugun', 'Masofa', 'Oldingi'], '⛬');
  t.clear();
  clearMarks(ctx);
  let i = 0;
  for (const u of order) {
    ctx.d[u].ring(C.ok);
    ctx.d[u].badge(`d = ${dist[u]}`, '#35e0a1');
    if (prev[u]) { const l = ctx.linkOf(prev[u], u); hl(l, C.ok); l.flash(C.ok); }
    t.add([++i, u, dist[u], prev[u] ?? '—']);
    ctx.caption(`Eng yaqin tugun: <b>${u}</b> (masofa ${dist[u]}) — daraxtga qo‘shildi`);
    await ctx.wait(0.9);
  }
  return { dist, prev };
}

export default {
  kind: 'lecture',
  num: 8,
  title: 'Marshrutlash: statik va dinamik usullar',
  subtitle: 'Marshrutlash jadvali, statik marshrut, RIP (masofa-vektor), OSPF (kanal holati, Dijkstra), BGP',
  tags: ['Statik', 'RIP', 'OSPF', 'Dijkstra', 'BGP', 'show ip route'],
  intro: {
    goal: 'Paket uzoqdagi tarmoqqa borishi uchun routerlar yo‘lni qanday tanlashini ko‘ramiz: yo‘lni qo‘lda yozish (statik) va routerlarning o‘zi yo‘l topishi (RIP, OSPF, BGP).',
    analogy: 'Routerlar — chorrahalardagi yo‘l ko‘rsatkichlari. Statik marshrut — qog‘oz xarita: yo‘l yopilsa, o‘zi yangilanmaydi. Dinamik marshrutlash — navigator (Yandex Navigator kabi): tirbandlik yoki yo‘l yopilsa, o‘zi aylanib o‘tish yo‘lini topadi.',
    learn: ['Marshrutlash jadvali nima va router unga qanday qaraydi', 'Statik marshrut qachon qulay, qachon xavfli', 'RIP va OSPF yo‘lni qanday hisoblaydi va farqi nimada', 'Kabel uzilganda tarmoq yangi yo‘lni qanday topadi'],
  },

  setup(ctx) {
    ctx.dev('pc', 'PC-A', [-16, 3], { ip: '192.168.1.10', prefix: 24, gw: '192.168.1.1' });
    ctx.dev('router', 'R1', [-10, 0], { ip: '192.168.1.1' });
    ctx.dev('router', 'R2', [0, -6]);
    ctx.dev('router', 'R3', [-5, 5.5]);
    ctx.dev('router', 'R4', [0, 7]);
    ctx.dev('router', 'R5', [5, 5.5]);
    ctx.dev('router', 'R6', [10, 0], { ip: '192.168.6.1' });
    ctx.dev('server', 'Server', [16, 3], { ip: '192.168.6.10', role: 'Web' });
    ctx.dev('cloud', 'ISP', [17, -8], { role: 'AS 65002' });
    ctx.link('PC-A', 'R1');
    ctx.link('R1', 'R2', { type: 'serial', label: 'cost 64 · 1.5M' });
    ctx.link('R1', 'R3', { label: 'cost 1' });
    ctx.link('R2', 'R6', { type: 'serial', label: 'cost 64 · 1.5M' });
    ctx.link('R2', 'R4', { label: 'cost 1' });
    ctx.link('R3', 'R4', { label: 'cost 1' });
    ctx.link('R4', 'R5', { label: 'cost 1' });
    ctx.link('R5', 'R6', { label: 'cost 1' });
    ctx.link('R6', 'Server');
    ctx.link('R6', 'ISP', { type: 'serial', label: 'eBGP' });
    // AS chegarasi
    const { THREE } = ctx;
    const bm = new THREE.MeshBasicMaterial({ color: 0x3f8fe0, transparent: true, opacity: 0.55, depthWrite: false });
    for (const [x, z, w, d] of [[-3, -10, 32, 0.07], [-3, 10, 32, 0.07], [-19, 0, 0.07, 20], [13, 0, 0.07, 20]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), bm.clone());
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.04, z);
      ctx.add(m);
    }
    ctx.label('AS 65001 · OSPF hududi', [-15.5, 0.3, -9.2], 'lbl plain');
    ctx.view([-1, 17, 21], [-1, 0.5, 0.5]);
    ctx.legend([
      { color: '#4aa3ff', text: 'Ma’lumot paketi' }, { color: '#ffb547', text: 'RIP yangilanish' }, { color: '#5fd0ff', text: 'OSPF Hello' },
      { color: '#c38bff', text: 'OSPF LSA' }, { color: '#ff6bd5', text: 'BGP' }, { color: '#35e0a1', text: 'Eng qisqa yo‘l', line: true },
    ]);
  },

  steps: [
    {
      title: 'Marshrutlash va marshrutlash jadvali',
      simple: 'Router — chorrahadagi yo‘l ko‘rsatkichi. Uning “jadvali”da “bu manzilga — o‘ngga, unisiga — chapga” deb yozilgan. Ekranda R1 jadvalida kerakli manzil yo‘qligini ko‘ryapsiz — shuning uchun paket qaytarib yuboriladi: “Bunday manzilga yo‘l bilmayman”.',
      text: `<p><b>Marshrutlash</b> — paketni manba tarmoqdan manzil tarmoqqa olib boruvchi eng yaxshi yo‘lni tanlash. Har bir router <b>marshrutlash jadvaliga</b> qaraydi: manzil tarmoq → keyingi hop (next hop) → chiquvchi interfeys.</p>
      <p>Boshida R1 faqat o‘ziga <b>bevosita ulangan (C)</b> tarmoqlarni biladi. PC-A dan 192.168.6.10 ga paket yuborilsa, R1 uni qayerga jo‘natishni bilmaydi.</p>`,
      async run(ctx) {
        ctx.table('rt', 'R1# show ip route', COLS, '⇶').rows(CONNECTED);
        await ctx.view([-1, 17, 21], [-1, 0.5, 0.5], 1.2);
        ctx.caption('PC-A → 192.168.6.10: R1 jadvalida mos yozuv yo‘q');
        await ctx.route(['PC-A', 'R1'], { color: C.data, label: '→ 192.168.6.10', keep: false, drop: true });
        ctx.caption('❌ “Destination host unreachable” — marshrut yo‘q', 'bad');
        await ctx.wait(1);
      },
    },
    {
      title: 'Statik marshrutlash',
      simple: 'Administrator har bir routerga yo‘lni qo‘lda yozib chiqadi — xuddi qog‘oz xaritaga chizgandek. Paket yetib boradi. Lekin ekranda bitta kabel uzilganda nima bo‘lganini ko‘ring: xarita o‘zgarmagani uchun paket yo‘qoladi — odam kelib tuzatmaguncha.',
      text: `<p>Administrator marshrutni <b>qo‘lda</b> yozadi: <code>ip route &lt;tarmoq&gt; &lt;maska&gt; &lt;next-hop&gt;</code>. Afzalligi — oddiy, xavfsiz, protsessor yuklamasi yo‘q (AD = 1). Kamchiligi — tarmoq o‘zgarsa <b>avtomatik moslashmaydi</b>.</p>
      <p>Masalan, R4–R5 kanali uzilsa, paketlar yo‘qoladi — administrator qo‘lda tuzatmaguncha.</p>`,
      async run(ctx) {
        const t = ctx.table('rt', 'R1# show ip route', COLS, '⇶');
        t.rows(CONNECTED);
        const term = ctx.term('cli', 'R1 — CLI');
        await ctx.view([-4, 13, 17], [-4, 0.5, 1]);
        await term.cmd('R1(config)#', 'ip route 192.168.6.0 255.255.255.0 10.0.13.2', '', 'R3 orqali');
        t.add(['S', '192.168.6.0/24', '[1/0]', '10.0.13.2', 'G0/1']);
        ctx.caption('R3, R4, R5 da ham shunday statik marshrutlar yozildi');
        await ctx.route(['PC-A', 'R1', 'R3', 'R4', 'R5', 'R6', 'Server'], { color: C.data, label: 'ICMP', sub: '→ 192.168.6.10', hopDelay: 0.05 });
        ctx.caption('Paket yetib bordi ✓', 'ok');
        await ctx.wait(0.6);
        ctx.linkOf('R4', 'R5').state('down');
        ctx.caption('⚠ R4–R5 kanali uzildi!', 'bad');
        await ctx.route(['PC-A', 'R1', 'R3', 'R4', 'R5'], { color: C.data, label: 'ICMP', stopAt: 0.45, drop: true, hopDelay: 0.05 });
        ctx.caption('Statik marshrut o‘zgarmadi — paket yo‘qoldi. Qo‘lda tuzatish kerak', 'bad');
        await ctx.wait(1.2);
        ctx.linkOf('R4', 'R5').state('up');
      },
    },
    {
      title: 'RIP — masofa-vektor protokoli',
      simple: 'Har bir router qo‘shnisiga “Men falon tarmoqqa 2 qadamda yetaman” deb aytadi, qo‘shnisi esa bunga 1 qo‘shib, o‘z qo‘shnisiga uzatadi — mish-mish tarqalgandek. RIP faqat qadamlar sonini sanaydi, yo‘l tezligini emas — shuning uchun ba’zan sekin yo‘lni tanlaydi.',
      text: `<p><b>RIP</b> har 30 soniyada <b>butun jadvalini</b> qo‘shnilarga yuboradi (“mish-mish orqali marshrutlash”). Metrika — <b>hop soni</b> (maks. 15). Har bir router qo‘shnidan olgan masofaga 1 qo‘shadi (Bellman–Ford).</p>
      <p>Statik marshrut o‘chirildi. R1 ga 192.168.6.0 ikki yo‘l bilan yetib keladi: R2 orqali <b>2 hop</b>, R3 orqali 4 hop. RIP R2 ni tanlaydi.</p>`,
      async run(ctx) {
        const t = ctx.table('rt', 'R1# show ip route', COLS, '⇶');
        t.rows(CONNECTED);
        await ctx.view([-1, 17, 21], [-1, 0.5, 0.5]);
        const round = () => Promise.all(ROUTERS.map((r) => ctx.flood(r, { color: C.rip, label: 'RIPv2', shape: 'frame', pulse: false }, ['PC-A', 'Server', 'ISP'])));
        ctx.caption('1-davra: har bir router o‘zi biladigan yo‘llar ro‘yxatini qo‘shnilariga aytadi');
        await round();
        t.add(['R', '10.0.24.0/30', '[120/1]', '10.0.12.2', 'S0/0/0']);
        t.add(['R', '10.0.26.0/30', '[120/1]', '10.0.12.2', 'S0/0/0']);
        t.add(['R', '10.0.34.0/30', '[120/1]', '10.0.13.2', 'G0/1']);
        ctx.caption('2-davra: qo‘shnining qo‘shnilari haqidagi ma’lumot ham keladi');
        await round();
        t.add(['R', '10.0.45.0/30', '[120/2]', '10.0.13.2', 'G0/1']);
        t.add(['R', '10.0.56.0/30', '[120/2]', '10.0.12.2', 'S0/0/0']);
        t.add(['R', '192.168.6.0/24', '[120/2]', '10.0.12.2', 'S0/0/0'], true, 'sel');
        ctx.caption('Jadval yaqinlashdi (konvergensiya). 192.168.6.0 → R2 orqali, 2 hop');
        ctx.d['R1'].badge('RIP: 2 hop', '#ffb547');
        await ctx.route(['PC-A', 'R1', 'R2', 'R6', 'Server'], { color: C.data, label: 'ICMP', sub: 'R2 orqali', hopDelay: 0.05 });
        ctx.caption('⚠ RIP sekin <b>1.5 Mbit/s</b> serial kanalni tanladi — u tezlikni hisobga olmaydi', 'warn');
        await ctx.wait(1);
      },
    },
    {
      title: 'RIP kamchiliklari: cheksizlikka sanash',
      simple: 'Bir tarmoq yo‘qoldi, lekin ikki router bir-biriga “Men u yerga yo‘l bilaman” deb eski ma’lumotni qaytarib turaveradi — ikki odam bir-biriga “Sen bilasan” deb yo‘l so‘ragandek. Son 16 ga yetgandagina “yo‘l yo‘q” deb tushunishadi.',
      text: `<p>Masofa-vektor protokollari sekin yaqinlashadi. Agar tarmoq yo‘qolsa, ikki router bir-biriga eski ma’lumotni qaytarib, metrikani 1, 2, 3 … deb oshirib boradi — <b>count to infinity</b>. RIP da 16 = “erishib bo‘lmaydi”.</p>
      <p>Himoya usullari: <b>split horizon</b>, <b>route poisoning</b>, <b>hold-down</b> taymerlari.</p>`,
      async run(ctx) {
        await ctx.view([-4, 12, 14], [-5, 0.5, -2.5]);
        ctx.linkOf('R2', 'R6').state('down');
        ctx.caption('R2–R6 uzildi. R1 va R2 192.168.6.0 haqida bir-birini “aldaydi”', 'warn');
        const a = ctx.label('R1: 2', [-10, 3.2, 0], 'lbl big');
        const b = ctx.label('R2: 1', [0, 3.2, -6], 'lbl big');
        for (let m = 2; m <= 16; m += 2) {
          await ctx.send('R1', 'R2', { color: C.rip, label: `metrika ${m}`, dur: 0.45, pulse: false });
          b.set(`R2: ${m + 1 >= 16 ? '16 = ∞' : m + 1}`);
          await ctx.send('R2', 'R1', { color: C.rip, label: `metrika ${m + 1}`, dur: 0.45, pulse: false });
          a.set(`R1: ${m + 2 >= 16 ? '16 = ∞' : m + 2}`);
        }
        ctx.caption('16 hop = cheksiz → marshrut o‘chiriladi. Bu bir necha daqiqa davom etishi mumkin!', 'bad');
        await ctx.wait(1.2);
        a.remove(); b.remove();
        ctx.linkOf('R2', 'R6').state('up');
        ctx.d['R1'].clearBadges();
      },
    },
    {
      title: 'OSPF: Hello va LSA tarqatish',
      simple: 'Avval routerlar qo‘shnilari bilan “salomlashadi” (Hello). Keyin har biri o‘z yo‘llari haqidagi ma’lumotni hammaga tarqatadi (LSA). Ekranda bu xabarlar to‘lqin kabi tarqalayotganini ko‘ryapsiz. Natijada har bir routerda butun shaharning bir xil xaritasi bo‘ladi.',
      text: `<p><b>OSPF</b> — kanal holati (link-state) protokoli. Routerlar <b>Hello</b> paketlari orqali qo‘shnilarni topadi, so‘ng har biri o‘z kanallari haqida <b>LSA</b> tarqatadi. Natijada <b>barcha routerlarda bir xil xarita (LSDB)</b> bo‘ladi.</p>
      <p>Metrika — <b>cost = 10⁸ / tezlik</b>: 1.5 Mbit/s serial → 64, Gigabit → 1.</p>`,
      async run(ctx) {
        const t = ctx.table('rt', 'R1# show ip route', COLS, '⇶');
        t.rows(CONNECTED);
        await ctx.view([-1, 17, 21], [-1, 0.5, 0.5]);
        ctx.caption('<b>Hello</b> — routerlar qo‘shnilari bilan “salomlashib” tanishadi');
        await Promise.all(EDGES.flatMap(([a, b]) => [ctx.send(a, b, { color: C.hello, label: 'Hello', dur: 0.8, pulse: false }), ctx.send(b, a, { color: C.hello, dur: 0.8, pulse: false })]));
        ctx.table('nb', 'R1# show ip ospf neighbor', ['Neighbor ID', 'Holat', 'Interfeys'], '⇄').rows([
          ['2.2.2.2 (R2)', 'FULL', 'S0/0/0'], ['3.3.3.3 (R3)', 'FULL', 'G0/1'],
        ]);
        ctx.caption('<b>LSA</b> — R1 o‘z yo‘llari haqidagi ma’lumotni hammaga tarqatadi');
        const seen = new Set(['R1']);
        let frontier = ['R1'];
        while (frontier.length) {
          const next = [];
          await Promise.all(frontier.flatMap((u) => EDGES.filter(([a, b]) => a === u || b === u).map(([a, b]) => {
            const v = a === u ? b : a;
            if (seen.has(v)) return null;
            seen.add(v);
            next.push(v);
            return ctx.send(u, v, { color: C.lsa, label: 'LSA R1', shape: 'frame', dur: 1 });
          }).filter(Boolean)));
          frontier = next;
        }
        ctx.note('lsdb', 'LSDB — kanal holati bazasi', `<p>Har bir router barcha kanallarni biladi:</p><div class="kv">${EDGES.map(([a, b, w]) => `<span>${a} ↔ ${b}</span><span>cost ${w}</span>`).join('')}</div>`, '🗺');
        ROUTERS.forEach((r) => ctx.d[r].badge('LSDB ✓', '#c38bff'));
        ctx.caption('Barcha routerlarda bir xil topologiya xaritasi', 'ok');
      },
    },
    {
      title: 'SPF: Dijkstra algoritmi',
      simple: 'Xarita qo‘lda bo‘lgach, router navigator kabi eng qisqa yo‘lni hisoblaydi: eng yaqin chorrahadan boshlab, bosqichma-bosqich uzoqroqlarga yo‘l topadi. Ekranda yo‘llar birin-ketin daraxt bo‘lib yonib borishini kuzating.',
      text: `<p>Har bir router LSDB asosida <b>Dijkstra</b> (SPF) algoritmini ishga tushiradi: eng kichik masofali tugunni tanlaydi, uning qo‘shnilari masofasini yangilaydi va takrorlaydi. Natija — <b>eng qisqa yo‘llar daraxti</b>.</p>
      <p>R1 uchun 192.168.6.0 ga yo‘l: R1→R3→R4→R5→R6, umumiy cost = <b>4</b> (R2 orqali esa 128).</p>`,
      async run(ctx) {
        await ctx.view([-1, 17, 21], [-1, 0.5, 0.5]);
        await spf(ctx, EDGES, 'spf');
        const t = ctx.table('rt', 'R1# show ip route', COLS, '⇶');
        t.rows(CONNECTED);
        t.add(['O', '10.0.34.0/30', '[110/2]', '10.0.13.2', 'G0/1']);
        t.add(['O', '10.0.24.0/30', '[110/3]', '10.0.13.2', 'G0/1']);
        t.add(['O', '192.168.6.0/24', '[110/5]', '10.0.13.2', 'G0/1'], true, 'sel');
        ctx.caption('Eng qisqa yo‘l: R1 → R3 → R4 → R5 → R6 (cost 4)', 'ok');
        await ctx.route(['PC-A', 'R1', 'R3', 'R4', 'R5', 'R6', 'Server'], { color: C.data, label: 'ICMP', sub: 'OSPF yo‘li', hopDelay: 0.04 });
      },
    },
    {
      title: 'Kanal uzilishi va qayta yaqinlashish',
      simple: 'Ko‘prik yopildi (R4–R5 kabeli uzildi). Routerlar bir-biriga darhol xabar beradi va har biri xaritani qayta hisoblaydi — navigator “aylanib o‘tish yo‘li topildi” deganidek. Bu soniyalar ichida bo‘ladi, RIP dagi kabi daqiqalab emas.',
      text: `<p>R4–R5 kanali uzildi. R4 va R5 darhol yangi <b>LSA</b> tarqatadi, barcha routerlar SPF ni qayta hisoblaydi — <b>soniyalar ichida</b> yangi yo‘l topiladi.</p>
      <p>Yangi yo‘l: R1→R3→R4→R2→R6, cost = 1+1+1+64 = <b>67</b>. Statik marshrutdan farqli ravishda administrator aralashuvi kerak emas.</p>`,
      async run(ctx) {
        await ctx.view([-1, 17, 21], [-1, 0.5, 0.5]);
        hl(ctx.linkOf('R4', 'R5'), null);
        ctx.linkOf('R4', 'R5').state('down');
        ctx.caption('⚠ R4–R5 kabeli uzildi → routerlar bir-biriga darhol xabar beradi (LSA)', 'bad');
        await Promise.all([
          ctx.flood('R4', { color: C.lsa, label: 'LSA', shape: 'frame' }, ['R5']),
          ctx.flood('R5', { color: C.lsa, label: 'LSA', shape: 'frame' }, ['R4', 'Server']),
        ]);
        await Promise.all([ctx.send('R3', 'R1', { color: C.lsa, label: 'LSA' }), ctx.send('R2', 'R1', { color: C.lsa, label: 'LSA' })]);
        await spf(ctx, EDGES.filter(([a, b]) => !(a === 'R4' && b === 'R5')), 'spf');
        const t = ctx.table('rt', 'R1# show ip route', COLS, '⇶');
        t.rows(CONNECTED);
        t.add(['O', '192.168.6.0/24', '[110/68]', '10.0.13.2', 'G0/1'], true, 'sel');
        ctx.caption('Yangi yo‘l topildi: cost 67 — R2 orqali serial kanal', 'ok');
        await ctx.route(['PC-A', 'R1', 'R3', 'R4', 'R2', 'R6', 'Server'], { color: C.data, label: 'ICMP', sub: 'yangi yo‘l', hopDelay: 0.04 });
      },
    },
    {
      title: 'BGP: avtonom tizimlar orasida marshrutlash',
      simple: 'Internet — minglab provayderlar tarmog‘i. Ular orasida BGP ishlaydi: provayderlar bir-biriga “Mana bu tarmoqlarga men orqali borish mumkin” deb e’lon qiladi — davlatlar chegaradagi yo‘llar haqida kelishgandek. Ekranda tashqi provayder bizning routerga shunday xabar yuborayotganini ko‘ryapsiz.',
      text: `<p>Internet — minglab <b>avtonom tizimlar (AS)</b>. Ichida IGP (OSPF, RIP), ular orasida esa <b>BGP</b> (TCP 179) ishlaydi. BGP — <b>yo‘l-vektor</b> protokoli: har bir marshrut <b>AS_PATH</b> atributi bilan e’lon qilinadi va siyosat (policy) asosida tanlanadi.</p>
      <p>R6 provayder (AS 65002) bilan eBGP seansi o‘rnatadi va tashqi tarmoqlarni ichkariga tarqatadi.</p>`,
      async run(ctx) {
        await ctx.view([8, 13, 14], [10, 0.5, -3]);
        ctx.caption('Ikki provayder routeri BGP aloqasini o‘rnatadi (OPEN → KEEPALIVE)');
        await ctx.send('R6', 'ISP', { color: C.bgp, label: 'OPEN', sub: 'AS 65001' });
        await ctx.send('ISP', 'R6', { color: C.bgp, label: 'OPEN', sub: 'AS 65002' });
        await ctx.send('R6', 'ISP', { color: C.bgp, label: 'KEEPALIVE' });
        ctx.d['R6'].badge('BGP Established', '#ff6bd5');
        ctx.caption('Provayder: “8.8.8.0/24 tarmog‘iga men orqali borish mumkin” (UPDATE)');
        await ctx.send('ISP', 'R6', { color: C.bgp, label: 'UPDATE', sub: '8.8.8.0/24 · 65002 15169' });
        await ctx.send('R6', 'ISP', { color: C.bgp, label: 'UPDATE', sub: '192.168.0.0/16 · 65001' });
        ctx.caption('R6 tashqi marshrutni OSPF ga e’lon qiladi');
        await ctx.view([-1, 17, 21], [-1, 0.5, 0.5]);
        await ctx.route(['R6', 'R2', 'R4', 'R3', 'R1'], { color: C.lsa, label: 'LSA Type 5', hopDelay: 0.04 });
        ctx.table('rt', 'R1# show ip route', COLS, '⇶').add(['O E2', '8.8.8.0/24', '[110/20]', '10.0.13.2', 'G0/1'], true, 'sel');
        ctx.caption('Endi R1 Internetdagi 8.8.8.0/24 tarmog‘iga yo‘lni biladi', 'ok');
      },
    },
    {
      title: 'Xulosa: protokollarni taqqoslash',
      simple: 'Kichik tarmoqda yo‘lni qo‘lda yozish (statik) yetarli. Katta tarmoqda routerlarning o‘zi yo‘l topishi kerak: RIP — oddiy, lekin sekin; OSPF — tez va aqlli; BGP — butun Internet bo‘ylab provayderlar orasida.',
      text: `<ul><li><b>Statik</b> — qo‘lda, kichik tarmoqlar va standart marshrut (0.0.0.0/0) uchun.</li><li><b>RIP</b> — masofa-vektor, hop soni, sekin yaqinlashish.</li><li><b>OSPF</b> — kanal holati, Dijkstra, cost metrikasi, tez yaqinlashish.</li><li><b>BGP</b> — AS lar orasida, yo‘l-vektor, siyosatga asoslangan.</li></ul>
      <p>Yo‘l tanlangach, keyingi hopning MAC manzili <b>ARP</b> orqali aniqlanadi. <b>RARP</b> (MAC → IP) eskirgan — uning o‘rniga BOOTP/DHCP ishlatiladi.</p>`,
      async run(ctx) {
        ctx.table('cmp', 'Marshrutlash protokollari', ['Protokol', 'Turi', 'Metrika', 'AD'], '⚖').rows([
          ['Statik', 'qo‘lda', '—', '1'], ['RIPv2', 'masofa-vektor', 'hop (≤15)', '120'], ['EIGRP', 'gibrid', 'kenglik+kechikish', '90'],
          ['OSPF', 'kanal holati', 'cost', '110'], ['BGP', 'yo‘l-vektor', 'atributlar', '20 / 200'],
        ]);
        await ctx.view([-1, 18, 23], [-1, 0.5, 0.5], 1.5);
        await ctx.route(['PC-A', 'R1', 'R3', 'R4', 'R2', 'R6', 'ISP'], { color: C.data, label: '→ 8.8.8.8', hopDelay: 0.04 });
      },
    },
  ],
};
