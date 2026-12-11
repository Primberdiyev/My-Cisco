// 14-amaliy: Linux serverda tarmoq xizmatlarini sozlash
const C = { pkt: 0x4aa3ff, ok: 0x35e0a1, ssh: 0xc38bff, http: 0xffb547, bad: 0xff5d5d, dns: 0x5fd0ff };

function shield(ctx) {
  const { THREE } = ctx;
  const link = ctx.linkOf('srv01', 'SW1');
  const u = link.a.name === 'srv01' ? 0.3 : 0.7;
  const p = link.curve.getPointAt(u);
  const tg = link.curve.getTangentAt(u);
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff5d5d).multiplyScalar(1.6), transparent: true, opacity: 0.22, side: THREE.DoubleSide, toneMapped: false, depthWrite: false });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), mat);
  wall.position.y = 0.8;
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2.2, 1.6)), new THREE.LineBasicMaterial({ color: new THREE.Color(0xff5d5d).multiplyScalar(2), toneMapped: false }));
  frame.position.y = 0.8;
  g.add(wall, frame);
  g.position.set(p.x, 0, p.z);
  g.lookAt(p.x + tg.x, 0, p.z + tg.z);
  ctx.add(g);
  const lbl = ctx.label('🛡 firewalld', [p.x, 1.9, p.z], 'lbl float');
  return {
    set(color, text) {
      mat.color.set(color).multiplyScalar(1.6);
      frame.material.color.set(color).multiplyScalar(2);
      lbl.set(text);
    },
  };
}

