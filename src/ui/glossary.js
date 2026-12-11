// Atamalar lug'ati: matndagi atama ustiga sichqoncha olib borilganda sodda ta'rif chiqadi
export const GLOSSARY = {
  'IP manzil': 'Qurilmaning tarmoqdagi “uy manzili”. Pochta xat uy manziliga yetgani kabi, ma’lumot ham IP manzil bo‘yicha yetkaziladi. Masalan: 192.168.1.10',
  IP: 'Internet Protocol — ma’lumotni manzil (IP manzil) bo‘yicha bir tarmoqdan boshqasiga yetkazish qoidasi.',
  IPv4: 'IP manzilning eski, keng tarqalgan turi: 4 ta son, nuqta bilan ajratilgan (192.168.1.10). Jami ~4,3 mlrd manzil — yetishmay qoldi.',
  IPv6: 'IP manzilning yangi turi: juda uzun (128 bit), shuning uchun manzil yer yuzidagi har bir qurilmaga yetadi. Masalan: 2001:db8::1',
  MAC: 'Tarmoq kartasining zavodda berilgan o‘zgarmas “pasport raqami”. IP — uy manzili bo‘lsa, MAC — odamning shaxsiy pasporti.',
  ARP: 'IP manzil ma’lum, lekin MAC manzil noma’lum bo‘lganda: “Bu IP kimniki? MAC’ingizni ayting!” deb butun tarmoqqa so‘rash.',
  DHCP: 'Qurilmaga IP manzilni avtomatik beruvchi xizmat. Mehmonxonaga kelganingizda resepshn xona raqamini berganiga o‘xshaydi.',
  DNS: 'Internetning “telefon kitobi”: sayt nomini (google.com) IP manzilga aylantiradi, chunki kompyuterlar faqat raqamlarni tushunadi.',
  NAT: 'Ichki (uydagi) ko‘p qurilmalarni bitta tashqi IP manzil ortiga yashirish. Bir ofisning hamma xodimlari bitta umumiy telefon raqamidan qo‘ng‘iroq qilganiga o‘xshaydi.',
  PAT: 'NAT turi: bitta ommaviy IP manzilni port raqamlari yordamida ko‘p qurilma bo‘lishib ishlatadi.',
  ICMP: 'Tarmoqning “xizmat xabarlari” protokoli: “yetib keldi”, “yo‘l yo‘q”, “vaqt tugadi” kabi xabarlar. ping shu orqali ishlaydi.',
  ping: 'Qurilma “tirikmi” va javob qancha vaqtda kelishini tekshiruvchi buyruq: “Salom, eshityapsanmi?” — “Ha, eshityapman!”',
  traceroute: 'Paket manzilga borguncha qaysi routerlardan o‘tishini birma-bir ko‘rsatuvchi buyruq (Windows’da tracert).',
  tracert: 'Paket manzilga borguncha qaysi routerlardan o‘tishini birma-bir ko‘rsatuvchi buyruq.',
  TTL: 'Time To Live — paketning “yashash muddati”. Har bir routerdan o‘tganda 1 ga kamayadi, 0 bo‘lsa paket tashlanadi. Paket abadiy aylanib yurmasligi uchun.',
  TCP: 'Ishonchli yetkazish protokoli: ulanish o‘rnatadi, har bir qism yetganini tasdiqlaydi, yo‘qolganini qayta yuboradi. Kuryer orqali imzo bilan topshiriladigan posilka kabi.',
  UDP: 'Tez, lekin kafolatsiz yetkazish: tasdiq yo‘q, yo‘qolsa qayta yuborilmaydi. Video, ovozli qo‘ng‘iroq, onlayn o‘yinlar uchun qulay.',
  OSI: 'Tarmoq ishini 7 qavatga ajratib tushuntiruvchi model. Har qavat o‘z vazifasini bajaradi — bino qavatlaridagi bo‘limlar kabi.',
  LAN: 'Lokal tarmoq — bitta bino yoki ofis ichidagi kompyuterlar tarmog‘i.',
  WAN: 'Global tarmoq — shaharlar va davlatlar orasidagi katta tarmoq (masalan, Internet).',
  VLAN: 'Bitta fizik switch’ni bir nechta alohida “virtual” tarmoqqa bo‘lish. Bitta binoda turli bo‘limlarning alohida yopiq xonalari kabi.',
  trunk: 'Bir nechta VLAN trafigini bitta kabel orqali olib o‘tuvchi port. Har bir kadrga “qaysi VLAN’dan” degan yorliq qo‘yiladi.',
  router: 'Turli tarmoqlarni bog‘laydigan va paketga eng yaxshi yo‘lni tanlaydigan qurilma — pochta saralash markaziga o‘xshaydi.',
  marshrutizator: 'Router — turli tarmoqlarni bog‘laydi va paket uchun yo‘l tanlaydi. Pochta saralash markazi kabi.',
  switch: 'Bitta tarmoq ichidagi qurilmalarni ulaydigan qurilma. Kadrni faqat kerakli portga yuboradi — ofis kotibi xatni aynan egasiga bergani kabi.',
  kommutator: 'Switch — bitta tarmoq ichidagi qurilmalarni ulaydi va kadrni MAC manzil bo‘yicha kerakli portga yuboradi.',
  shlyuz: 'Gateway (standart shlyuz) — o‘z tarmog‘idan tashqariga chiqish “eshigi”. Odatda bu router manzili.',
  gateway: 'O‘z tarmog‘idan tashqariga chiqish “eshigi”. Odatda bu router manzili.',
  maska: 'Subnet maska — IP manzilning qaysi qismi “tarmoq”, qaysi qismi “qurilma” ekanini ko‘rsatadi. 255.255.255.0 = /24.',
  subnetting: 'Katta tarmoqni kichikroq qismlarga bo‘lish — katta binoni alohida qavatlar va xonalarga ajratgandek.',
  broadcast: 'Tarmoqdagi hammaga birdaniga yuboriladigan xabar — maktabdagi radiouzel e’loni kabi.',
  unicast: 'Faqat bitta aniq qabul qiluvchiga yuboriladigan xabar — shaxsiy xat kabi.',
  multicast: 'Faqat bir guruh qabul qiluvchilarga yuboriladigan xabar.',
  paket: 'Tarmoq orqali yuboriladigan ma’lumot bo‘lagi. Unda “kimdan” va “kimga” manzillari yozilgan bo‘ladi — konvertdagi xat kabi.',
  kadr: 'Kanal sathidagi ma’lumot bo‘lagi: ichida paket, ustida MAC manzillar. Paketni o‘rab turgan “tashqi konvert”.',
  segment: 'Transport sathidagi ma’lumot bo‘lagi (TCP/UDP), port raqamlari bilan.',
  port: 'Ikki ma’noda: 1) qurilmadagi kabel ulanadigan uya; 2) dasturning “eshik raqami” (masalan, veb — 80/443).',
  protokol: 'Qurilmalar o‘zaro gaplashishi uchun kelishilgan qoidalar to‘plami — ikki kishi bir tilda gaplashgani kabi.',
  CLI: 'Command Line Interface — qurilmani matnli buyruqlar yozib boshqarish oynasi.',
  ACL: 'Access Control List — routerdagi “ruxsat / taqiq” ro‘yxati. Qo‘riqchi ro‘yxatga qarab kimni o‘tkazish, kimni to‘xtatishni hal qiladi.',
  VPN: 'Internet ustidan qurilgan shifrlangan “yashirin tunnel” — begonalar ichidagi ma’lumotni o‘qiy olmaydi.',
  IPsec: 'VPN tunnelini shifrlovchi va himoyalovchi protokollar to‘plami.',
  Firewall: 'Tarmoqqa kiruvchi va chiquvchi trafikni qoidalar bo‘yicha tekshiruvchi “himoya devori”.',
  firewall: 'Tarmoqqa kiruvchi va chiquvchi trafikni qoidalar bo‘yicha tekshiruvchi “himoya devori”.',
  SSH: 'Qurilmani masofadan xavfsiz (shifrlangan) boshqarish protokoli, port 22.',
  Telnet: 'Qurilmani masofadan boshqarishning eski usuli — hamma narsa, hatto parol ham ochiq matnda boradi (xavfli), port 23.',
  HTTP: 'Veb sahifalarni yuklash protokoli (port 80). HTTPS — uning shifrlangan varianti (port 443).',
  HTTPS: 'Shifrlangan veb protokol (port 443) — brauzerdagi qulf belgisi.',
  FTP: 'Fayllarni serverga yuklash va yuklab olish protokoli (port 21).',
  SMTP: 'Elektron xatni yuborish protokoli (port 25).',
  POP3: 'Pochta qutisidan xatlarni yuklab olish protokoli (port 110).',
  IMAP: 'Xatlarni serverda saqlagan holda o‘qish protokoli (port 143).',
  SNMP: 'Tarmoq qurilmalarini kuzatish protokoli: “yuklamang qancha? portlar holati qanday?” deb so‘raydi.',
  OSPF: 'Routerlar butun tarmoq xaritasini bilib, eng qisqa yo‘lni o‘zi hisoblaydigan dinamik marshrutlash protokoli.',
  RIP: 'Eng sodda dinamik marshrutlash protokoli: yo‘lni “nechta router orqali o‘tish” (hop) soni bo‘yicha tanlaydi.',
  BGP: 'Internet provayderlari (avtonom tizimlar) orasidagi marshrutlash protokoli — Internetning “bosh xaritasi”.',
  EIGRP: 'Cisco’ning tez ishlovchi dinamik marshrutlash protokoli.',
  'Wi-Fi': 'Simsiz lokal tarmoq texnologiyasi (IEEE 802.11) — radio to‘lqinlar orqali ulanish.',
  bufer: 'Ma’lumot vaqtincha saqlanadigan xotira — navbat kutayotganlar uchun “kutish zali”.',
  MTU: 'Bitta kadrda yuborish mumkin bo‘lgan eng katta ma’lumot hajmi (Ethernet’da 1500 bayt).',
  Ethernet: 'Simli lokal tarmoqlarning eng keng tarqalgan standarti.',
  bit: 'Eng kichik axborot birligi: 0 yoki 1.',
  bayt: '8 bit. Masalan, bitta harf odatda 1 bayt.',
  AI: 'Sun’iy intellekt — ma’lumotlardan o‘rganib, qaror qabul qiluvchi dastur.',
  DDoS: 'Ko‘p kompyuterdan bir vaqtda “bombardimon” qilib, serverni ishdan chiqarishga urinish hujumi.',
  SLAAC: 'IPv6’da qurilma o‘z manzilini DHCP’siz, o‘zi avtomatik yasab olishi.',
  NDP: 'IPv6’da ARP o‘rnini bosuvchi protokol: qo‘shnilarni va routerni topish.',
  'Packet Tracer': 'Cisco’ning tarmoq simulyatori — haqiqiy uskunalarsiz tarmoq qurib, sinab ko‘rish dasturi.',
};

