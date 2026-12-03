# SEMSER PREMIUM

Ерлер киімінің статикалық сайты (kk / ru / en). Сервер мен сборка қажет емес — GitHub Pages-та тікелей жұмыс істейді.

## Құрылымы
- `index.html` — бет
- `css/style.css` — стиль (палитра мен шрифттар `:root` ішінде)
- `js/config.js` — **WhatsApp нөмірі, телефон, әлеуметтік желілер**
- `js/i18n.js` — барлық мәтіндер үш тілде
- `js/products.js` — каталог (атауы, бағасы, сипаттамасы, өлшемдері)
- `assets/img/` — `hero.jpg`, `about.jpg`, `products/<id>-1|2|3.jpg`

## Жергілікті іске қосу
```
python -m http.server 5510
```

## Фото
Қазіргі фотолар — Unsplash (тегін, коммерциялық қолдануға рұқсат: https://unsplash.com/license).
Авторлары: hero — 4pU23L8loX4; about, arna — `@frame_media`; alatau — `@chernus_tr`; orda — `@bienarts14`;
sarai — `@mahdibafande`, `@nimblemade`; bastau — `@shotsbytania`; dala — `@eusuntvibes`; samal — `@iizanyar`;
turan — `@davidprspctive`; keruen — `@alexandermassph`.
Өз түсірілімдеріңіз дайын болғанда, `assets/img/` ішіндегі файлдарды сол атаулармен ауыстырыңыз
(өнім фотоларының саны `js/products.js` ішіндегі `photos` өрісінде).
