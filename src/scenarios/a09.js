// 9-amaliy: Windows Server o'rnatish va boshlang'ich sozlash
const C = { dns: 0xffb547, krb: 0xffd04a, dhcp: 0xc38bff, gpo: 0x35e0a1, ldap: 0x4aa3ff };
const CLIENTS = ['PC1', 'PC2', 'PC3'];

const STAGES = ['USB/DVD dan yuklash', 'Til va hudud', 'Nashr: Desktop Experience', 'Diskni bo‘lish (C: 80 GB)', 'Fayllarni nusxalash', 'Qayta yuklash va Administrator paroli'];

function progressPanel(ctx) {
  const el = ctx.note('setup', 'Windows Server 2022 — o‘rnatish ustasi', STAGES.map((s, i) => `
    <div class="meter-row"><span>${s.split(' ')[0]}</span><div class="bar" style="--c:#4aa3ff"><i id="ws-b${i}" style="--w:0%"></i></div><b id="ws-p${i}">0%</b></div>`).join('') +
    '<p style="margin-top:8px;font-size:12px">Tavsiya: avval virtual mashinada (Hyper-V / VirtualBox) sinab ko‘rish.</p>', '⊞');
  return (i, k) => {
    const b = el.querySelector('#ws-b' + i), p = el.querySelector('#ws-p' + i);
    if (b) b.style.setProperty('--w', Math.round(k * 100) + '%');
    if (p) p.textContent = Math.round(k * 100) + '%';
  };
}

function rolesPanel(ctx) {
  return ctx.table('roles', 'Server Manager — rollar', ['Rol', 'Holat'], '⚙');
}

