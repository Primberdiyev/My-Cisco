// 10-amaliy: Foydalanuvchilar va guruhlarni Active Directory orqali boshqarish
// Chapda — AD katalogining 3D ko'rinishi (OU, foydalanuvchi, guruh, a'zolik), o'ngda — haqiqiy tarmoq.

const C = {
  ldap: 0x4aa3ff, krb: 0xffd04a, smb: 0x35e0a1, deny: 0xff5d5d,
  gg: 0x4aa3ff, dl: 0xff9f43, perm: 0xff9f43, member: 0x7fb0ff, deleg: 0x35e0a1,
};
const SH_BUH = '\\\\FS1\\Buh';
const SH_LAB = '\\\\FS1\\Lab';
const PS = 'PS C:\\>';
const DN = 'DC=tatu,DC=local';

// AD katalogi platformasi (chap tomonda)
const PLAT = { x: -9.5, z: 3.5, w: 14, d: 10 };
const OUS = {
  buh: { name: 'Buxgalteriya', x: -14.1, z: 1.2, w: 4.2, d: 3.6, color: 0xffb547 },
  tal: { name: 'Talabalar', x: -9.5, z: 1.2, w: 4.4, d: 3.6, color: 0x35e0a1 },
  oqt: { name: 'O‘qituvchilar', x: -5.0, z: 1.2, w: 3.6, d: 3.6, color: 0x7fb0ff },
  grp: { name: 'Guruhlar', x: -11.3, z: 6.0, w: 9.6, d: 3.4, color: 0xc38bff },
  cmp: { name: 'Kompyuterlar', x: -4.4, z: 6.0, w: 3.0, d: 3.4, color: 0x9aa7b8 },
};
const USERS = {
  akarimov: { name: 'Aziz Karimov', ou: 'buh', slot: 0 },
  nsaidova: { name: 'Nodira Saidova', ou: 'buh', slot: 1 },
  zrahimova: { name: 'Zarina Rahimova', ou: 'buh', slot: 2 },
  btoshev: { name: 'Bekzod Toshev', ou: 'oqt', slot: 0 },
  talaba01: { name: 'Ali Valiyev', ou: 'tal', slot: 0 },
  talaba02: { name: 'Madina Qodirova', ou: 'tal', slot: 1 },
  talaba03: { name: 'Sardor Ergashev', ou: 'tal', slot: 2 },
  talaba04: { name: 'Laylo Usmonova', ou: 'tal', slot: 3 },
};
const GROUPS = {
  GG_Buxgalterlar: { scope: 'Global', x: -14.6, z: 5.0 },
  GG_Talabalar: { scope: 'Global', x: -14.6, z: 7.0 },
  GG_Oqituvchilar: { scope: 'Global', x: -11.6, z: 7.0 },
  DL_Buh_Modify: { scope: 'DomainLocal', x: -8.6, z: 5.0 },
  DL_Lab_Read: { scope: 'DomainLocal', x: -8.6, z: 7.0 },
};
const V_ALL = [[-2.5, 18, 24], [-2.5, 0.5, 1.5]];
const V_CAT = [[-9.5, 9.5, 14.5], [-9.5, 0.6, 3.8]];
const V_GRP = [[-10.5, 8.5, 14], [-10.5, 0.6, 5.2]];
const V_NET = [[7, 8.5, 13.5], [6.5, 0.8, 0.5]];

// ---------- yordamchi 3D obyektlar ----------
function glowMat(T, color, mult = 1.8, opacity = 1) {
  return new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(mult), toneMapped: false, transparent: opacity < 1, opacity });
}

function pop(ctx, obj, dur = 0.45) {
  obj.scale.setScalar(0.001);
  return ctx.tween(dur, (k) => obj.scale.setScalar(Math.max(0.001, k)), ctx.ease.back);
}

/** egri nurli chiziq (a'zolik, ruxsat) — asta-sekin "chiziladi" */
function arc(ctx, a, b, color, lift = 1.0, r = 0.035) {
  const T = ctx.THREE;
  const mid = a.clone().add(b).multiplyScalar(0.5);
  mid.y += lift + a.distanceTo(b) * 0.1;
  const curve = new T.QuadraticBezierCurve3(a.clone(), mid, b.clone());
  const geo = new T.TubeGeometry(curve, 48, r, 6, false);
  const mesh = new T.Mesh(geo, glowMat(T, color, 1.8, 0.9));
  ctx.add(mesh);
  const total = geo.index.count;
  geo.setDrawRange(0, 0);
  return {
    mesh, curve,
    grow: (dur = 0.7) => ctx.tween(dur, (k) => geo.setDrawRange(0, Math.floor((total * k) / 6) * 6)),
    dim: () => { mesh.material.opacity = 0.25; },
  };
}

function buildCatalog(ctx) {
  const T = ctx.THREE;
  const base = new T.Mesh(
    new T.BoxGeometry(PLAT.w, 0.18, PLAT.d),
    new T.MeshStandardMaterial({ color: 0x0f1828, metalness: 0.4, roughness: 0.45, emissive: 0x0a1830, emissiveIntensity: 0.5 })
  );
  base.position.set(PLAT.x, 0.09, PLAT.z);
  base.receiveShadow = true;
  ctx.add(base);
  const edge = new T.LineSegments(new T.EdgesGeometry(base.geometry), new T.LineBasicMaterial({ color: new T.Color(0x4aa3ff).multiplyScalar(2), toneMapped: false }));
  edge.position.copy(base.position);
  ctx.add(edge);
  ctx.label('<b>AD katalogi</b><span class="role">tatu.local — DC1 ichidagi baza</span>', [PLAT.x - PLAT.w / 2 + 1.6, 0.4, PLAT.z + PLAT.d / 2 + 0.5], 'lbl big');
}

function makeOU(ctx, key) {
  const T = ctx.THREE;
  const o = OUS[key];
  const g = new T.Group();
  const slab = new T.Mesh(
    new T.BoxGeometry(o.w, 0.12, o.d),
    new T.MeshStandardMaterial({ color: o.color, transparent: true, opacity: 0.28, roughness: 0.3, metalness: 0.1, emissive: o.color, emissiveIntensity: 0.25 })
  );
  slab.position.y = 0.24;
  g.add(slab);
  const edge = new T.LineSegments(new T.EdgesGeometry(slab.geometry), new T.LineBasicMaterial({ color: new T.Color(o.color).multiplyScalar(2), toneMapped: false }));
  edge.position.copy(slab.position);
  g.add(edge);
  g.position.set(o.x, 0, o.z);
  ctx.add(g);
  let lbl = null;
  if (o.z < 3) {
    // yuqori qatordagi OU nomi — plita ustiga "bo'yalgan" yozuv (CSS yozuvlar bilan to'qnashmaydi)
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 96;
    const c2 = cv.getContext('2d');
    c2.font = '700 52px Inter, system-ui, sans-serif';
    c2.textAlign = 'center'; c2.textBaseline = 'middle';
    c2.fillStyle = '#ffffff';
    c2.fillText('OU ' + o.name, 256, 50);
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const pw = o.w * 0.92, ph = (pw * 96) / 512;
    const plane = new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }));
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(0, 0.31, o.d / 2 - ph / 2 - 0.08);
    g.add(plane);
  } else {
    lbl = ctx.label(`<b>OU ${o.name}</b>`, [o.x, 0.45, o.z + o.d / 2 + 0.25], 'lbl');
  }
  ctx.s.ous[key] = { g, lbl };
  return g;
}

