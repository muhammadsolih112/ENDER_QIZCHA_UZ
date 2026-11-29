# Ender Qizcha

Minecraft End olami uslubidagi sayt: orqa fonda Three.js bilan qurilgan haqiqiy 3D sahna (kristallar, suzuvchi bloklar, obsidian ustunlar, End orollari va binafsha portal). Sahifani pastga surganda kamera shu olam ichida harakatlanadi.

## Ishga tushirish
Node.js 20 yoki yangiroq versiyada loyiha papkasida:
```sh
npm run dev
```
So‘ng brauzerda http://localhost:3000 manzilini oching. Paket o‘rnatish shart emas.

## Qayta yig‘ish (manba kodini o‘zgartirgandan keyin)
```sh
python -m pip install Pillow
python build.py
npm run dev
```
Three.js standart holatda cdn.jsdelivr.net dan (zaxira: unpkg.com) yuklanadi. Uni saytning o‘ziga joylash uchun bir marta:
```sh
python build.py --vendor-three
```
Bu src/vendor/three.module.min.js faylini yuklab oladi va keyingi yig‘ishlarda /three.js sifatida saytga qo‘shadi.

## Fayllar
- build.py — HTML shablonlari va yig‘ish
- src/scene.js — 3D End sahnasi, scroll→kamera yo‘li, harakatlanuvchi Endermanlar (src/enderman.png), 3D skin modeli
- src/app.js — kartalar, muqovadan kengayib ochiladigan pleyer, Stream Room, profil, salomlashish harakati
- src/stream-room.jpg — bosh sahifadagi “Ender Qizcha Stream Room” bo‘limi surati
- src/end.css — End dizayni; src/mobile.css — mobil uslublar
- src/studio.py — WebGL ishlamasa ko‘rinadigan CSS 3D skin modeli
- src/instagram.mjs — Instagram API’dan profil, postlar va kommentlarni oladi; src/instagram.js — /instagram sahifasi
- src/feed.mjs — YouTube kanalini o‘qiydi; dist/server/index.js — yig‘ilgan server

WebGL yoki Three.js yuklanmasa sayt binafsha fon bilan to‘liq ishlaydi. 3D parvoz har doim avtomatik yoqiladi.

## Instagram sahifasi (/instagram)
Sahifa Instagram’dagi profilni, barcha post va Reels’larni, ularning like, komment va repost sonini hamda kommentlarning o‘zini (javoblari bilan) ko‘rsatadi. Like, obunachi va komment sonlari har 15 soniyada sahifani yangilamasdan o‘zgaradi.

Instagram rasmiy API’si like bosganlar, obunachilar va repost qilganlar **ro‘yxatini** bermaydi — faqat ularning sonini beradi.

### Tokenni bir marta sozlash
1. ender_qizcha_uz akkaunti Professional (Creator yoki Business) bo‘lishi kerak.
2. https://developers.facebook.com → My Apps → Create App (Business turi) → “Instagram” mahsulotini qo‘shing → “API setup with Instagram login”.
3. “Generate access tokens” bo‘limida ender_qizcha_uz akkauntini qo‘shing va `instagram_business_basic` hamda `instagram_business_manage_comments` ruxsatlari bilan token yarating.
4. Loyiha papkasida `.env` fayl yarating (namuna: `.env.example`) va unga yozing:
   ```
   INSTAGRAM_TOKEN=tokeningiz
   ```
5. Serverni qayta ishga tushiring: `Ctrl+C`, keyin `npm run dev`.

Token 60 kun amal qiladi; server uni har kuni avtomatik yangilaydi va `.env` ga yozib qo‘yadi. `.env` faylini hech kimga yubormang va internetga joylamang.

## Vercel'ga joylash
Loyihada Vite yo‘q — sayt `dist/server/index.js` serveri orqali ishlaydi. `vercel.json` va `api/index.js` shuning uchun qo‘shilgan:
- `vercel.json` Vercel'ga framework yo‘qligini aytadi va barcha so‘rovlarni `api/index.js` funksiyasiga yo‘naltiradi.
- Saytni o‘zgartirsangiz, avval `python build.py` ni ishga tushiring, keyin `git add .`, `git commit`, `git push`.
- Vercel loyiha sozlamalarida **Framework Preset** “Other” bo‘lishi kerak (vercel.json buni o‘zi belgilaydi).
