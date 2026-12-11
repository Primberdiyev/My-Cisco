// 13-amaliy: DHCP serverini o'rnatish (server, IOS pul, relay, ijarani yangilash)
const C = { dhcp: 0xc38bff, ack: 0x35e0a1, relay: 0xff6bd5, uni: 0x4aa3ff };
const MAC = { PC1: '0001.4A1B.0C01', PC2: '0001.4A1B.0C02', PC3: '0001.4A1B.0C03', PC4: '0060.70A2.1B04', PC5: '0060.70A2.1B05' };

async function dora(ctx, pc, sw, opts) {
  const { ip, server = 'DHCP-Server', fast = false } = opts;
  const dur = fast ? 0.6 : undefined;
  ctx.caption(`${pc}: <b>DISCOVER</b> (broadcast)`);
  await ctx.send(pc, sw, { color: C.dhcp, label: 'DISCOVER', sub: fast ? '' : '0.0.0.0 → 255.255.255.255', dur });
  await ctx.flood(sw, { color: C.dhcp, label: 'DISCOVER', dur }, [pc]);
  ctx.caption(`${server}: <b>OFFER</b> ${ip}`);
  await ctx.route([server, sw, pc], { color: C.dhcp, label: 'OFFER', sub: ip, dur, hopDelay: 0.03 });
  ctx.caption(`${pc}: <b>REQUEST</b> ${ip} (broadcast)`);
  await ctx.send(pc, sw, { color: C.dhcp, label: 'REQUEST', dur });
  await ctx.flood(sw, { color: C.dhcp, label: 'REQUEST', dur }, [pc]);
  ctx.caption(`${server}: <b>ACK</b>`);
  await ctx.route([server, sw, pc], { color: C.ack, label: 'ACK', sub: ip, dur, hopDelay: 0.03 });
}

