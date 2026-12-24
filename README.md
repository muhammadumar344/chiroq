# Chiroq

![Chiroq](docs/preview.webp)

Yangi uy uchun konsept sayt. Kvartira ro‘yxatdan emas, uyning qorong‘i derazasidan tanlanadi: derazani bossangiz chirog‘i yonadi va yorug‘lik kvartira rejasiga aylanadi. Sahifani sursangiz kunduz bo‘ladi va quyosh qaysi xonaga qachon kirishi ko‘rinadi.

Bu konsept: brend o‘ylab topilgan, formalar hech qayerga ma’lumot yubormaydi.

## Nimasi bor

- 37 kvartiraning har biri alohida yonadi: sayt uni yoniq suratdan kesib oladi (house.ts)
- Kamera derazaga uchib boradi, yaqinda ikki barobar aniq surat ko‘rinadi
- Quyosh vaqtlari Toshkent uchun hisoblanadi (sun.ts)
- Boshlang‘ich to‘lov va muddat bo‘yicha bo‘lib to‘lash hisobi (payment.ts)
- Har bir kvartiraning o‘z havolasi bor, klaviatura bilan ham ishlaydi
- Harakatni kamaytirish sozlamasi hisobga olinadi

**Texnologiya:** Vue 3, TypeScript, Canvas, Vite. Suratlar oldindan Three.js’da chizib olingan

## Ishga tushirish

```bash
npm install
npm run dev
```

Testlar: `npm test`. Yig‘ish: `npm run build`.

## In English

A concept website for a new building. You choose a flat by its dark window, not from a list: press it, its lamp comes on, and the light becomes the floor plan. Scroll and the day comes, with the hours when the sun reaches each room.

This is a concept: the brand is invented and the forms send nothing anywhere.