export default {
  kind: 'lab',
  num: 9,
  title: 'Windows Server o‘rnatish va boshlang‘ich sozlash',
  subtitle: 'O‘rnatish bosqichlari, statik IP va nom, AD DS / DNS / DHCP rollari, domen va Group Policy',
  tags: ['Windows Server', 'AD DS', 'DNS', 'DHCP', 'PowerShell', 'GPO'],
  intro: {
    goal: 'Windows Server’ni o‘rnatamiz, uni tashkilotning “bosh kompyuteri”ga aylantiramiz (domen kontroller) va boshqa kompyuterlarni unga bog‘laymiz.',
    analogy: 'Domen kontroller — maktabning direktor kabineti: barcha o‘quvchilar (foydalanuvchilar) ro‘yxati, kirish ruxsatnomalari va qoidalar shu yerda saqlanadi. Har bir kompyuter kirishda “direktor”dan ruxsat oladi.',
    learn: ['Windows Server o‘rnatish bosqichlari', 'Serverga doimiy manzil va nom berish', 'AD DS, DNS, DHCP xizmatlarini (rollarni) qo‘shish', 'Kompyuterlarni domenga ulash va ularga umumiy qoidalarni (Group Policy) qo‘llash'],
  },

  setup(ctx) {
    ctx.dev('server', 'SRV', [-6, -3], { role: 'Windows Server 2022' });
    ctx.dev('switch', 'SW1', [1, 0.5]);
    ctx.dev('pc', 'PC1', [-6.5, 6]);
    ctx.dev('pc', 'PC2', [-1, 6.5]);
    ctx.dev('pc', 'PC3', [4.5, 6]);
    ctx.dev('router', 'R1', [7.5, -3.5], { ip: '192.168.1.1', role: 'Shlyuz' });
    ctx.link('SRV', 'SW1');
    for (const n of CLIENTS) ctx.link(n, 'SW1');
    ctx.link('R1', 'SW1', { portA: 'G0/0', portB: 'Gi0/1' });
    ctx.view([0, 10, 16], [0, 1, 1]);
    ctx.legend([
      { color: '#ffb547', text: 'DNS' }, { color: '#ffd04a', text: 'Kerberos' },
      { color: '#c38bff', text: 'DHCP' }, { color: '#35e0a1', text: 'Group Policy' },
    ]);
  },

  steps: [
    {
      title: 'Windows Server nima?',
      simple: 'Windows Server — oddiy Windows’ning “boshliq” versiyasi. U boshqa kompyuterlarga xizmat ko‘rsatadi: foydalanuvchilarni ro‘yxatga oladi, manzil beradi, fayllarni saqlaydi.',
      text: `<p><b>Windows Server</b> — Microsoft’ning korxona tarmog‘i uchun server operatsion tizimi. Asosiy imkoniyatlari: <b>markazlashgan boshqaruv</b> (Active Directory), xizmatlar (fayl, print, veb, DNS, DHCP), virtualizatsiya (<b>Hyper-V</b>).</p>
      <p>Nashrlar: <b>Standard</b>, <b>Datacenter</b>, <b>Essentials</b>. Interfeys: <b>Desktop Experience</b> (GUI) yoki <b>Server Core</b> (faqat buyruq qatori, kamroq resurs va hujum yuzasi).</p>`,
      async run(ctx) {
        await ctx.view([0, 10, 16], [0, 1, 1], 1.2);
        ctx.note('req', 'Minimal talablar', `<div class="kv"><span>Protsessor</span><span>1.4 GHz 64-bit</span><span>RAM</span><span>512 MB (Core) / 2 GB (GUI)</span><span>Disk</span><span>32 GB+</span><span>Tarmoq</span><span>1 Gbit/s Ethernet</span></div>`, 'ℹ');
      },
    },
    {
      title: 'O‘rnatish jarayoni',
      simple: 'Ekranda o‘rnatish bosqichlarini ko‘ryapsiz: til tanlash, versiya, disk, fayllarni ko‘chirish, qayta yuklash. Bu oddiy kompyuterga Windows o‘rnatishga juda o‘xshaydi.',
      text: `<p>Serverni o‘rnatish ustasi bosqichlari: yuklanuvchi USB/DVD → til → nashr va <b>Desktop Experience</b> → disk (Custom install) → fayllarni nusxalash → qayta yuklash → <b>Administrator</b> paroli.</p>
      <p>O‘rnatishdan oldin: apparat mosligini tekshirish, mavjud ma’lumotlarning zaxira nusxasi.</p>`,
      async run(ctx) {
        const set = progressPanel(ctx);
        await ctx.focus('SRV', 7, 3.5);
        ctx.d.SRV.power(false);
        for (let i = 0; i < STAGES.length; i++) {
          ctx.caption(`${i + 1}. ${STAGES[i]}`);
          await ctx.tween(i === 4 ? 1.8 : 0.7, (k) => set(i, k), (k) => k);
        }
        ctx.d.SRV.power(true);
        ctx.d.SRV.pulse(0x4aa3ff, 2);
        ctx.d.SRV.badge('WS 2022', '#4aa3ff');
        ctx.caption('Windows Server o‘rnatildi — Server Manager ochildi', 'ok');
      },
    },
    {
      title: 'Boshlang‘ich sozlash: nom va statik IP',
      simple: 'Serverga tushunarli nom (DC1) va doimiy manzil beramiz. Server manzili hech qachon o‘zgarmasligi kerak — aks holda boshqa kompyuterlar uni topa olmaydi, xuddi direktor kabineti har kuni boshqa xonaga ko‘chib yurgandek.',
      text: `<p>Server manzili <b>o‘zgarmas</b> bo‘lishi kerak — mijozlar uni DNS va domen kontroller sifatida topadi. Shuning uchun <b>statik IP</b> beriladi va kompyuter nomi o‘zgartiriladi.</p>
      <p>Buni <b>Server Manager → Local Server</b> yoki <b>PowerShell</b> orqali qilish mumkin.</p>`,
      async run(ctx) {
        const ps = ctx.term('ps', 'SRV — PowerShell (Administrator)');
        await ctx.focus('SRV', 7, 3.5);
        await ps.cmd('PS C:\\>', 'Rename-Computer -NewName DC1 -Restart', 'WARNING: The changes will take effect after you restart the computer.');
        ctx.d.SRV.name = 'DC1';
        ctx.d.SRV.updateLabel();
        await ps.cmd('PS C:\\>', 'New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 192.168.1.10 -PrefixLength 24 -DefaultGateway 192.168.1.1',
          'IPAddress : 192.168.1.10\nPrefixLength : 24\nAddressState : Preferred');
        ctx.d.SRV.set({ ip: '192.168.1.10', prefix: 24, gw: '192.168.1.1' });
        await ps.cmd('PS C:\\>', 'Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 127.0.0.1');
        await ps.cmd('PS C:\\>', 'Get-NetIPConfiguration', 'InterfaceAlias : Ethernet\nIPv4Address    : 192.168.1.10\nIPv4DefaultGateway : 192.168.1.1\nDNSServer      : 127.0.0.1');
        await ctx.route(['SRV', 'SW1', 'R1'], { color: 0x4aa3ff, label: 'ping', sub: '192.168.1.1', hopDelay: 0.05 });
        ctx.caption('DC1 — 192.168.1.10/24', 'ok');
      },
    },
    {
      title: 'Rollarni qo‘shish: AD DS, DNS, DHCP',
      simple: 'Serverga uchta “vazifa” qo‘shamiz: AD DS — foydalanuvchilar ro‘yxati, DNS — nomlarni manzilga aylantirish, DHCP — kompyuterlarga manzil tarqatish. Ekranda server ustida yangi belgilar paydo bo‘ladi.',
      text: `<p><b>Server Manager → Add Roles and Features</b>. Rollar:</p>
      <ul><li><b>AD DS</b> — foydalanuvchi va kompyuterlar katalogi, autentifikatsiya.</li><li><b>DNS</b> — domen nomlarini hal qilish (AD uchun majburiy).</li><li><b>DHCP</b> — mijozlarga manzil berish.</li></ul>`,
      async run(ctx) {
        const r = rolesPanel(ctx);
        const ps = ctx.term('ps', 'SRV — PowerShell (Administrator)');
        await ctx.focus('SRV', 7, 3.5);
        await ps.cmd('PS C:\\>', 'Install-WindowsFeature AD-Domain-Services, DNS, DHCP -IncludeManagementTools',
          'Success Restart Needed Exit Code      Feature Result\n------- -------------- ---------      --------------\nTrue    No             Success        {Active Directory Domain Services, DNS Server, DHCP Server}');
        for (const [role, col] of [['AD DS', '#4aa3ff'], ['DNS', '#ffb547'], ['DHCP', '#c38bff']]) {
          r.add([role, '<span style="color:#35e0a1">o‘rnatildi</span>']);
          ctx.d.SRV.badge(role, col);
          ctx.d.SRV.pulse(parseInt(col.slice(1), 16), 1.5);
          await ctx.wait(0.4);
        }
        ctx.caption('Uchta rol o‘rnatildi', 'ok');
      },
    },
    {
      title: 'Domen kontrollerga ko‘tarish (tatu.local)',
      simple: 'Serverni “tatu.local” nomli tashkilotning bosh kompyuteriga aylantiramiz. Endi u tashkilotdagi barcha foydalanuvchi va kompyuterlarni boshqaradi.',
      text: `<p>AD DS roli o‘rnatilgach, server <b>domen kontroller</b>ga ko‘tariladi: yangi <b>o‘rmon (forest)</b> va <b>tatu.local</b> domeni yaratiladi. DNS zonasi avtomatik qo‘shiladi, <b>SRV yozuvlari</b> (_ldap, _kerberos) ro‘yxatga olinadi.</p>`,
      async run(ctx) {
        const ps = ctx.term('ps', 'SRV — PowerShell (Administrator)');
        const r = rolesPanel(ctx);
        await ctx.focus('SRV', 7, 3.5);
        await ps.cmd('PS C:\\>', 'Install-ADDSForest -DomainName "tatu.local" -DomainNetbiosName "TATU" -InstallDns',
          'SafeModeAdministratorPassword: ********\nThe target server will be configured as a domain controller and restarted.\nStatus  : Success');
        ctx.d.SRV.set({ role: 'DC · tatu.local' });
        r.add(['Domen', 'tatu.local (forest root)']);
        r.add(['DNS zona', '_ldap._tcp.dc._msdcs.tatu.local']);
        ctx.d.SRV.pulse(0x4aa3ff, 3);
        ctx.caption('DC1 — <b>tatu.local</b> domen kontrolleri', 'ok');
      },
    },
    {
      title: 'DHCP: mijozlarga manzil berish',
      simple: 'Ekranda kuzating: kompyuterlar yoqilganda serverdan manzil so‘raydi va server ularga avtomatik manzil beradi — mehmonxonada resepshn xona raqamini bergani kabi.',
      text: `<p>DHCP diapazon (scope) yaratiladi va <b>AD da avtorizatsiya</b> qilinadi (ruxsatsiz DHCP serverlardan himoya). Mijozlar DORA orqali IP, shlyuz va <b>DNS = 192.168.1.10</b> oladi — bu domenga qo‘shilish uchun muhim.</p>`,
      async run(ctx) {
        const ps = ctx.term('ps', 'SRV — PowerShell (Administrator)');
        const lease = ctx.table('lease', 'DHCP — Address Leases', ['IP', 'Kompyuter'], '⇄');
        await ctx.view([0, 10, 16], [0, 1, 1]);
        await ps.cmd('PS C:\\>', 'Add-DhcpServerv4Scope -Name "LAN" -StartRange 192.168.1.100 -EndRange 192.168.1.200 -SubnetMask 255.255.255.0');
        await ps.cmd('PS C:\\>', 'Set-DhcpServerv4OptionValue -Router 192.168.1.1 -DnsServer 192.168.1.10 -DnsDomain tatu.local');
        await ps.cmd('PS C:\\>', 'Add-DhcpServerInDC -DnsName dc1.tatu.local -IPAddress 192.168.1.10');
        await Promise.all(CLIENTS.map((n) => ctx.route([n, 'SW1', 'SRV'], { color: C.dhcp, label: 'DISCOVER', hopDelay: 0.05 })));
        await Promise.all(CLIENTS.map((n) => ctx.route(['SRV', 'SW1', n], { color: C.dhcp, label: 'OFFER/ACK', hopDelay: 0.05 })));
        CLIENTS.forEach((n, i) => {
          ctx.d[n].set({ ip: `192.168.1.${101 + i}`, prefix: 24, gw: '192.168.1.1', dns: '192.168.1.10' });
          lease.add([`192.168.1.${101 + i}`, n]);
        });
        ctx.caption('Mijozlar manzil oldi', 'ok');
      },
    },
    {
      title: 'Kompyuterlarni domenga qo‘shish',
      simple: 'Har bir kompyuter avval “domen kontroller qayerda?” deb so‘raydi (DNS), keyin o‘zini tanishtirib ruxsatnoma oladi (Kerberos) va ro‘yxatga yoziladi. Xuddi yangi o‘quvchi direktor kabinetida ro‘yxatdan o‘tgani kabi.',
      text: `<p>Mijoz avval DNS orqali domen kontrollerni topadi: <b>SRV so‘rov</b> <code>_ldap._tcp.dc._msdcs.tatu.local</code>. So‘ng <b>Kerberos</b> (UDP/TCP 88) orqali administrator hisobi bilan autentifikatsiyadan o‘tadi va AD da kompyuter obyekti yaratiladi.</p>`,
      async run(ctx) {
        const ps = ctx.term('pc1', 'PC1 — PowerShell');
        const ad = ctx.table('ad', 'Active Directory — Computers', ['Nomi', 'OT', 'OU'], '▦');
        await ctx.view([-3, 9, 14], [-3, 1, 1.5]);
        await ps.cmd('PS C:\\>', 'Add-Computer -DomainName tatu.local -Credential TATU\\Administrator -Restart');
        ctx.caption('1) DNS: “tatu.local domen kontrolleri qayerda?”');
        await ctx.route(['PC1', 'SW1', 'SRV'], { color: C.dns, label: 'DNS SRV ?', sub: '_ldap._tcp.dc._msdcs', hopDelay: 0.05 });
        await ctx.route(['SRV', 'SW1', 'PC1'], { color: C.dns, label: 'dc1.tatu.local', sub: '192.168.1.10:389', hopDelay: 0.05 });
        ctx.caption('2) Kerberos: kompyuter o‘zini tanishtirib, kirish “chiptasi”ni oladi');
        await ctx.route(['PC1', 'SW1', 'SRV'], { color: C.krb, label: 'AS-REQ', sub: 'Kerberos :88', shape: 'key', hopDelay: 0.05 });
        await ctx.route(['SRV', 'SW1', 'PC1'], { color: C.krb, label: 'AS-REP (TGT)', shape: 'key', hopDelay: 0.05 });
        ctx.caption('3) Kompyuter domen ro‘yxatiga yoziladi');
        await ctx.route(['PC1', 'SW1', 'SRV'], { color: C.ldap, label: 'LDAP add', sub: 'CN=PC1', hopDelay: 0.05 });
        ctx.d.PC1.badge('tatu.local', '#4aa3ff');
        ad.add(['PC1', 'Windows 11', 'Computers']);
        await Promise.all(['PC2', 'PC3'].map((n) => ctx.route([n, 'SW1', 'SRV'], { color: C.krb, label: 'join', shape: 'key', hopDelay: 0.05 })));
        for (const n of ['PC2', 'PC3']) { ctx.d[n].badge('tatu.local', '#4aa3ff'); ad.add([n, 'Windows 11', 'Computers']); }
        ps.out('WARNING: The changes will take effect after you restart the computer PC1.', 'info');
        ctx.caption('Uchala kompyuter domenga qo‘shildi', 'ok');
      },
    },
    {
      title: 'Group Policy: markazlashgan siyosat',
      simple: 'Administrator bir joyda qoida yozadi (masalan, “parol kamida 8 belgi” yoki “ish stoli fon rasmi”) va u barcha kompyuterlarga avtomatik tarqaladi. Har bir kompyuterga alohida borish shart emas.',
      text: `<p><b>Group Policy Object (GPO)</b> — domen kompyuterlariga avtomatik qo‘llanadigan sozlamalar to‘plami: parol siyosati, ekran qulfi, dastur o‘rnatish, USB taqiqlash va h.k.</p>
      <p>Mijozlar siyosatni har 90 daqiqada (yoki <code>gpupdate /force</code>) SYSVOL’dan yuklab oladi.</p>`,
      async run(ctx) {
        const ps = ctx.term('ps', 'SRV — PowerShell (Administrator)');
        await ctx.view([0, 10, 16], [0, 1, 1]);
        await ps.cmd('PS C:\\>', 'New-GPO -Name "Xavfsizlik siyosati" | New-GPLink -Target "DC=tatu,DC=local"', 'GpoId : 6f1c...\nDisplayName : Xavfsizlik siyosati\nEnabled : True');
        await ps.cmd('PS C:\\>', 'Set-ADDefaultDomainPasswordPolicy tatu.local -MinPasswordLength 10 -ComplexityEnabled $true');
        ctx.caption('Mijozlar: <code>gpupdate /force</code>');
        await Promise.all(CLIENTS.map((n) => ctx.route(['SRV', 'SW1', n], { color: C.gpo, label: 'GPO', sub: 'SYSVOL (SMB 445)', hopDelay: 0.05 })));
        for (const n of CLIENTS) { ctx.d[n].badge('GPO ✓', '#35e0a1'); ctx.d[n].pulse(C.gpo, 1.5); }
        ctx.caption('Siyosat barcha domen kompyuterlariga qo‘llandi', 'ok');
      },
    },
    {
      title: 'Xulosa',
      simple: 'Windows Server tashkilotni bitta markazdan boshqarish imkonini beradi: foydalanuvchilar, manzillar, nomlar va qoidalar — hammasi bir joyda.',
      text: `<ul><li>O‘rnatish: yuklash → nashr (GUI / Core) → disk → Administrator paroli.</li><li>Boshlang‘ich sozlash: <code>Rename-Computer</code>, <code>New-NetIPAddress</code>, DNS.</li><li>Rollar: <code>Install-WindowsFeature AD-Domain-Services, DNS, DHCP</code>.</li><li>Domen: <code>Install-ADDSForest</code>; mijozlar: <code>Add-Computer</code> (DNS SRV + Kerberos).</li><li>Boshqaruv: GPO, Server Manager, Windows Admin Center.</li></ul>`,
      async run(ctx) {
        await ctx.view([0, 11, 17], [0, 1, 1], 1.4);
      },
    },
  ],
};