function slotPos(ouKey, slot) {
  const o = OUS[ouKey];
  const cols = Math.max(1, Math.floor((o.w - 0.4) / 1.3));
  const x = o.x - o.w / 2 + 0.85 + (slot % cols) * 1.3;
  const z = o.z - o.d / 2 + 1.0 + Math.floor(slot / cols) * 1.45;
  return [x, z];
}

function makeUser(ctx, login) {
  const T = ctx.THREE;
  const u = USERS[login];
  const color = OUS[u.ou].color;
  const [x, z] = slotPos(u.ou, u.slot);
  const g = new T.Group();
  const mat = new T.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1, emissive: color, emissiveIntensity: 0.25 });
  const body = new T.Mesh(new T.CapsuleGeometry(0.2, 0.42, 6, 14), mat);
  body.position.y = 0.3 + 0.41;
  const head = new T.Mesh(new T.SphereGeometry(0.17, 20, 14), mat);
  head.position.y = 0.3 + 0.82 + 0.2;
  body.castShadow = head.castShadow = true;
  g.add(body, head);
  g.position.set(x, 0, z);
  ctx.add(g);
  const lbl = ctx.label(`<b>${login}</b>`, [x, 1.75 + (u.slot % 2) * 0.55, z], 'lbl');
  const rec = { g, mat, lbl, login, top: new T.Vector3(x, 1.55, z) };
  ctx.s.users[login] = rec;
  return rec;
}

function userState(ctx, login, state) {
  const r = ctx.s.users[login];
  if (!r) return;
  const color = OUS[USERS[login].ou].color;
  if (state === 'disabled') { r.mat.color.set(0x4a515c); r.mat.emissive.set(0x000000); r.lbl.set(`<b>${login}</b><span class="badge" style="--c:#8a96a6">o‘chirilgan</span>`); }
  else if (state === 'locked') { r.lbl.set(`<b>${login}</b><span class="badge" style="--c:#ff5d5d">🔒 qulflangan</span>`); r.mat.emissive.set(0xff3030); r.mat.emissiveIntensity = 0.5; }
  else { r.mat.color.set(color); r.mat.emissive.set(color); r.mat.emissiveIntensity = 0.25; r.lbl.set(`<b>${login}</b>`); }
}

function makeGroup(ctx, name) {
  const T = ctx.THREE;
  const gdef = GROUPS[name];
  const color = gdef.scope === 'Global' ? C.gg : C.dl;
  const g = new T.Group();
  const disc = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.28, 40), new T.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.3, emissive: color, emissiveIntensity: 0.45 }));
  disc.position.y = 0.44;
  const ring = new T.Mesh(new T.TorusGeometry(0.62, 0.025, 8, 48), glowMat(T, color, 2.2));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.44;
  g.add(disc, ring);
  g.position.set(gdef.x, 0, gdef.z);
  ctx.add(g);
  const lbl = ctx.label(`<b>${name}</b><span class="role">${gdef.scope === 'Global' ? 'Global' : 'Domain Local'}</span>`, [gdef.x, 0.95, gdef.z + 0.3], 'lbl');
  const rec = { g, lbl, top: new T.Vector3(gdef.x, 0.62, gdef.z) };
  ctx.s.groups[name] = rec;
  return rec;
}

function makeFolders(ctx) {
  const T = ctx.THREE;
  const fs = ctx.d.FS1.pos;
  const mk = (dx, name) => {
    const g = new T.Group();
    const mat = new T.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.45, emissive: 0x6b4a00, emissiveIntensity: 0.3 });
    const back = new T.Mesh(new T.BoxGeometry(0.8, 0.56, 0.1), mat);
    const tab = new T.Mesh(new T.BoxGeometry(0.32, 0.1, 0.1), mat);
    tab.position.set(-0.22, 0.32, 0);
    g.add(back, tab);
    g.position.set(fs.x + dx, 3.9, fs.z + 0.2);
    ctx.add(g);
    ctx.label(`<b>${name}</b>`, [fs.x + dx * 1.6, 4.55, fs.z + 0.2], 'lbl');
    return { g, pt: new T.Vector3(fs.x + dx, 4.1, fs.z + 0.2) };
  };
  ctx.s.folders = { buh: mk(-0.75, SH_BUH), lab: mk(0.75, SH_LAB) };
}

// tarmoq bo'ylab qisqa yo'llar
const ldap = (ctx, label, sub) => ctx.route(['ADMIN', 'SW1', 'DC1'], { color: C.ldap, label, sub, hopDelay: 0.03 });

function usersTable(ctx) { return ctx.table('users', 'AD foydalanuvchilari', ['Login', 'To‘liq ism', 'OU', 'Holat'], '👤'); }
function groupsTable(ctx) { return ctx.table('groups', 'AD guruhlari', ['Guruh', 'Qamrov', 'A’zolar'], '◎'); }
function addUserRow(ctx, login) {
  const t = usersTable(ctx);
  ctx.s.uRow[login] = t.size;
  t.add([login, USERS[login].name, OUS[USERS[login].ou].name, 'Enabled'], true, 'ok');
}
function setUserRow(ctx, login, status) {
  usersTable(ctx).set(ctx.s.uRow[login], [login, USERS[login].name, OUS[USERS[login].ou].name, status]);
}
function setGroupMembers(ctx, name, members) {
  const t = groupsTable(ctx);
  const i = ctx.s.gRow[name];
  t.set(i, [name, GROUPS[name].scope, members]);
}

async function createUser(ctx, login, wait = true) {
  const r = makeUser(ctx, login);
  addUserRow(ctx, login);
  ctx.d.DC1.pulse(C.ldap, 1.2);
  await pop(ctx, r.g, wait ? 0.45 : 0.25);
  return r;
}

async function member(ctx, fromRec, toName, color = C.member) {
  const to = ctx.s.groups[toName];
  const a = arc(ctx, fromRec.top, to.top, color, 0.6, 0.03);
  ctx.s.arcs.push(a);
  await a.grow(0.6);
  to.g.children[0].material.emissiveIntensity = 0.9;
  return a;
}

