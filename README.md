# Tarmoq 3D — kompyuter tarmoqlari simulyatori

“Kompyuter tarmoqlarini administratorlash” fani uchun interaktiv 3D o‘quv sahifasi.
Har bir ma’ruza va amaliy mashg‘ulot qadamma-qadam simulyatsiya sifatida berilgan: paketlar kabel bo‘ylab harakatlanadi, jadvallar (MAC, ARP, marshrutlash, NAT…) to‘ladi, CLI buyruqlar terminalda yoziladi.

## Darsda ishlatish (internet kerak emas)

`dist/index.html` — bitta mustaqil fayl. Uni istalgan zamonaviy brauzerda (Chrome, Edge, Firefox) ikki marta bosib oching. Flesh-xotirada olib yurish mumkin.

Boshqaruv:

| Tugma | Vazifa |
|---|---|
| `→` / `Keyingi ›` | keyingi qadam |
| `←` / `‹ Oldingi` | oldingi qadam |
| `Bo‘sh joy` | avtomatik ijro / pauza |
| Sichqoncha: chap tugma | sahnani aylantirish |
| Sichqoncha: o‘ng tugma / g‘ildirak | surish / yaqinlashtirish |
| Qurilmaga bosish | IP, MAC, portlar haqida ma’lumot |
| `Portlar` | kabel uchlarida port nomlarini ko‘rsatish |

Yangi boshlovchilar uchun:

- har bir mavzu boshida **“Bu darsda nima qilamiz?”** paneli: maqsad, hayotiy o‘xshatish, sahnadagi qurilmalarning sodda izohi;
- har bir qadamda **“💡 Oddiy tilda”** bloki — ekranda nima bo‘layotgani oddiy so‘zlar bilan;
- nuqtali chiziq ostidagi atamalar (IP, MAC, DHCP, VLAN…) — sichqonchani olib borsangiz, sodda ta’rif chiqadi (lug‘at: `src/ui/glossary.js`).

Qadamga to‘g‘ridan-to‘g‘ri havola: `index.html#/m7/3` (7-ma’ruza, 3-qadam), `index.html#/a4/1` (4-amaliy).

## Ishlab chiqish

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/index.html ni yangilaydi
```

## Tuzilishi

- `src/engine/` — 3D dvigatel (Three.js): sahna, qurilma modellari, kabellar, paketlar, qadamlar pleyeri
- `src/ui/` — terminal, jadval va izoh panellari
- `src/scenarios/` — mavzular: `mNN.js` ma’ruzalar, `aNN.js` amaliy mashg‘ulotlar
- `themes/` — asl ma’ruza va amaliy materiallar

Yangi mavzu qo‘shish: `src/scenarios/` ga `m15.js` yoki `a17.js` fayl yarating (namuna: `m07.js`) — u katalogda avtomatik paydo bo‘ladi.