const KEYS = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RX = KEYS.map((k) => [k, new RegExp(`(^|[^\\p{L}\\p{N}‘’'_-])(${esc(k)})(?=$|[^\\p{L}\\p{N}_])`, 'u')]);

/** HTML matndagi atamalarni (har biridan birinchisini) tooltip bilan o'raydi; <code> ichiga tegmaydi */
export function glossify(html) {
  const parts = html.split(/(<[^>]+>)/);
  let inCode = 0;
  const used = new Set();
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.startsWith('<')) {
      if (/^<(code|kbd|abbr)\b/i.test(p)) inCode++;
      else if (/^<\/(code|kbd|abbr)>/i.test(p)) inCode = Math.max(0, inCode - 1);
      continue;
    }
    if (inCode || !p.trim()) continue;
    const hits = [];
    for (const [k, rx] of RX) {
      const base = GLOSSARY[k];
      if (used.has(base)) continue;
      const g = new RegExp(rx.source, /^[a-z‘]/.test(k) ? 'giu' : 'gu');
      let m;
      while ((m = g.exec(p))) {
        const a = m.index + m[1].length, b = a + m[2].length;
        if (hits.some((h) => a < h.b && b > h.a)) continue;
        hits.push({ a, b, tip: base });
        used.add(base);
        break;
      }
    }
    hits.sort((x, y) => x.a - y.a);
    let out = '', pos = 0;
    for (const h of hits) {
      out += p.slice(pos, h.a) + `<abbr class="term" data-tip="${h.tip.replace(/"/g, '&quot;')}">${p.slice(h.a, h.b)}</abbr>`;
      pos = h.b;
    }
    parts[i] = out + p.slice(pos);
  }
  return parts.join('');
}