export default {
  kind: 'lab',
  num: 13,
  title: 'DHCP serverini o‘rnatish',
  subtitle: 'Server va marshrutizatorda DHCP puli, DORA jarayoni, ipconfig /renew, DHCP relay va ijarani yangilash',
  tags: ['DHCP', 'DORA', 'ip dhcp pool', 'ip helper-address', 'Lease'],
  intro: {
    goal: 'Kompyuterlar tarmoqqa ulanganda IP manzilni qo‘lda yozmasdan, avtomatik olishini ta’minlaydigan DHCP serverni sozlaymiz.',
    analogy: 'DHCP — mehmonxona resepshni. Mehmon kelib “xona bormi?” deydi, resepshn bo‘sh xonani beradi va daftarga yozib qo‘yadi. Muddat tugasa, xonani uzaytirish yoki bo‘shatish mumkin.',
    learn: ['Serverda va routerda DHCP “manzillar ombori”ni (pool) sozlash', 'Kompyuter manzilni qanday 4 qadamda olishini tushuntirish (DORA)', 'ipconfig /release va /renew bilan tekshirish', 'Bitta DHCP serverni boshqa tarmoqqa ham xizmat qildirish (relay)'],
  },

  setup(ctx) {
    ctx.dev('router', 'R1', [0, -2.5], { ip: '192.168.10.1', info: { 'G0/1': '192.168.20.1' } });
    ctx.dev('switch', 'SW1', [-6, 1.5]);
    ctx.dev('switch', 'SW2', [7, 1.5]);
    ctx.dev('server', 'DHCP-Server', [-11.5, -2.5], { ip: '192.168.10.2', prefix: 24, role: 'DHCP' });
    ctx.dev('pc', 'PC1', [-12, 6], { mac: MAC.PC1 });
    ctx.dev('pc', 'PC2', [-7, 7.5], { mac: MAC.PC2 });
    ctx.dev('pc', 'PC3', [-2, 7], { mac: MAC.PC3 });
    ctx.dev('pc', 'PC4', [5, 7.5], { mac: MAC.PC4 });
    ctx.dev('pc', 'PC5', [10.5, 6.5], { mac: MAC.PC5 });
    ctx.link('DHCP-Server', 'SW1');
    ctx.link('PC1', 'SW1');
    ctx.link('PC2', 'SW1');
    ctx.link('PC3', 'SW1');
    ctx.link('SW1', 'R1', { label: '192.168.10.0/24' });
    ctx.link('R1', 'SW2', { label: '192.168.20.0/24' });
    ctx.link('PC4', 'SW2');
    ctx.link('PC5', 'SW2');
    ctx.view([-1, 14, 18], [-1, 0.5, 1.5]);
    ctx.legend([
      { color: '#c38bff', text: 'DHCP broadcast' }, { color: '#35e0a1', text: 'ACK' },
      { color: '#ff6bd5', text: 'Relay (unicast)' }, { color: '#4aa3ff', text: 'Yangilash' },
    ]);
  },

  steps: [
    {
      title: 'Tarmoqni rejalashtirish',
      simple: 'Avval reja tuzamiz: qaysi qurilmaga doimiy (qo‘lda) manzil, qaysilariga avtomatik manzil beriladi — o‘ngdagi jadvalda. Router va server doimiy manzilga ega bo‘lishi kerak, xuddi resepshnning joyi doim bir joyda bo‘lgani kabi.',
      text: `<p>DHCP (Dynamic Host Configuration Protocol, UDP <b>67</b> server / <b>68</b> mijoz) qurilmalarga avtomatik ravishda <b>IP, maska, shlyuz va DNS</b> beradi.</p>
      <p>Sxema: Router ↔ Switch ↔ [PC1, PC2, PC3, DHCP server]. Ikkinchi tarmoq 192.168.20.0/24 — keyinroq relay orqali xizmat ko‘rsatiladi.</p>`,
      async run(ctx) {
        ctx.table('plan', 'IP manzillar rejasi', ['Qurilma', 'IP manzil', 'Usul'], '☰').rows([
          ['R1 G0/0', '192.168.10.1', 'statik'], ['R1 G0/1', '192.168.20.1', 'statik'],
          ['DHCP Server', '192.168.10.2', 'statik'], ['PC1–PC3', '192.168.10.10–100', 'DHCP orqali'], ['PC4–PC5', '192.168.20.0/24', 'DHCP orqali'],
        ]);
        const t = ctx.term('r1', 'R1 — CLI');
        await ctx.focus('R1', 9, 5);
        await t.cmd('R1(config)#', 'interface gigabitEthernet0/0');
        await t.cmd('R1(config-if)#', 'ip address 192.168.10.1 255.255.255.0');
        await t.cmd('R1(config-if)#', 'no shutdown');
        await t.cmd('R1(config-if)#', 'interface gigabitEthernet0/1');
        await t.cmd('R1(config-if)#', 'ip address 192.168.20.1 255.255.255.0');
        await t.cmd('R1(config-if)#', 'no shutdown', '%LINK-5-CHANGED: Interface GigabitEthernet0/1, changed state to up');
        await ctx.view([-1, 14, 18], [-1, 0.5, 1.5]);
      },
    },
    {
      title: 'Serverda DHCP xizmati (Services → DHCP)',
      simple: 'Serverda “manzillar ombori”ni ochamiz: 192.168.10.10 dan boshlab 91 ta manzil tarqatiladi, har biri bilan birga “chiqish eshigi” (shlyuz) va DNS manzili ham beriladi. O‘ngda Packet Tracer’dagi xuddi shu oyna ko‘rsatilgan.',
      text: `<p>Serverga statik IP (192.168.10.2) beramiz, so‘ng <b>Services → DHCP</b>: <b>Service: On</b>, pul nomi, <b>Default Gateway</b>, <b>DNS Server</b>, <b>Start IP Address</b>, maska va <b>Maximum Number of Users</b>. So‘ng <b>Save</b>.</p>`,
      async run(ctx) {
        await ctx.focus('DHCP-Server', 9, 5);
        ctx.note('dhcpform', 'DHCP-Server — Services → DHCP', `
          <div class="form">
            <label>Service<select><option>On</option></select></label>
            <label>Pool Name<input value="serverPool" readonly></label>
            <label>Default Gateway<input value="192.168.10.1" readonly></label>
            <label>DNS Server<input value="8.8.8.8" readonly></label>
            <label>Start IP Address<input value="192.168.10.10" readonly></label>
            <label>Subnet Mask<input value="255.255.255.0" readonly></label>
            <label>Maximum Number of Users<input value="91" readonly></label>
          </div>`, '⚙');
        ctx.d['DHCP-Server'].pulse(C.dhcp, 2);
        ctx.d['DHCP-Server'].badge('DHCP: On', '#c38bff');
        ctx.caption('Pul: 192.168.10.10 – 192.168.10.100 (91 ta manzil)', 'ok');
        await ctx.wait(1);
      },
    },
    {
      title: 'PC1: DORA jarayoni',
      simple: 'PC1 hali manzilsiz, shuning uchun hammaga baqiradi: “Manzil beradigan bormi?” (Discover). Server: “Mana, 192.168.10.10” (Offer). PC1: “Olaman” (Request). Server: “Tasdiqlayman” (Ack). Binafsha paketlarni kuzating — oxirida PC1 ustida manzili paydo bo‘ladi.',
      text: `<p>PC1 → <b>Desktop → IP Configuration → DHCP</b>. Mijoz hali IP ga ega emas, shuning uchun <b>broadcast</b> yuboradi:</p>
      <ul><li><b>Discover</b> — “DHCP server bormi?”</li><li><b>Offer</b> — server bo‘sh manzil taklif qiladi</li><li><b>Request</b> — mijoz taklifni so‘raydi</li><li><b>Ack</b> — server tasdiqlaydi va ijara (lease) boshlanadi</li></ul>`,
      async run(ctx) {
        const b = ctx.table('bind', 'DHCP bindings (show ip dhcp binding)', ['IP manzil', 'MAC', 'Server', 'Ijara'], '⇄');
        await ctx.focus('SW1', 12, 7);
        ctx.d.PC1.badge('DHCP…', '#c38bff');
        await dora(ctx, 'PC1', 'SW1', { ip: '192.168.10.10' });
        ctx.d.PC1.clearBadges();
        ctx.d.PC1.set({ ip: '192.168.10.10', prefix: 24, gw: '192.168.10.1', dns: '8.8.8.8' });
        b.add(['192.168.10.10', MAC.PC1, 'serverPool', '24 soat']);
        ctx.caption('PC1 → 192.168.10.10/24', 'ok');
      },
    },
    {
      title: 'PC2 va PC3 ketma-ket manzil oladi',
      simple: 'Har bir kompyuter xuddi shu 4 qadamni o‘zi bajaradi, server esa navbatdagi bo‘sh manzilni beradi va jadvalga “kimga qaysi manzil berilgan”ni yozib boradi.',
      text: `<p>Har bir yangi mijoz o‘z DORA jarayonini bajaradi. Server puldan navbatdagi <b>bo‘sh</b> manzilni beradi va uni MAC manzil bilan bog‘lab qo‘yadi.</p>`,
      async run(ctx) {
        const b = ctx.table('bind', 'DHCP bindings (show ip dhcp binding)', ['IP manzil', 'MAC', 'Server', 'Ijara'], '⇄');
        await ctx.focus('SW1', 12, 7);
        for (const [pc, ip] of [['PC2', '192.168.10.11'], ['PC3', '192.168.10.12']]) {
          await dora(ctx, pc, 'SW1', { ip, fast: true });
          ctx.d[pc].set({ ip, prefix: 24, gw: '192.168.10.1', dns: '8.8.8.8' });
          b.add([ip, MAC[pc], 'serverPool', '24 soat']);
        }
        ctx.caption('3 ta mijoz avtomatik sozlandi', 'ok');
      },
    },
    {
      title: 'Tekshirish: ipconfig /release va /renew',
      simple: '/release — “manzilimni qaytaraman”, /renew — “yangidan manzil ber”. Terminalda kompyuter manzilini topshirib, qaytadan olayotganini ko‘ryapsiz; keyin ping bilan router bilan aloqa borligini tekshiramiz.',
      text: `<p><code>ipconfig /release</code> — manzilni serverga qaytaradi (DHCP <b>Release</b>). <code>ipconfig /renew</code> — DORA ni qaytadan bajaradi. <code>ipconfig /all</code> — barcha parametrlarni ko‘rsatadi.</p>`,
      async run(ctx) {
        const t = ctx.term('pc2', 'PC2 — Command Prompt');
        await ctx.focus('PC2', 9, 5);
        await t.cmd('C:\\>', 'ipconfig /release', '   IP Address......................: 0.0.0.0\n   Subnet Mask.....................: 0.0.0.0');
        await ctx.route(['PC2', 'SW1', 'DHCP-Server'], { color: C.uni, label: 'RELEASE' });
        ctx.d.PC2.set({ ip: '' });
        await t.cmd('C:\\>', 'ipconfig /renew');
        await dora(ctx, 'PC2', 'SW1', { ip: '192.168.10.11', fast: true });
        ctx.d.PC2.set({ ip: '192.168.10.11', prefix: 24 });
        t.out('   IP Address......................: 192.168.10.11\n   Subnet Mask.....................: 255.255.255.0\n   Default Gateway.................: 192.168.10.1\n   DNS Server......................: 8.8.8.8', 'ok');
        await t.cmd('C:\\>', 'ping 192.168.10.1', 'Reply from 192.168.10.1: bytes=32 time<1ms TTL=255');
        await ctx.route(['PC2', 'SW1', 'R1'], { color: C.uni, label: 'Echo' });
        await ctx.route(['R1', 'SW1', 'PC2'], { color: C.ack, label: 'Reply' });
      },
    },
    {
      title: 'Marshrutizatorda DHCP (Cisco IOS)',
      simple: 'Endi manzil tarqatish ishini routerning o‘ziga topshiryapmiz. Buyruqlar: excluded-address — “bu manzillarni hech kimga berma” (ular qurilmalar uchun band), pool — ombor nomi, network — qaysi manzillardan, default-router va dns-server — qo‘shimcha ma’lumotlar.',
      text: `<p>DHCP serverni <b>marshrutizatorning o‘zida</b> ham ko‘tarish mumkin. Avval statik manzillar puldan chiqariladi (<code>ip dhcp excluded-address</code>), so‘ng pul yaratiladi.</p>`,
      async run(ctx) {
        const t = ctx.term('r1', 'R1 — CLI');
        const b = ctx.table('bind', 'DHCP bindings (show ip dhcp binding)', ['IP manzil', 'MAC', 'Server', 'Ijara'], '⇄');
        await ctx.focus('R1', 11, 6);
        await t.cmd('R1(config)#', 'ip dhcp excluded-address 192.168.20.1 192.168.20.9');
        await t.cmd('R1(config)#', 'ip dhcp pool OFFICE');
        await t.cmd('R1(dhcp-config)#', 'network 192.168.20.0 255.255.255.0');
        await t.cmd('R1(dhcp-config)#', 'default-router 192.168.20.1');
        await t.cmd('R1(dhcp-config)#', 'dns-server 8.8.8.8');
        await t.cmd('R1(dhcp-config)#', 'exit');
        ctx.d.R1.badge('DHCP pool OFFICE', '#c38bff');
        await ctx.focus('SW2', 11, 6);
        await dora(ctx, 'PC4', 'SW2', { ip: '192.168.20.10', server: 'R1', fast: true });
        ctx.d.PC4.set({ ip: '192.168.20.10', prefix: 24, gw: '192.168.20.1' });
        b.add(['192.168.20.10', MAC.PC4, 'R1: OFFICE', '24 soat']);
        await t.cmd('R1#', 'show ip dhcp binding', 'IP address       Client-ID/              Lease expiration        Type\n                 Hardware address\n192.168.20.10    0060.70A2.1B04           --                      Automatic');
      },
    },
    {
      title: 'DHCP relay: ip helper-address',
      simple: 'Muammo: “manzil beradigan bormi?” degan baqiriq router orqali boshqa tarmoqqa o‘tmaydi. Yechim: routerga “bunday so‘rovlarni ushlab, DHCP serverga yetkazib ber” deymiz (helper-address). Router vositachi (pochtachi) bo‘lib xizmat qiladi — PC5 boshqa tarmoqda bo‘lsa ham manzil oladi.',
      text: `<p>Broadcast marshrutizatordan o‘tmaydi. Agar DHCP server <b>boshqa tarmoqda</b> bo‘lsa, marshrutizator interfeysida <code>ip helper-address</code> yoziladi: R1 broadcast Discover’ni qabul qilib, uni serverga <b>unicast</b> qilib uzatadi (GIADDR = 192.168.20.1).</p>
      <p>Markazlashgan boshqaruv uchun R1 dagi OFFICE puli o‘chiriladi, serverga esa <b>LAN20</b> puli qo‘shiladi.</p>`,
      async run(ctx) {
        const t = ctx.term('r1', 'R1 — CLI');
        const b = ctx.table('bind', 'DHCP bindings (show ip dhcp binding)', ['IP manzil', 'MAC', 'Server', 'Ijara'], '⇄');
        await ctx.view([0, 12, 15], [0, 0.5, 1]);
        await t.cmd('R1(config)#', 'no ip dhcp pool OFFICE');
        await t.cmd('R1(config)#', 'interface gigabitEthernet0/1');
        await t.cmd('R1(config-if)#', 'ip helper-address 192.168.10.2', 'relay → DHCP server');
        ctx.d.R1.clearBadges();
        ctx.d.R1.badge('helper 192.168.10.2', '#ff6bd5');
        ctx.d['DHCP-Server'].badge('pool LAN20', '#c38bff');
        ctx.caption('PC5: DISCOVER broadcast → R1 (G0/1)');
        await ctx.send('PC5', 'SW2', { color: C.dhcp, label: 'DISCOVER', sub: 'broadcast' });
        await ctx.flood('SW2', { color: C.dhcp, label: 'DISCOVER' }, ['PC5']);
        ctx.caption('R1 vositachi: so‘rovni to‘g‘ridan-to‘g‘ri DHCP serverga (192.168.10.2) yetkazadi');
        await ctx.route(['R1', 'SW1', 'DHCP-Server'], { color: C.relay, label: 'DISCOVER', sub: 'unicast · giaddr .20.1' });
        await ctx.route(['DHCP-Server', 'SW1', 'R1'], { color: C.relay, label: 'OFFER', sub: '192.168.20.10' });
        await ctx.route(['R1', 'SW2', 'PC5'], { color: C.dhcp, label: 'OFFER' });
        await ctx.route(['PC5', 'SW2', 'R1', 'SW1', 'DHCP-Server'], { color: C.relay, label: 'REQUEST', hopDelay: 0.03 });
        await ctx.route(['DHCP-Server', 'SW1', 'R1', 'SW2', 'PC5'], { color: C.ack, label: 'ACK', sub: '192.168.20.11', hopDelay: 0.03 });
        ctx.d.PC5.set({ ip: '192.168.20.11', prefix: 24, gw: '192.168.20.1' });
        b.add(['192.168.20.11', MAC.PC5, 'serverPool LAN20', '24 soat']);
        ctx.caption('Bitta server ikki tarmoqqa xizmat qiladi', 'ok');
      },
    },
    {
      title: 'Ijarani yangilash (T1 = 50%)',
      simple: 'Manzil abadiy emas, ijaraga beriladi (masalan, 24 soat). Muddatning yarmi o‘tganda kompyuter serverdan “ijarani uzaytirasizmi?” deb so‘raydi va server rozi bo‘ladi — manzil o‘zgarmaydi.',
      text: `<p>Manzil <b>ijaraga</b> beriladi. Ijara muddatining <b>50%</b> (T1) o‘tganda mijoz serverga to‘g‘ridan-to‘g‘ri <b>unicast REQUEST</b> yuboradi; server <b>ACK</b> bilan muddatni yangilaydi. Javob bo‘lmasa, <b>87.5%</b> (T2) da broadcast bilan har qanday serverdan so‘raladi.</p>`,
      async run(ctx) {
        const b = ctx.table('bind', 'DHCP bindings (show ip dhcp binding)', ['IP manzil', 'MAC', 'Server', 'Ijara'], '⇄');
        const el = ctx.note('lease', 'PC1 — ijara taymeri', `<div class="meter-row"><span>Lease</span><div class="bar"><i style="--w:0%;--c:#4aa3ff"></i></div><b>0 s</b></div><div class="kv"><span>T1 (50%)</span><span>12 soat</span><span>T2 (87.5%)</span><span>21 soat</span></div>`, '⏱');
        const bar = el.querySelector('.bar i'), lbl = el.querySelector('.meter-row b');
        await ctx.focus('SW1', 12, 7);
        await ctx.tween(2.2, (k) => { bar.style.setProperty('--w', `${k * 50}%`); lbl.textContent = `${Math.round(k * 12)} h`; }, (k) => k);
        bar.style.setProperty('--c', '#ffb547');
        ctx.caption('Ijaraning yarmi o‘tdi: PC1 serverdan <b>uzaytirishni so‘raydi</b>');
        await ctx.route(['PC1', 'SW1', 'DHCP-Server'], { color: C.uni, label: 'REQUEST', sub: 'unicast · 192.168.10.10' });
        await ctx.route(['DHCP-Server', 'SW1', 'PC1'], { color: C.ack, label: 'ACK', sub: 'lease 24h' });
        await ctx.tween(0.6, (k) => { bar.style.setProperty('--w', `${50 * (1 - k)}%`); }, (k) => k);
        bar.style.setProperty('--c', '#35e0a1');
        lbl.textContent = '0 h';
        b.flash(0);
        ctx.caption('Ijara yangilandi — manzil o‘zgarmadi', 'ok');
      },
    },
    {
      title: 'Xulosa',
      simple: 'Endi tarmoqqa yangi kompyuter ulansa, unga hech kim qo‘lda manzil yozishi shart emas — DHCP hammasini o‘zi beradi. Katta korxonalarda bu yuzlab soatlik ishni tejaydi.',
      text: `<ul><li>DHCP 4 bosqich: <b>Discover → Offer → Request → Ack</b> (DORA).</li><li>Server: <b>Services → DHCP</b>; IOS: <code>ip dhcp excluded-address</code>, <code>ip dhcp pool</code>, <code>network</code>, <code>default-router</code>, <code>dns-server</code>.</li><li>Boshqa tarmoqdagi server uchun — <code>ip helper-address</code> (relay).</li><li>Tekshirish: <code>ipconfig /renew</code>, <code>show ip dhcp binding</code>.</li></ul>`,
      async run(ctx) {
        await ctx.view([-1, 15, 19], [-1, 0.5, 1.5], 1.6);
        await ctx.route(['PC3', 'SW1', 'R1', 'SW2', 'PC5'], { color: C.uni, label: 'ping', hopDelay: 0.03 });
      },
    },
  ],
};