export default {
  kind: 'lab',
  num: 14,
  title: 'Linux serverda tarmoq xizmatlarini sozlash',
  subtitle: 'ip va nmcli, hostname, DNS, systemctl, ss, firewalld, Apache (httpd), SSH va diagnostika',
  tags: ['Linux', 'nmcli', 'systemctl', 'firewalld', 'SSH', 'httpd'],
  intro: {
    goal: 'Linux serverga tarmoq manzilini beramiz, masofadan boshqarish (SSH) va veb-sayt (Apache) xizmatlarini ishga tushiramiz, himoya devori (firewall) orqali kerakli eshiklarni ochamiz.',
    analogy: 'Server — yangi ochilgan do‘kon. Avval unga manzil beriladi (IP), keyin xizmatlar ishga tushadi (sotuvchilar ishga keladi), qo‘riqchi (firewall) esa faqat ruxsat berilgan eshiklardan odam kiritadi.',
    learn: ['Linux’da IP manzil va server nomini sozlash', 'Xizmatlarni yoqish va holatini tekshirish (systemctl)', 'Firewall’da kerakli xizmatni ochish', 'SSH orqali serverni boshqa kompyuterdan boshqarish'],
  },

  setup(ctx) {
    ctx.dev('server', 'srv01', [-6, -2.5], { role: 'Linux (RHEL 9)', mac: '52:54:00:3a:11:0a' });
    ctx.dev('switch', 'SW1', [0, 2]);
    ctx.dev('laptop', 'Admin', [-7, 6.5], { ip: '192.168.1.50', prefix: 24 });
    ctx.dev('pc', 'Mijoz', [5.5, 7], { ip: '192.168.1.60', prefix: 24 });
    ctx.dev('router', 'R1', [6.5, -2.5], { ip: '192.168.1.1' });
    ctx.dev('cloud', 'Internet', [12, -6]);
    ctx.link('srv01', 'SW1');
    ctx.link('Admin', 'SW1');
    ctx.link('Mijoz', 'SW1');
    ctx.link('SW1', 'R1', { label: '192.168.1.0/24' });
    ctx.link('R1', 'Internet', { type: 'serial' });
    ctx.view([1, 12, 16], [1, 0.5, 0.5]);
    ctx.legend([
      { color: '#4aa3ff', text: 'ICMP / umumiy' }, { color: '#5fd0ff', text: 'DNS / dnf' },
      { color: '#ffb547', text: 'HTTP :80' }, { color: '#c38bff', text: 'SSH :22 (shifrlangan)' }, { color: '#ff5d5d', text: 'Bloklangan' },
    ]);
  },

  steps: [
    {
      title: 'Interfeyslarni ko‘rish va hostname',
      simple: 'Terminalda serverning tarmoq kartasini ko‘ryapmiz (ip addr) va serverga nom beramiz (srv01.lab.local) — do‘konga peshtaxta osgandek. Linux’da buyruqlar matn ko‘rinishida yoziladi.',
      text: `<p>Linux server tarmoq infratuzilmasining markazida turadi. Avval mavjud interfeyslarni <code>ip addr</code> bilan ko‘ramiz va serverga nom beramiz: <code>hostnamectl set-hostname</code>.</p>`,
      async run(ctx) {
        const t = ctx.term('srv', 'srv01 — root@localhost (bash)');
        await ctx.focus('srv01', 8, 4);
        await t.cmd('[root@localhost ~]#', 'ip addr show eth0', '2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP\n    link/ether 52:54:00:3a:11:0a brd ff:ff:ff:ff:ff:ff\n    inet6 fe80::5054:ff:fe3a:110a/64 scope link');
        await t.cmd('[root@localhost ~]#', 'hostnamectl set-hostname srv01.lab.local');
        await t.cmd('[root@srv01 ~]#', 'hostnamectl', '   Static hostname: srv01.lab.local\n  Operating System: Red Hat Enterprise Linux 9.4\n            Kernel: Linux 5.14.0-427.el9.x86_64');
        ctx.d.srv01.badge('srv01.lab.local', '#9fd3ff');
      },
    },
    {
      title: 'Statik IP manzil: nmcli',
      simple: 'Serverga doimiy manzil beramiz: 192.168.1.10. Server manzili o‘zgarib tursa, mijozlar uni topa olmaydi — shuning uchun qo‘lda, doimiy qilib yoziladi. Keyin router bilan aloqa borligini ping bilan tekshiramiz.',
      text: `<p>Server uchun <b>statik IP</b> kerak — DNS va xizmatlar barqaror manzil bilan ishlaydi. NetworkManager’ning <code>nmcli</code> vositasi bilan manzil, shlyuz va DNS beriladi, so‘ng ulanish qayta ko‘tariladi.</p>`,
      async run(ctx) {
        const t = ctx.term('srv', 'srv01 — root@localhost (bash)');
        await ctx.focus('srv01', 9, 5);
        await t.cmd('[root@srv01 ~]#', 'nmcli con mod eth0 ipv4.addresses 192.168.1.10/24 ipv4.gateway 192.168.1.1 ipv4.dns 8.8.8.8 ipv4.method manual');
        await t.cmd('[root@srv01 ~]#', 'nmcli con up eth0', 'Connection successfully activated (D-Bus active path: /org/freedesktop/NetworkManager/ActiveConnection/2)');
        ctx.d.srv01.set({ ip: '192.168.1.10', prefix: 24, gw: '192.168.1.1', dns: '8.8.8.8' });
        ctx.d.srv01.pulse(C.ok, 2);
        await t.cmd('[root@srv01 ~]#', 'ip route', 'default via 192.168.1.1 dev eth0 proto static metric 100\n192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.10');
        await ctx.route(['srv01', 'SW1', 'R1'], { color: C.pkt, label: 'ARP / ping', sub: '→ 192.168.1.1' });
        await ctx.route(['R1', 'SW1', 'srv01'], { color: C.ok, label: 'Reply' });
      },
    },
    {
      title: 'DNS sozlamalari va /etc/hosts',
      simple: 'Serverga qaysi DNS’dan foydalanishni aytamiz va “google.com” nomini tekshiramiz: avval nom raqamga aylanadi (sariq paket), keyin ping ketadi. /etc/hosts — serverning o‘z “shaxsiy telefon daftari”.',
      text: `<p><code>/etc/resolv.conf</code> — DNS serverlar ro‘yxati; <code>/etc/hosts</code> — lokal nom jadvali (DNS’dan oldin tekshiriladi); <code>resolvectl status</code> — joriy holat.</p>`,
      async run(ctx) {
        const t = ctx.term('srv', 'srv01 — root@localhost (bash)');
        await ctx.view([3, 11, 14], [3, 0.5, -1.5]);
        await t.cmd('[root@srv01 ~]#', 'cat /etc/resolv.conf', '# Generated by NetworkManager\nsearch lab.local\nnameserver 8.8.8.8');
        await t.cmd('[root@srv01 ~]#', 'echo "192.168.1.10 srv01.lab.local srv01" >> /etc/hosts');
        await t.cmd('[root@srv01 ~]#', 'ping -c 2 google.com');
        await ctx.route(['srv01', 'SW1', 'R1', 'Internet'], { color: C.dns, label: 'DNS ?', sub: 'google.com → 8.8.8.8', hopDelay: 0.03 });
        await ctx.route(['Internet', 'R1', 'SW1', 'srv01'], { color: C.ok, label: 'A 142.250.74.46', hopDelay: 0.03 });
        await ctx.route(['srv01', 'SW1', 'R1', 'Internet'], { color: C.pkt, label: 'ICMP', hopDelay: 0.03 });
        await ctx.route(['Internet', 'R1', 'SW1', 'srv01'], { color: C.ok, label: 'Reply', hopDelay: 0.03 });
        t.out('64 bytes from 142.250.74.46: icmp_seq=1 ttl=117 time=18.4 ms\n64 bytes from 142.250.74.46: icmp_seq=2 ttl=117 time=18.1 ms\n2 packets transmitted, 2 received, 0% packet loss', 'ok');
      },
    },
    {
      title: 'SSH xizmati: systemctl va ss',
      simple: 'systemctl — xizmatlarni yoqish/o‘chirish pulti. SSH xizmatini yoqamiz (masofadan boshqarish uchun) va ss buyrug‘i bilan server qaysi “eshiklarni” (portlarni) tinglayotganini ko‘ramiz: 22-port ochiq.',
      text: `<p><b>systemd</b> xizmatlarni boshqaradi: <code>systemctl enable --now sshd</code> — hozir ishga tushirish va yuklanishda avtomatik yoqish. <code>ss -tulpn</code> — qaysi portlar tinglanayotganini ko‘rsatadi.</p>`,
      async run(ctx) {
        const t = ctx.term('srv', 'srv01 — root@localhost (bash)');
        await ctx.focus('srv01', 9, 5);
        await t.cmd('[root@srv01 ~]#', 'systemctl enable --now sshd');
        await t.cmd('[root@srv01 ~]#', 'systemctl status sshd', '● sshd.service - OpenSSH server daemon\n     Loaded: loaded (/usr/lib/systemd/system/sshd.service; enabled)\n     Active: active (running) since Thu 2026-12-10 10:02:11; 3s ago\n   Main PID: 1123 (sshd)');
        ctx.d.srv01.badge('sshd ●', '#35e0a1');
        await t.cmd('[root@srv01 ~]#', 'ss -tulpn', 'Netid State  Local Address:Port  Process\nudp   UNCONN 127.0.0.1:323        users:(("chronyd",pid=702))\ntcp   LISTEN 0.0.0.0:22           users:(("sshd",pid=1123))\ntcp   LISTEN [::]:22              users:(("sshd",pid=1123))');
        ctx.table('svc', 'srv01 — xizmatlar', ['Xizmat', 'Port', 'Holat'], '⚙').rows([['sshd', '22/tcp', '● active'], ['httpd', '80/tcp', '○ o‘rnatilmagan']]);
      },
    },
    {
      title: 'Apache o‘rnatish va firewall to‘sig‘i',
      simple: 'Serverga veb-sayt dasturini (Apache) o‘rnatamiz va yoqamiz. Lekin mijoz saytni ochmoqchi bo‘lganda paket qizil bo‘lib portlaydi — qo‘riqchi (firewall) 80-eshikni hali ochmagan.',
      text: `<p><code>dnf install httpd</code> — paket omboridan veb-serverni yuklab o‘rnatadi. Xizmat ishga tushdi, ammo mijoz sahifani ocholmaydi: <b>firewalld</b> ning <b>public</b> zonasida faqat <code>ssh</code> va <code>dhcpv6-client</code> ruxsat etilgan — 80-port yopiq.</p>`,
      async run(ctx) {
        const t = ctx.term('srv', 'srv01 — root@localhost (bash)');
        const svc = ctx.table('svc', 'srv01 — xizmatlar', ['Xizmat', 'Port', 'Holat'], '⚙');
        const fw = (ctx.s.fw = shield(ctx));
        await ctx.view([2, 11, 14], [2, 0.5, -1]);
        await t.cmd('[root@srv01 ~]#', 'dnf install -y httpd');
        for (let i = 0; i < 2; i++) {
          await ctx.route(['srv01', 'SW1', 'R1', 'Internet'], { color: C.dns, label: 'GET repo', hopDelay: 0.02 });
          await ctx.route(['Internet', 'R1', 'SW1', 'srv01'], { color: C.dns, label: 'httpd.rpm', sub: `${i + 1}/2`, hopDelay: 0.02 });
        }
        t.out('Installed:\n  httpd-2.4.57-8.el9.x86_64  apr-1.7.0  mod_http2-2.0.26\nComplete!', 'ok');
        await t.cmd('[root@srv01 ~]#', 'systemctl enable --now httpd');
        ctx.d.srv01.badge('httpd ●', '#35e0a1');
        svc.set(1, ['httpd', '80/tcp', '● active']);
        await t.cmd('[root@srv01 ~]#', 'firewall-cmd --list-all', 'public (active)\n  interfaces: eth0\n  services: cockpit dhcpv6-client ssh\n  ports:');
        ctx.caption('Mijoz: <b>http://192.168.1.10</b> → firewall rad etadi', 'bad');
        await ctx.route(['Mijoz', 'SW1', 'srv01'], { color: C.http, label: 'SYN :80', drop: true, stopAt: 0.66 });
        fw.set(0xff5d5d, '🛡 firewalld: 80/tcp REJECT');
        await ctx.route(['SW1', 'Mijoz'], { color: C.bad, label: 'ICMP host-prohibited' });
      },
    },
    {
      title: 'firewall-cmd: HTTP xizmatini ochish',
      simple: 'Qo‘riqchiga “veb-sayt mehmonlarini kiritsang bo‘ladi” deymiz: http xizmatini ochamiz va qoidalarni qayta yuklaymiz. Endi mijozning so‘rovi o‘tadi va sahifa ochiladi (yashil javob).',
      text: `<p><code>--permanent</code> qoidani diskka yozadi, <code>--reload</code> uni faollashtiradi. Faqat <b>kerakli portlarni</b> ochish — xavfsizlikning asosiy tamoyili.</p>`,
      async run(ctx) {
        const t = ctx.term('srv', 'srv01 — root@localhost (bash)');
        const fw = ctx.s.fw ?? (ctx.s.fw = shield(ctx));
        await ctx.view([2, 11, 14], [2, 0.5, -1]);
        await t.cmd('[root@srv01 ~]#', 'firewall-cmd --permanent --add-service=http', 'success');
        await t.cmd('[root@srv01 ~]#', 'firewall-cmd --reload', 'success');
        fw.set(0x35e0a1, '🛡 firewalld: ssh, http ✓');
        await t.cmd('[root@srv01 ~]#', 'firewall-cmd --list-services', 'cockpit dhcpv6-client http ssh');
        ctx.caption('Mijoz qayta urinadi');
        await ctx.route(['Mijoz', 'SW1', 'srv01'], { color: C.http, label: 'GET /', sub: 'Host: 192.168.1.10' });
        await ctx.route(['srv01', 'SW1', 'Mijoz'], { color: C.ok, label: '200 OK', sub: 'Apache test page' });
        ctx.d.Mijoz.screen.desktop(['Apache HTTP Server', 'Test Page']);
        ctx.caption('Veb-sahifa ochildi', 'ok');
      },
    },
    {
      title: 'SSH orqali masofadan boshqarish',
      simple: 'Administrator o‘z noutbukidan serverga ulanadi. Avval ikki tomon “maxfiy kalit” kelishib oladi (kalit shaklidagi paketlar), keyin parol va barcha buyruqlar shifrlangan holda boradi — begona ko‘rsa ham faqat “••••” ko‘radi.',
      text: `<p>Administrator noutbukdan <code>ssh admin@192.168.1.10</code> bilan ulanadi: TCP 22 → protokol versiyalari almashinuvi → <b>kalit almashinuvi</b> (curve25519) → server kaliti tekshiruvi → autentifikatsiya. Shundan keyin barcha trafik <b>shifrlangan</b>.</p>`,
      async run(ctx) {
        const t = ctx.term('adm', 'Admin — terminal');
        const P = ['Admin', 'SW1', 'srv01'], R = ['srv01', 'SW1', 'Admin'];
        await ctx.view([-4, 10, 13], [-4, 0.5, 1.5]);
        await t.cmd('user@admin:~$', 'ssh admin@192.168.1.10');
        await ctx.route(P, { color: C.ssh, label: 'SYN :22' });
        await ctx.route(R, { color: C.ssh, label: 'SSH-2.0-OpenSSH_8.7' });
        ctx.caption('Ikki tomon maxfiy shifrlash kalitini kelishib olmoqda');
        await ctx.route(P, { color: C.ssh, label: 'KEX init', shape: 'key' });
        await ctx.route(R, { color: C.ssh, label: 'KEX reply', sub: 'host key ED25519', shape: 'key' });
        t.out("The authenticity of host '192.168.1.10' can't be established.\nED25519 key fingerprint is SHA256:Xk3v9Lq2e0J8rTzW1yQhP4mB6c.\nAre you sure you want to continue connecting (yes/no)? yes", 'info');
        await t.cmd('admin@192.168.1.10\'s password:', '••••••••');
        await ctx.route(P, { color: C.ssh, label: '🔒 ••••••', sub: 'shifrlangan' });
        await ctx.route(R, { color: C.ok, label: '🔒 ••••••' });
        t.out('Last login: Thu Dec 10 09:41:22 2026 from 192.168.1.50');
        await t.cmd('[admin@srv01 ~]$', 'uptime', ' 10:05:31 up 2 days,  3:12,  1 user,  load average: 0.08, 0.04, 0.01');
        ctx.d.Admin.badge('SSH ulangan', '#c38bff');
      },
    },
    {
      title: 'Tekshirish va jurnallar',
      simple: 'journalctl — serverning “kundaligi”: kim qachon kirdi, qaysi xizmat ishga tushdi. traceroute bilan Internetgacha bo‘lgan yo‘lni ham tekshiramiz.',
      text: `<p>Muammolarni aniqlash tartibi: <code>systemctl status</code> → <code>journalctl -u</code> (xizmat jurnali) → <code>ss -tulpn</code> (port tinglanyaptimi?) → <code>firewall-cmd</code> (port ochiqmi?) → <code>ping</code>/<code>traceroute</code> (tarmoq yo‘li).</p>`,
      async run(ctx) {
        const t = ctx.term('srv', 'srv01 — root@localhost (bash)');
        await ctx.view([3, 11, 15], [3, 0.5, -1]);
        await t.cmd('[root@srv01 ~]#', 'journalctl -u sshd -n 3', 'Dec 10 10:02:11 srv01 sshd[1123]: Server listening on 0.0.0.0 port 22.\nDec 10 10:05:20 srv01 sshd[1301]: Accepted password for admin from 192.168.1.50 port 51544 ssh2\nDec 10 10:05:20 srv01 sshd[1301]: pam_unix(sshd:session): session opened for user admin');
        await t.cmd('[root@srv01 ~]#', 'traceroute -n 8.8.8.8');
        await ctx.route(['srv01', 'SW1', 'R1'], { color: C.pkt, label: 'TTL=1' });
        t.out(' 1  192.168.1.1   0.512 ms');
        await ctx.route(['srv01', 'SW1', 'R1', 'Internet'], { color: C.pkt, label: 'TTL=2', hopDelay: 0.02 });
        t.out(' 2  10.10.0.1     4.210 ms\n 3  8.8.8.8      17.902 ms', 'ok');
        ctx.caption('Barcha xizmatlar ishlayapti', 'ok');
      },
    },
    {
      title: 'Xulosa',
      simple: 'Server tayyor: doimiy manzili bor, veb-sayt va SSH ishlayapti, firewall esa faqat ruxsat berilgan xizmatlarni o‘tkazyapti.',
      text: `<ul><li>Manzil: <code>ip</code>, <code>nmcli</code> (statik IP, shlyuz, DNS); nom: <code>hostnamectl</code>, <code>/etc/hosts</code>.</li><li>Xizmatlar: <code>systemctl enable --now</code>, <code>status</code>; portlar: <code>ss -tulpn</code>.</li><li>Himoya: <code>firewall-cmd --permanent --add-service=…</code> + <code>--reload</code>.</li><li>Masofaviy boshqaruv: <b>SSH</b> (22/tcp, shifrlangan).</li></ul>`,
      async run(ctx) {
        await ctx.view([1, 13, 17], [1, 0.5, 0.5], 1.6);
        await ctx.route(['Mijoz', 'SW1', 'srv01'], { color: C.http, label: 'HTTP' });
        await ctx.route(['Admin', 'SW1', 'srv01'], { color: C.ssh, label: 'SSH' });
      },
    },
  ],
};