export default {
  kind: 'lab',
  num: 10,
  title: 'Foydalanuvchilar va guruhlarni Active Directory orqali boshqarish',
  subtitle: 'OU, foydalanuvchi va guruh yaratish (ADUC va PowerShell), AGDLP, NTFS ruxsatlari, qulflash va vakolat berish',
  tags: ['Active Directory', 'OU', 'AGDLP', 'PowerShell', 'NTFS', 'Kerberos', 'Delegation'],
  intro: {
    goal: 'Tayyor tatu.local domenida xodim va talabalar uchun akkauntlar ochamiz, ularni guruhlarga birlashtiramiz va guruhlar orqali papkalarga ruxsat beramiz — keyin hammasini amalda tekshiramiz.',
    analogy: 'AD — universitetning kadrlar bo‘limi. OU — bo‘limlar bo‘yicha javonlar, foydalanuvchi — xodimning shaxsiy kartochkasi, guruh — “Buxgalterlar” degan ro‘yxat, ruxsat esa xonaga kirish kartasi. Kirish kartasi har bir odamga emas, ro‘yxatga beriladi.',
    learn: ['OU tuzilmasini yaratish va foydalanuvchilarni joylashtirish', 'Foydalanuvchini ADUC oynasi, PowerShell va CSV fayl orqali ochish', 'Guruhlar va AGDLP qoidasi bo‘yicha papkaga ruxsat berish', 'Hisobni o‘chirish, qulfdan chiqarish, parolni tiklash va vakolat berish'],
  },

  setup(ctx) {
    ctx.s.users = {}; ctx.s.groups = {}; ctx.s.ous = {}; ctx.s.arcs = []; ctx.s.uRow = {}; ctx.s.gRow = {};
    ctx.dev('server', 'DC1', [2, -4.5], { ip: '10.0.0.10', role: 'DC · AD DS · DNS' });
    ctx.dev('server', 'FS1', [8, -4.5], { ip: '10.0.0.20', role: 'Fayl server' });
    ctx.dev('switch', 'SW1', [5, 1]);
    ctx.dev('pc', 'PC-Buh', [1.8, 6.8], { ip: '10.0.0.101', role: 'Buxgalteriya' });
    ctx.dev('pc', 'PC-Lab', [8.2, 6.8], { ip: '10.0.0.102', role: 'Lab-301' });
    ctx.dev('laptop', 'ADMIN', [12.5, 2], { ip: '10.0.0.5', role: 'Administrator (RSAT)' });
    ctx.link('DC1', 'SW1');
    ctx.link('FS1', 'SW1');
    ctx.link('PC-Buh', 'SW1');
    ctx.link('PC-Lab', 'SW1');
    ctx.link('ADMIN', 'SW1');
    buildCatalog(ctx);
    makeFolders(ctx);
    ctx.d['PC-Buh'].screen.desktop(['Ctrl+Alt+Del — kirish']);
    ctx.d['PC-Lab'].screen.desktop(['Ctrl+Alt+Del — kirish']);
    ctx.view(...V_ALL);
    ctx.legend([
      { color: '#4aa3ff', text: 'Global guruh / LDAP' }, { color: '#ff9f43', text: 'Domain Local guruh / ruxsat' },
      { color: '#ffd04a', text: 'Kerberos' }, { color: '#35e0a1', text: 'Fayl (SMB) / vakolat' }, { color: '#ff5d5d', text: 'Rad etildi' },
    ]);
  },

  steps: [
    // 1
    {
      title: 'Sahna bilan tanishuv',
      simple: 'Chapdagi ko‘k platforma — DC1 serveri ichidagi “ro‘yxatlar daftari”ni ko‘z bilan ko‘rinadigan qilib chizilgani. O‘ngda — haqiqiy kompyuterlar. Biz chapda nimani o‘zgartirsak, u o‘ngdagi tarmoqda kim nimaga kira olishini belgilaydi.',
      text: `<p>Domen <b>tatu.local</b> allaqachon tayyor (9-amaliy). <b>DC1</b> — domen kontrolleri: AD bazasi (<code>NTDS.dit</code>) shu yerda. <b>FS1</b> — fayl server, unda ikki umumiy papka: <code>${SH_BUH}</code> va <code>${SH_LAB}</code>.</p>
      <p>Chapdagi platforma — AD katalogining <b>vizual ko‘rinishi</b>: OU’lar, foydalanuvchilar, guruhlar va ular orasidagi bog‘lanishlar shu yerda paydo bo‘ladi. Administrator <b>ADMIN</b> noutbukidan ishlaydi.</p>`,
      async run(ctx) {
        const T = ctx.THREE;
        const beam = arc(ctx, ctx.d.DC1.antennaWorld(), new T.Vector3(-3.2, 0.4, 3.5), 0x4aa3ff, 0.8, 0.05);
        await ctx.view(...V_ALL, 1.4);
        ctx.caption('DC1 ichidagi AD bazasi chapdagi platformada ko‘rsatiladi');
        await beam.grow(1.0);
        ctx.d.DC1.badge('NTDS.dit', '#4aa3ff');
        ctx.note('plan', 'Bugungi reja', `<ol style="margin:0;padding-left:18px;line-height:1.7">
          <li>OU tuzilmasi</li><li>Foydalanuvchilar: ADUC, PowerShell, CSV</li><li>Guruhlar va a’zolik (AGDLP)</li>
          <li>Papkalarga NTFS ruxsat</li><li>Kirish va tekshirish</li><li>Xodim ketishi, qulflash, vakolat</li></ol>`, '🗺');
        ctx.caption('Domen tayyor — endi uni “to‘ldiramiz”', 'ok');
      },
    },
    // 2
    {
      title: 'Boshqaruv vositalari: RSAT va PowerShell',
      simple: 'Administrator serverning oldiga borib o‘tirmaydi — o‘z noutbukidan masofadan boshqaradi. Hozir ekranda noutbuk DC1 ga “Domen haqida ma’lumot ber” deb so‘rov yuboryapti (LDAP) va javob olyapti.',
      text: `<p>AD’ni boshqarish uchun <b>RSAT</b> (Remote Server Administration Tools) o‘rnatiladi. Asosiy vositalar:</p>
      <ul><li><b>ADUC</b> — <code>dsa.msc</code>: foydalanuvchi, guruh, OU bilan grafik ishlash;</li><li><b>ADAC</b> — <code>dsac.exe</code>: yangi interfeys, PowerShell tarixini ko‘rsatadi;</li><li><b>PowerShell</b> — <code>ActiveDirectory</code> moduli: ko‘p obyekt bilan tez ishlash.</li></ul>
      <p>Ularning barchasi DC1 bilan <b>LDAP</b> (port 389) orqali gaplashadi.</p>`,
      async run(ctx) {
        const term = ctx.term('ps', 'ADMIN — PowerShell (RSAT)');
        await ctx.view(...V_NET, 1.2);
        await term.cmd(PS, 'Import-Module ActiveDirectory', '', 'RSAT moduli');
        await ldap(ctx, 'LDAP', 'port 389');
        await ctx.route(['DC1', 'SW1', 'ADMIN'], { color: C.smb, label: 'javob', hopDelay: 0.03 });
        await term.cmd(PS, 'Get-ADDomain | Select-Object Name, DNSRoot, PDCEmulator', 'Name  DNSRoot     PDCEmulator\n----  -------     -----------\nTATU  tatu.local  DC1.tatu.local');
        ctx.d.ADMIN.badge('RSAT', '#4aa3ff');
        ctx.caption('Administrator DC1 ga ulandi', 'ok');
      },
    },
    // 3
    {
      title: 'OU tuzilmasini yaratish',
      simple: 'Avval “javonlar”ni qo‘yamiz: Buxgalteriya, Talabalar, O‘qituvchilar, Guruhlar, Kompyuterlar. Hozir ekranda har bir buyruqdan keyin platformada yangi rangli “xona” paydo bo‘lyapti.',
      text: `<p><b>OU</b> (Organizational Unit) — AD ichidagi papka. Unga foydalanuvchi, guruh va kompyuterlar joylanadi; keyin OU’ga <b>Group Policy</b> bog‘lanadi va <b>vakolat</b> beriladi.</p>
      <p>Har bir obyektning to‘liq manzili — <b>DN</b> (Distinguished Name), masalan <code>OU=Talabalar,${DN}</code>. Yangi OU tasodifan o‘chirilishdan himoyalangan holda yaratiladi.</p>`,
      async run(ctx) {
        const term = ctx.term('ps', 'ADMIN — PowerShell (RSAT)');
        const t = ctx.table('ous', 'OU ro‘yxati (DN)', ['OU', 'Distinguished Name'], '🗂');
        await ctx.view(...V_CAT, 1.3);
        let first = true;
        for (const key of ['buh', 'tal', 'oqt', 'grp', 'cmp']) {
          const n = OUS[key].name.replace('‘', '');
          await term.cmd(PS, `New-ADOrganizationalUnit -Name "${n}" -Path "${DN}"`, '');
          if (first) { await ldap(ctx, 'LDAP add', 'OU'); first = false; }
          const g = makeOU(ctx, key);
          t.add([OUS[key].name, `OU=${n},${DN}`]);
          await pop(ctx, g, 0.4);
        }
        // kompyuter akkauntlari
        const T = ctx.THREE;
        for (const [i, n] of ['PC-BUH', 'PC-LAB'].entries()) {
          const o = OUS.cmp;
          const m = new T.Mesh(new T.BoxGeometry(0.7, 0.45, 0.08), new T.MeshStandardMaterial({ color: 0x2a3340, emissive: 0x4aa3ff, emissiveIntensity: 0.35 }));
          m.position.set(o.x, 0.62, o.z - 0.8 + i * 1.4);
          ctx.add(m);
          ctx.label(n, [o.x, 1.1, o.z - 0.8 + i * 1.4], 'lbl');
        }
        ctx.caption('5 ta OU tayyor; domenga qo‘shilgan kompyuterlar Kompyuterlar OU’sida', 'ok');
      },
    },
    // 4
    {
      title: 'Foydalanuvchi yaratish: ADUC oynasi',
      simple: 'Bu Windows’dagi oddiy forma to‘ldirish: ism, familiya, login. Hozir o‘ngdagi forma to‘lib bormoqda, oxirida Buxgalteriya “xonasi”da birinchi odamcha — akarimov paydo bo‘ladi.',
      text: `<p>ADUC’da <b>Buxgalteriya</b> OU’si ustida o‘ng tugma → <b>New → User</b>. Forma ikki sahifadan iborat:</p>
      <ul><li>ism, familiya, <b>UPN</b> login (<code>akarimov@tatu.local</code>) va eski uslubdagi login (<code>TATU\\akarimov</code>);</li>
      <li>vaqtinchalik parol va <b>User must change password at next logon</b> belgisi — foydalanuvchi birinchi kirishda parolni o‘zi almashtiradi.</li></ul>`,
      async run(ctx) {
        await ctx.view(...V_CAT, 1.2);
        const el = ctx.note('form', 'ADUC — New Object - User', `<div class="form">
          <label>First name<input id="f-fn" readonly></label>
          <label>Last name<input id="f-ln" readonly></label>
          <label>User logon name (UPN)<input id="f-upn" readonly></label>
          <label>Pre-Windows 2000 logon<input id="f-sam" readonly></label>
          <label>Password<input id="f-pw" readonly></label>
          <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="f-c1" disabled> User must change password at next logon</label>
          <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="f-c2" disabled> Account is disabled</label>
          </div>`, '👤');
        const fill = async (id, v) => {
          const inp = el.querySelector('#' + id);
          await ctx.tween(Math.min(0.9, 0.05 * v.length + 0.2), (k) => { if (inp) inp.value = v.slice(0, Math.round(k * v.length)); }, (k) => k);
        };
        await fill('f-fn', 'Aziz');
        await fill('f-ln', 'Karimov');
        await fill('f-upn', 'akarimov@tatu.local');
        await fill('f-sam', 'TATU\\akarimov');
        await fill('f-pw', '••••••••••');
        const c1 = el.querySelector('#f-c1');
        if (c1) c1.checked = true;
        await ctx.wait(0.3);
        ctx.caption('OK → ADUC DC1 ga LDAP orqali yangi obyekt yozadi');
        await ldap(ctx, 'LDAP add', 'user');
        await ctx.view(...V_CAT, 0.8);
        await createUser(ctx, 'akarimov');
        ctx.caption('akarimov — Buxgalteriya OU’sida', 'ok');
      },
    },
    // 5
    {
      title: 'PowerShell bilan: New-ADUser',
      simple: 'Formani bir necha marta to‘ldirish o‘rniga bitta buyruq yozamiz — u xuddi shu formani bir zumda to‘ldiradi. Hozir ekranda ikki buyruq bilan ikki odamcha paydo bo‘lyapti.',
      text: `<p><code>New-ADUser</code> — formadagi har bir maydon uchun parametr bor: <code>-Name</code>, <code>-SamAccountName</code>, <code>-UserPrincipalName</code>, <code>-Path</code> (qaysi OU), <code>-AccountPassword</code>, <code>-Enabled</code>.</p>
      <p>Parol PowerShell’da ochiq matn emas, <b>SecureString</b> sifatida beriladi. <code>-ChangePasswordAtLogon $true</code> — birinchi kirishda almashtirish talabi.</p>`,
      async run(ctx) {
        const term = ctx.term('ps', 'ADMIN — PowerShell (RSAT)');
        await ctx.view(...V_CAT, 1.0);
        await term.cmd(PS, '$pw = Read-Host -AsSecureString "Vaqtinchalik parol"', 'Vaqtinchalik parol: **********');
        await term.cmd(PS, `New-ADUser -Name "Nodira Saidova" -SamAccountName nsaidova -UserPrincipalName nsaidova@tatu.local -Path "OU=Buxgalteriya,${DN}" -AccountPassword $pw -ChangePasswordAtLogon $true -Enabled $true`, '');
        await ldap(ctx, 'LDAP add', 'nsaidova');
        await createUser(ctx, 'nsaidova');
        await term.cmd(PS, `New-ADUser -Name "Bekzod Toshev" -SamAccountName btoshev -UserPrincipalName btoshev@tatu.local -Path "OU=Oqituvchilar,${DN}" -AccountPassword $pw -ChangePasswordAtLogon $true -Enabled $true`, '');
        await ldap(ctx, 'LDAP add', 'btoshev');
        await createUser(ctx, 'btoshev');
        await term.cmd(PS, 'Get-ADUser nsaidova | Select-Object Name, Enabled, DistinguishedName', `Name           Enabled DistinguishedName\n----           ------- -----------------\nNodira Saidova    True CN=Nodira Saidova,OU=Buxgalteriya,${DN}`);
        ctx.caption('2 ta foydalanuvchi buyruq orqali yaratildi', 'ok');
      },
    },
    // 6
    {
      title: 'CSV fayldan ommaviy import',
      simple: 'Yangi o‘quv yilida 100 ta talaba keladi — ularni bittalab kiritish soatlab vaqt oladi. Excel’da ro‘yxat tayyorlab, bitta buyruq bilan hammasini yaratamiz. Hozir Talabalar xonasida odamchalar birin-ketin paydo bo‘lyapti.',
      text: `<p>Ro‘yxat <b>CSV</b> faylda tayyorlanadi (Excel → Save As → CSV). <code>Import-Csv</code> har bir qatorni obyektga aylantiradi, <code>ForEach-Object</code> esa har biri uchun <code>New-ADUser</code> ni chaqiradi; <code>$_</code> — joriy qator.</p>
      <p>Real hayotda parol faylda saqlanmaydi: tasodifiy yaratiladi va talabaga alohida beriladi.</p>`,
      async run(ctx) {
        const term = ctx.term('ps', 'ADMIN — PowerShell (RSAT)');
        const studs = ['talaba01', 'talaba02', 'talaba03', 'talaba04'];
        ctx.note('csv', 'talabalar.csv', `<table style="width:100%;font:12px var(--mono);border-collapse:collapse">
          <tr><th style="text-align:left">Ism</th><th style="text-align:left">Familiya</th><th style="text-align:left">Login</th></tr>
          ${studs.map((s) => `<tr><td>${USERS[s].name.split(' ')[0]}</td><td>${USERS[s].name.split(' ')[1]}</td><td>${s}</td></tr>`).join('')}
          </table><p style="margin-top:8px;font-size:12px">… va yana 96 qator</p>`, '▤');
        await ctx.view(...V_CAT, 1.0);
        await term.cmd(PS, `Import-Csv .\\talabalar.csv | ForEach-Object { New-ADUser -Name "$($_.Ism) $($_.Familiya)" -SamAccountName $_.Login -UserPrincipalName "$($_.Login)@tatu.local" -Path "OU=Talabalar,${DN}" -AccountPassword $pw -ChangePasswordAtLogon $true -Enabled $true }`, '');
        await ldap(ctx, 'LDAP add ×4', 'Talabalar');
        let n = 0;
        for (const s of studs) {
          n++;
          ctx.caption(`Yaratildi: <b>${n} / ${studs.length}</b> — ${s}`);
          await createUser(ctx, s, false);
        }
        await term.cmd(PS, `(Get-ADUser -Filter * -SearchBase "OU=Talabalar,${DN}").Count`, '4');
        ctx.caption('Bitta buyruq — butun ro‘yxat', 'ok');
      },
    },
    // 7
    {
      title: 'Guruhlar yaratish: Global va Domain Local',
      simple: 'Endi “ro‘yxatlar” tuzamiz. Ko‘k disklar — “kimlar” ro‘yxati (masalan, Buxgalterlar). To‘q sariq disklar — “nimaga ruxsat” ro‘yxati (masalan, Buxgalteriya papkasini o‘zgartirish). Hozir Guruhlar xonasida 5 ta disk paydo bo‘lyapti.',
      text: `<p>Ikki xil vazifadagi <b>Security</b> guruhlarni yaratamiz:</p>
      <ul><li><b>Global</b> (<code>GG_</code>) — odamlarni <b>lavozim yoki bo‘lim</b> bo‘yicha birlashtiradi: GG_Buxgalterlar, GG_Talabalar, GG_Oqituvchilar;</li>
      <li><b>Domain Local</b> (<code>DL_</code>) — <b>resursga kirish turini</b> bildiradi: DL_Buh_Modify, DL_Lab_Read.</li></ul>
      <p>Nomdagi qo‘shimcha guruh vazifasini bir qarashda ko‘rsatadi.</p>`,
      async run(ctx) {
        const term = ctx.term('ps', 'ADMIN — PowerShell (RSAT)');
        const t = groupsTable(ctx);
        await ctx.view(...V_GRP, 1.2);
        for (const name of Object.keys(GROUPS)) {
          const scope = GROUPS[name].scope;
          await term.cmd(PS, `New-ADGroup -Name ${name} -GroupScope ${scope} -GroupCategory Security -Path "OU=Guruhlar,${DN}"`, '');
          if (name === 'GG_Buxgalterlar') await ldap(ctx, 'LDAP add', 'group');
          const r = makeGroup(ctx, name);
          ctx.s.gRow[name] = t.size;
          t.add([name, scope, '—']);
          await pop(ctx, r.g, 0.35);
        }
        ctx.caption('3 ta Global (ko‘k) va 2 ta Domain Local (to‘q sariq) guruh', 'ok');
      },
    },
    // 8
    {
      title: 'A’zolik: foydalanuvchilarni Global guruhga qo‘shish',
      simple: 'Har bir odamchani o‘z ro‘yxatiga ulaymiz. Hozir ekranda odamchalardan ko‘k disklarga nurli chiziqlar tortilyapti — bu “a’zo bo‘ldi” degani.',
      text: `<p>Foydalanuvchilar o‘z <b>lavozimi</b> bo‘yicha Global guruhga qo‘shiladi (AGDLP’ning <b>A → G</b> qismi). ADUC’da: guruh → <b>Members → Add</b>, yoki PowerShell’da <code>Add-ADGroupMember</code>.</p>
      <p>Foydalanuvchining qaysi guruhlarga a’zoligini <b>Member Of</b> yorlig‘ida yoki <code>Get-ADPrincipalGroupMembership</code> bilan ko‘rish mumkin.</p>`,
      async run(ctx) {
        const term = ctx.term('ps', 'ADMIN — PowerShell (RSAT)');
        await ctx.view(...V_CAT, 1.0);
        const plan = [
          ['GG_Buxgalterlar', ['akarimov', 'nsaidova']],
          ['GG_Talabalar', ['talaba01', 'talaba02', 'talaba03', 'talaba04']],
          ['GG_Oqituvchilar', ['btoshev']],
        ];
        for (const [g, ms] of plan) {
          await term.cmd(PS, `Add-ADGroupMember -Identity ${g} -Members ${ms.join(',')}`, '');
          if (g === 'GG_Buxgalterlar') await ldap(ctx, 'LDAP modify', 'member');
          for (const m of ms) await member(ctx, ctx.s.users[m], g);
          setGroupMembers(ctx, g, ms.join(', '));
        }
        await term.cmd(PS, 'Get-ADPrincipalGroupMembership akarimov | Select-Object Name', 'Name\n----\nDomain Users\nGG_Buxgalterlar');
        ctx.caption('Har bir foydalanuvchi o‘z lavozimi guruhida', 'ok');
      },
    },
    // 9
    {
      title: 'Guruh ichida guruh: Global → Domain Local (AGDLP)',
      simple: 'Endi butun “Buxgalterlar” ro‘yxatini “Buxgalteriya papkasini o‘zgartira oladiganlar” ro‘yxatiga qo‘shamiz. Hozir ko‘k diskdan to‘q sariq diskka chiziq tortilyapti — bitta harakat bilan hamma buxgalterlar ruxsat ro‘yxatiga kirdi.',
      text: `<p><b>AGDLP</b>: <b>A</b>ccounts → <b>G</b>lobal → <b>D</b>omain <b>L</b>ocal → <b>P</b>ermissions.</p>
      <ul><li>GG_Buxgalterlar → <b>DL_Buh_Modify</b></li><li>GG_Talabalar → <b>DL_Lab_Read</b></li></ul>
      <p>Natija: ruxsat <b>hech qachon to‘g‘ridan-to‘g‘ri foydalanuvchiga</b> berilmaydi. Odam o‘zgarsa — faqat Global guruh a’zoligi o‘zgaradi; resurs o‘zgarsa — faqat Domain Local guruh.</p>`,
      async run(ctx) {
        const term = ctx.term('ps', 'ADMIN — PowerShell (RSAT)');
        await ctx.view(...V_GRP, 1.0);
        ctx.note('agdlp', 'AGDLP zanjiri', `<div class="kv">
          <span>A</span><span>akarimov, nsaidova</span><span>G</span><span>GG_Buxgalterlar</span>
          <span>DL</span><span>DL_Buh_Modify</span><span>P</span><span>${SH_BUH} → Modify</span></div>`, '⛓');
        await term.cmd(PS, 'Add-ADGroupMember -Identity DL_Buh_Modify -Members GG_Buxgalterlar', '');
        await ldap(ctx, 'LDAP modify', 'nesting');
        await member(ctx, ctx.s.groups.GG_Buxgalterlar, 'DL_Buh_Modify', C.dl);
        setGroupMembers(ctx, 'DL_Buh_Modify', 'GG_Buxgalterlar');
        await term.cmd(PS, 'Add-ADGroupMember -Identity DL_Lab_Read -Members GG_Talabalar', '');
        await member(ctx, ctx.s.groups.GG_Talabalar, 'DL_Lab_Read', C.dl);
        setGroupMembers(ctx, 'DL_Lab_Read', 'GG_Talabalar');
        ctx.caption('Zanjir tayyor: odam → lavozim guruhi → ruxsat guruhi', 'ok');
      },
    },
    // 10
    {
      title: 'Papkaga ruxsat berish (NTFS)',
      simple: 'Endi FS1 serveridagi papkalarga “eshik kartasi” beramiz — lekin odamlarga emas, to‘q sariq ro‘yxatlarga. Hozir ekranda to‘q sariq disklardan FS1 ustidagi sariq papkalarga uzun chiziqlar tortilyapti.',
      text: `<p>FS1 da papkalar tarmoqqa <b>Share</b> sifatida ochiladi, kirish esa <b>NTFS ruxsatlari</b> bilan cheklanadi:</p>
      <ul><li><code>${SH_BUH}</code> → DL_Buh_Modify: <b>Modify</b> (o‘qish, yozish, o‘chirish)</li>
      <li><code>${SH_LAB}</code> → DL_Lab_Read: <b>Read &amp; Execute</b> (faqat o‘qish)</li></ul>
      <p><code>icacls</code> dagi <code>(OI)(CI)</code> — ruxsat ichki papka va fayllarga ham meros bo‘lib o‘tadi.</p>`,
      async run(ctx) {
        const fs = ctx.term('fs', 'FS1 — PowerShell');
        const acl = ctx.table('acl', 'FS1 — NTFS ruxsatlari', ['Papka', 'Guruh', 'Ruxsat'], '🔐');
        await ctx.view(...V_ALL, 1.2);
        await fs.cmd('PS D:\\>', 'New-SmbShare -Name Buh -Path D:\\Shares\\Buh -FullAccess "TATU\\Domain Users"', 'Name  ScopeName  Path            \n----  ---------  ----            \nBuh   *          D:\\Shares\\Buh', 'share — eshik');
        await fs.cmd('PS D:\\>', 'icacls D:\\Shares\\Buh /grant "TATU\\DL_Buh_Modify:(OI)(CI)M"', 'processed file: D:\\Shares\\Buh\nSuccessfully processed 1 files', 'NTFS — qulf');
        const a1 = arc(ctx, ctx.s.groups.DL_Buh_Modify.top, ctx.s.folders.buh.pt, C.perm, 2.0, 0.045);
        ctx.s.permBuh = a1;
        await a1.grow(1.2);
        acl.add([SH_BUH, 'DL_Buh_Modify', 'Modify']);
        await fs.cmd('PS D:\\>', 'icacls D:\\Shares\\Lab /grant "TATU\\DL_Lab_Read:(OI)(CI)RX"', 'processed file: D:\\Shares\\Lab\nSuccessfully processed 1 files');
        const a2 = arc(ctx, ctx.s.groups.DL_Lab_Read.top, ctx.s.folders.lab.pt, C.perm, 2.4, 0.045);
        ctx.s.permLab = a2;
        await a2.grow(1.2);
        acl.add([SH_LAB, 'DL_Lab_Read', 'Read & Execute']);
        ctx.d.FS1.badge('NTFS ACL', '#ff9f43');
        ctx.caption('Ruxsatlar faqat Domain Local guruhlarga berildi', 'ok');
      },
    },
    // 11
    {
      title: 'Tizimga kirish: Kerberos va kirish tokeni',
      simple: 'akarimov ishga keldi va kompyuterga kirdi. DC1 uni tekshirib, “chipta” beradi — unda u qaysi ro‘yxatlarda borligi yozilgan. Hozir ekranda chipta chiziqlar bo‘ylab odamcha → ro‘yxat → ruxsat → papka yo‘lidan o‘tyapti va papka ochiladi.',
      text: `<p><b>akarimov</b> PC-Buh’da login qiladi. Kompyuter DC1 ga <b>Kerberos AS-REQ</b> yuboradi, DC1 parolni tekshirib <b>TGT</b> (chipta) beradi.</p>
      <p>Kirishda Windows <b>kirish tokeni</b> (access token) yaratadi: foydalanuvchi SID’i va barcha guruhlari, ichma-ich guruhlar ham. FS1 papka ACL’ini shu token bilan solishtiradi: tokenda <b>DL_Buh_Modify</b> bor → ruxsat.</p>`,
      async run(ctx) {
        const pc = ctx.d['PC-Buh'];
        await ctx.view([3, 8.5, 15], [2.5, 0.8, 1.5], 1.2);
        pc.screen.desktop(['TATU\\akarimov', '••••••••']);
        ctx.caption('Kerberos: “Men akarimov, parolim shu” → DC1');
        await ctx.route(['PC-Buh', 'SW1', 'DC1'], { color: C.krb, label: 'AS-REQ', sub: 'akarimov', hopDelay: 0.03 });
        await ctx.route(['DC1', 'SW1', 'PC-Buh'], { color: C.krb, label: 'TGT ✓', shape: 'key', hopDelay: 0.03 });
        pc.set({ role: 'TATU\\akarimov' });
        pc.screen.desktop(['Xush kelibsiz,', 'Aziz Karimov']);
        ctx.note('token', 'akarimov — kirish tokeni (whoami /groups)', `<div class="kv">
          <span>User</span><span>TATU\\akarimov</span>
          <span>Group</span><span>TATU\\Domain Users</span>
          <span>Group</span><span>TATU\\GG_Buxgalterlar</span>
          <span>Group</span><span><b style="color:#ff9f43">TATU\\DL_Buh_Modify</b></span></div>`, '🎫');
        // tokenning mantiqiy yo'li: odam → GG → DL → papka
        await ctx.view(...V_ALL, 1.0);
        ctx.caption('Token ichidagi guruhlar: akarimov → GG_Buxgalterlar → DL_Buh_Modify → papka');
        const T = ctx.THREE;
        const tok = ctx.packet({ color: C.krb, label: 'token', shape: 'key' });
        const u = ctx.s.users.akarimov, gg = ctx.s.groups.GG_Buxgalterlar, dl = ctx.s.groups.DL_Buh_Modify;
        const seg = (a, b, lift) => { const m = a.clone().add(b).multiplyScalar(0.5); m.y += lift + a.distanceTo(b) * 0.1; return new T.QuadraticBezierCurve3(a, m, b); };
        await tok.along(seg(u.top, gg.top, 0.6), false, 0.8);
        await tok.along(seg(gg.top, dl.top, 0.6), false, 0.8);
        await tok.along(seg(dl.top, ctx.s.folders.buh.pt, 2.0), false, 1.4);
        tok.remove();
        await ctx.view([5, 8.5, 14], [5, 0.8, 0], 1.0);
        ctx.caption(`SMB: ${SH_BUH} ni ochish`);
        await ctx.route(['PC-Buh', 'SW1', 'FS1'], { color: C.smb, label: 'SMB', sub: SH_BUH, hopDelay: 0.03 });
        await ctx.route(['FS1', 'SW1', 'PC-Buh'], { color: C.smb, label: 'Modify ✓', hopDelay: 0.03 });
        pc.screen.term(['C:\\> dir ' + SH_BUH, 'hisobot_2026.xlsx', 'oylik.docx', 'C:\\> echo test > ' + SH_BUH + '\\t.txt', 'OK — yozildi']);
        ctx.caption('akarimov papkani ochdi va fayl yoza oladi', 'ok');
      },
    },
    // 12
    {
      title: 'Ruxsat yo‘q: talaba Buxgalteriya papkasiga',
      simple: 'Talaba Ali buxgalteriya papkasini ochmoqchi — uning chiptasida “Buxgalteriya” ro‘yxati yo‘q, shuning uchun eshik ochilmaydi (qizil portlash). Lab papkasini esa o‘qiy oladi, lekin unga yoza olmaydi.',
      text: `<p><b>talaba01</b> PC-Lab’da kiradi. Uning tokenida: Domain Users, GG_Talabalar, <b>DL_Lab_Read</b>.</p>
      <ul><li><code>${SH_BUH}</code> — ACL’da uning birorta guruhi yo‘q → <b>Access is denied</b>;</li>
      <li><code>${SH_LAB}</code> — o‘qish mumkin; yozish urinishida → <b>rad etiladi</b> (faqat Read &amp; Execute).</li></ul>`,
      async run(ctx) {
        const pc = ctx.d['PC-Lab'];
        await ctx.view([7, 8.5, 14.5], [6.5, 0.8, 0.5], 1.2);
        await ctx.route(['PC-Lab', 'SW1', 'DC1'], { color: C.krb, label: 'AS-REQ', sub: 'talaba01', hopDelay: 0.03 });
        await ctx.route(['DC1', 'SW1', 'PC-Lab'], { color: C.krb, label: 'TGT ✓', shape: 'key', hopDelay: 0.03 });
        pc.set({ role: 'TATU\\talaba01' });
        ctx.caption(`talaba01 → ${SH_BUH}`);
        await ctx.route(['PC-Lab', 'SW1', 'FS1'], { color: C.deny, label: 'SMB', sub: SH_BUH, drop: true, hopDelay: 0.03 });
        pc.screen.term(['C:\\> dir ' + SH_BUH, '! Access is denied.']);
        ctx.caption('Rad etildi: tokenda DL_Buh_Modify yo‘q', 'bad');
        await ctx.wait(1.0);
        ctx.caption(`talaba01 → ${SH_LAB} (o‘qish)`);
        await ctx.route(['PC-Lab', 'SW1', 'FS1'], { color: C.smb, label: 'SMB read', sub: SH_LAB, hopDelay: 0.03 });
        await ctx.route(['FS1', 'SW1', 'PC-Lab'], { color: C.smb, label: 'Read ✓', hopDelay: 0.03 });
        ctx.caption(`talaba01 → ${SH_LAB} (yozish)`);
        await ctx.route(['PC-Lab', 'SW1', 'FS1'], { color: C.deny, label: 'SMB write', drop: true, hopDelay: 0.03 });
        pc.screen.term(['C:\\> dir ' + SH_LAB, 'topshiriq_1.pdf', 'C:\\> copy x.txt ' + SH_LAB, '! Access is denied.']);
        ctx.caption('Lab papkasi: o‘qish ✓, yozish ✕ — aynan berilgan ruxsat', 'ok');
      },
    },
    // 13
    {
      title: 'Yangi xodim keldi, eski xodim ketdi',
      simple: 'AGDLP’ning foydasi shu yerda ko‘rinadi: yangi buxgalter Zarinani faqat “Buxgalterlar” ro‘yxatiga qo‘shamiz — papka sozlamalariga umuman tegmaymiz, lekin u darhol kira oladi. Ketgan Nodira esa kulrang bo‘lib qoladi — uning akkaunti o‘chirildi va u kira olmaydi.',
      text: `<p><b>Yangi xodim</b> — zrahimova: yaratiladi va <b>faqat GG_Buxgalterlar</b>’ga qo‘shiladi. Papka ruxsatlari o‘zgarmaydi, lekin u darhol <code>${SH_BUH}</code> ga kira oladi.</p>
      <p><b>Ketgan xodim</b> — nsaidova: avval <code>Disable-ADAccount</code> (bloklash), fayllari va ruxsatlari tekshirilgach, odatda 30 kundan keyin o‘chiriladi. O‘chirilgan akkaunt bilan kirish urinishi DC’da rad etiladi.</p>`,
      async run(ctx) {
        const term = ctx.term('ps', 'ADMIN — PowerShell (RSAT)');
        await ctx.view(...V_CAT, 1.1);
        await term.cmd(PS, `New-ADUser -Name "Zarina Rahimova" -SamAccountName zrahimova -Path "OU=Buxgalteriya,${DN}" -AccountPassword $pw -Enabled $true`, '');
        await ldap(ctx, 'LDAP add', 'zrahimova');
        await createUser(ctx, 'zrahimova');
        await term.cmd(PS, 'Add-ADGroupMember -Identity GG_Buxgalterlar -Members zrahimova', '', 'papkaga tegilmadi!');
        await member(ctx, ctx.s.users.zrahimova, 'GG_Buxgalterlar');
        setGroupMembers(ctx, 'GG_Buxgalterlar', 'akarimov, nsaidova, zrahimova');
        ctx.caption('zrahimova ham endi Buxgalteriya papkasiga kira oladi', 'ok');
        await ctx.wait(1.0);
        await term.cmd(PS, 'Disable-ADAccount -Identity nsaidova', '', 'ishdan ketdi');
        await ldap(ctx, 'LDAP modify', 'disable');
        userState(ctx, 'nsaidova', 'disabled');
        setUserRow(ctx, 'nsaidova', 'Disabled');
        await ctx.view([3, 8.5, 15], [2.5, 0.8, 1.5], 1.0);
        ctx.caption('nsaidova kirishga urinadi…');
        await ctx.route(['PC-Buh', 'SW1', 'DC1'], { color: C.deny, label: 'AS-REQ', sub: 'nsaidova', drop: true, hopDelay: 0.03 });
        ctx.d['PC-Buh'].screen.term(['TATU\\nsaidova', '! Your account has been disabled.', '! Please see your system administrator.']);
        ctx.caption('Akkaunt o‘chirilgan — DC1 kirishga ruxsat bermadi', 'bad');
      },
    },
    // 14
    {
      title: 'Hisob qulflanishi va parolni tiklash',
      simple: 'Madina parolini unutib, 5 marta xato kiritdi — tizim “o‘g‘ri parolni taxmin qilyapti” deb o‘ylab, akkauntni qulflab qo‘ydi. Hozir ekranda 5 ta qizil urinish, keyin administrator qulfni ochib, yangi vaqtinchalik parol beradi.',
      text: `<p>Parol siyosatida: <b>5 ta xato</b> urinishdan keyin hisob <b>15 daqiqaga</b> qulflanadi (taxmin qilish hujumidan himoya). DC jurnalida <b>4740</b> hodisasi yoziladi.</p>
      <p>Administrator: <code>Search-ADAccount -LockedOut</code> bilan topadi, <code>Unlock-ADAccount</code> bilan ochadi, <code>Set-ADAccountPassword -Reset</code> bilan vaqtinchalik parol beradi va keyingi kirishda almashtirishni talab qiladi.</p>`,
      async run(ctx) {
        const term = ctx.term('ps', 'ADMIN — PowerShell (RSAT)');
        const pc = ctx.d['PC-Lab'];
        await ctx.view([6, 8.5, 14.5], [5.5, 0.8, 0.5], 1.1);
        const lines = ['TATU\\talaba02'];
        for (let i = 1; i <= 5; i++) {
          ctx.caption(`Xato parol: <b>${i} / 5</b>`, 'warn');
          await ctx.route(['PC-Lab', 'SW1', 'DC1'], { color: C.deny, label: `xato ${i}`, drop: true, hopDelay: 0.02, dur: 0.5 });
          lines.push(`! The user name or password is incorrect. (${i})`);
          pc.screen.term(lines.slice(-6));
        }
        lines.push('! The referenced account is currently locked out.');
        pc.screen.term(lines.slice(-6));
        await ctx.view(...V_CAT, 0.9);
        userState(ctx, 'talaba02', 'locked');
        setUserRow(ctx, 'talaba02', 'Qulflangan');
        ctx.d.DC1.badge('Event 4740', '#ff5d5d');
        ctx.caption('talaba02 qulflandi (Event ID 4740)', 'bad');
        await ctx.wait(0.8);
        await term.cmd(PS, 'Search-ADAccount -LockedOut | Select-Object SamAccountName', 'SamAccountName\n--------------\ntalaba02');
        await term.cmd(PS, 'Unlock-ADAccount -Identity talaba02', '');
        await term.cmd(PS, 'Set-ADAccountPassword -Identity talaba02 -Reset -NewPassword (Read-Host -AsSecureString)', '**********');
        await term.cmd(PS, 'Set-ADUser -Identity talaba02 -ChangePasswordAtLogon $true', '');
        await ldap(ctx, 'LDAP modify', 'unlock');
        userState(ctx, 'talaba02', 'ok');
        setUserRow(ctx, 'talaba02', 'Enabled');
        ctx.d.DC1.clearBadges();
        ctx.d.DC1.badge('NTDS.dit', '#4aa3ff');
        ctx.caption('Qulf ochildi; birinchi kirishda yangi parol so‘raladi', 'ok');
      },
    },
    // 15
    {
      title: 'Vakolat berish (Delegate Control)',
      simple: 'Talabalar har kuni parol unutadi — har safar bosh administratorni chaqirish noqulay. O‘qituvchilarga faqat Talabalar xonasida parolni tiklash huquqini beramiz. Hozir yashil chiziq o‘qituvchilar ro‘yxatidan Talabalar xonasiga tortilyapti: o‘qituvchi talabaga yordam bera oladi, lekin buxgalterga — yo‘q.',
      text: `<p>ADUC’da <b>Talabalar</b> OU → o‘ng tugma → <b>Delegate Control…</b> → guruh: <b>GG_Oqituvchilar</b> → vazifa: <i>Reset user passwords and force password change at next logon</i>.</p>
      <p>Bu <b>eng kam imtiyoz</b> tamoyili: o‘qituvchi administrator bo‘lmaydi, faqat bitta OU’da bitta ishni bajaradi. Boshqa OU’larda uning buyrug‘i rad etiladi.</p>`,
      async run(ctx) {
        const T = ctx.THREE;
        await ctx.view(...V_CAT, 1.1);
        ctx.note('deleg', 'Delegation of Control Wizard', `<div class="kv">
          <span>OU</span><span>Talabalar</span><span>Kimga</span><span>TATU\\GG_Oqituvchilar</span>
          <span>Vazifa</span><span>Reset user passwords and force password change</span></div>`, '🛂');
        await ldap(ctx, 'LDAP modify', 'ACL (OU)');
        const o = OUS.tal;
        const d = arc(ctx, ctx.s.groups.GG_Oqituvchilar.top, new T.Vector3(o.x + 1.6, 0.4, o.z + 1.4), C.deleg, 1.2, 0.045);
        await d.grow(1.0);
        ctx.s.users.btoshev && ctx.label('<span class="badge" style="--c:#35e0a1">parol tiklash</span>', [o.x + 1.6, 1.0, o.z + 1.4], 'lbl plain');
        ctx.caption('GG_Oqituvchilar → OU Talabalar: “parolni tiklash” huquqi', 'ok');
        await ctx.wait(0.8);
        await ctx.view([4, 9, 15], [4, 0.8, 1], 1.0);
        const pc = ctx.d['PC-Lab'];
        pc.set({ role: 'TATU\\btoshev' });
        ctx.caption('btoshev: talaba03 parolini tiklaydi');
        await ctx.route(['PC-Lab', 'SW1', 'DC1'], { color: C.deleg, label: 'Reset', sub: 'talaba03', hopDelay: 0.03 });
        await ctx.route(['DC1', 'SW1', 'PC-Lab'], { color: C.deleg, label: 'OK ✓', hopDelay: 0.03 });
        ctx.caption('btoshev: akarimov (Buxgalteriya) parolini tiklashga urinadi');
        await ctx.route(['PC-Lab', 'SW1', 'DC1'], { color: C.deny, label: 'Reset', sub: 'akarimov', drop: true, hopDelay: 0.03 });
        pc.screen.term(['PS> Set-ADAccountPassword talaba03 -Reset', 'OK', 'PS> Set-ADAccountPassword akarimov -Reset', '! Access is denied']);
        ctx.caption('Faqat o‘z OU’sida: Talabalar ✓, Buxgalteriya ✕', 'ok');
      },
    },
    // 16
    {
      title: 'Tekshirish, hisobot va xulosa',
      simple: 'Ish oxirida administrator “kim qaysi ro‘yxatda, kim o‘chirilgan, kim uzoq vaqt kirmagan” degan hisobotlarni bir necha buyruq bilan oladi. Bu — tartibni saqlash va xavfsizlik uchun muntazam qilinadigan ish.',
      text: `<p>Muntazam tekshiruv buyruqlari:</p>
      <ul><li><code>Get-ADGroupMember DL_Buh_Modify -Recursive</code> — papkaga haqiqatda kim kira oladi (ichma-ich guruhlar ochib chiqiladi);</li>
      <li><code>Search-ADAccount -AccountDisabled</code> / <code>-AccountInactive -TimeSpan 90.00:00:00</code> — o‘chirilgan va 90 kun kirmaganlar;</li>
      <li><code>Get-ADUser -Filter * -SearchBase …</code> — OU bo‘yicha ro‘yxat.</li></ul>
      <p><b>Xulosa:</b> OU — tartib va siyosat uchun, guruh — ruxsat uchun; ruxsat AGDLP bo‘yicha faqat guruhga beriladi; ketgan xodim avval bloklanadi; vakolat — eng kam imtiyoz bilan.</p>`,
      async run(ctx) {
        const term = ctx.term('ps', 'ADMIN — PowerShell (RSAT)');
        await ctx.view(...V_ALL, 1.4);
        await term.cmd(PS, 'Get-ADGroupMember DL_Buh_Modify -Recursive | Select-Object SamAccountName', 'SamAccountName\n--------------\nakarimov\nnsaidova\nzrahimova');
        await ldap(ctx, 'LDAP search', '');
        await term.cmd(PS, 'Search-ADAccount -AccountDisabled | Select-Object SamAccountName', 'SamAccountName\n--------------\nnsaidova', 'ro‘yxatdan chiqarish kerak');
        await term.cmd(PS, 'Remove-ADGroupMember -Identity GG_Buxgalterlar -Members nsaidova -Confirm:$false', '');
        setGroupMembers(ctx, 'GG_Buxgalterlar', 'akarimov, zrahimova');
        await term.cmd(PS, `Get-ADUser -Filter * -SearchBase "OU=Talabalar,${DN}" | Select-Object SamAccountName, Enabled`, 'SamAccountName Enabled\n-------------- -------\ntalaba01          True\ntalaba02          True\ntalaba03          True\ntalaba04          True');
        ctx.note('check', 'Nazorat savollari', `<ol style="margin:0;padding-left:18px;line-height:1.7">
          <li>OU va xavfsizlik guruhining farqi nimada?</li>
          <li>Nega ruxsat foydalanuvchiga emas, Domain Local guruhga beriladi?</li>
          <li>Ketgan xodim akkauntini nega darhol o‘chirmasdan, avval bloklaymiz?</li>
          <li>Talaba qulflandi — qaysi buyruqlar bilan tiklaysiz?</li>
          <li>Delegatsiya “eng kam imtiyoz”ga qanday mos keladi?</li></ol>`, '❓');
        ctx.caption('Domen tartibda: tuzilma, guruhlar, ruxsatlar va nazorat', 'ok');
      },
    },
  ],
};
