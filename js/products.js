/* SEMSER PREMIUM — каталог.
   Фото жолдары: assets/img/products/<id>-1.jpg ... -<photos>.jpg
   Бірінші фото карточкада көрінеді. */

window.SEMSER_PRODUCTS = [
  /* ---------- КЛАССИКАЛЫҚ ---------- */
  {
    id: "alatau",
    cat: "classic",
    name: "SEMSER ALATAU",
    price: 189900,
    photos: 2,
    isNew: true,
    type: { kk: "Жүн пальто", ru: "Шерстяное пальто", en: "Wool overcoat" },
    desc: {
      kk: "Тізеге дейінгі, түзу пішінді пальто. Жүн мен кашемир қоспасы жылуды ұстайды, бірақ иыққа ауыр түспейді. Водолазкамен де, костюммен де жарасады.",
      ru: "Прямое пальто до колена. Смесь шерсти и кашемира держит тепло и не тянет плечи. Носится и с водолазкой, и с костюмом.",
      en: "A straight-cut, knee-length coat. The wool and cashmere blend keeps the warmth without weighing on the shoulders. Works over a roll-neck or a suit."
    },
    fabric: { kk: "80% жүн, 20% кашемир", ru: "80% шерсть, 20% кашемир", en: "80% wool, 20% cashmere" },
    color: { kk: "Түйе жүні", ru: "Кэмел", en: "Camel" },
    sizes: ["S", "M", "L", "XL", "XXL"]
  },
  {
    id: "orda",
    cat: "classic",
    name: "SEMSER ORDA",
    price: 249900,
    photos: 4,
    isNew: false,
    type: { kk: "Екі бөлікті костюм", ru: "Костюм-двойка", en: "Two-piece suit" },
    desc: {
      kk: "Жұмсақ иықты пиджак пен тік балақты, кең шалбар. Шоколад түсті жүн ақ көйлекпен галстуксыз да салтанатты көрінеді: күндізгі кездесуге де, кешкі тойға да.",
      ru: "Пиджак с мягким плечом и прямые свободные брюки. Шерсть цвета горького шоколада выглядит торжественно даже с белой рубашкой без галстука: и на дневную встречу, и на вечерний той.",
      en: "A soft-shouldered jacket with straight, easy trousers. Dark chocolate wool looks dressed-up even with an open white shirt: a daytime meeting or an evening celebration."
    },
    fabric: { kk: "100% меринос жүні", ru: "100% шерсть мериноса", en: "100% merino wool" },
    color: { kk: "Қою қоңыр", ru: "Тёмно-коричневый", en: "Dark brown" },
    sizes: ["S", "M", "L", "XL", "XXL"]
  },
  {
    id: "sarai",
    cat: "classic",
    name: "SEMSER SARAI",
    price: 34900,
    photos: 2,
    isNew: false,
    type: { kk: "Мақта көйлек", ru: "Хлопковая рубашка", en: "Cotton shirt" },
    desc: {
      kk: "Тығыз мақтадан тігілген ақ көйлек. Жағасы галстуксыз да пішінін сақтайды, жеңі білекке дәл келеді. Костюмнің астына да, джинсымен де киюге болады.",
      ru: "Белая рубашка из плотного хлопка. Воротник держит форму и без галстука, рукав точно по запястью. Под костюм и с джинсами.",
      en: "A white shirt in dense cotton. The collar holds its shape without a tie and the sleeve ends right at the wrist. Wear it under a suit or with denim."
    },
    fabric: { kk: "100% мақта", ru: "100% хлопок", en: "100% cotton" },
    color: { kk: "Ақ", ru: "Белый", en: "White" },
    sizes: ["S", "M", "L", "XL", "XXL"]
  },

  /* ---------- СПОРТТЫҚ ---------- */
  {
    id: "bastau",
    cat: "sport",
    name: "SEMSER BASTAU",
    price: 39900,
    photos: 2,
    isNew: true,
    type: { kk: "Қалың худи", ru: "Плотное худи", en: "Heavyweight hoodie" },
    desc: {
      kk: "Тығыз футер матадан тігілген еркін пішінді худи. Капюшоны екі қабатты, жуғаннан кейін созылмайды. Жаттығуға барғанда да, демалыс күні де ыңғайлы.",
      ru: "Свободное худи из плотного футера. Двойной капюшон, не растягивается после стирки. Удобно и по дороге на тренировку, и в выходной.",
      en: "A relaxed hoodie in dense loopback fleece. Double-layer hood that keeps its shape after washing. Made for the gym run and the slow weekend."
    },
    fabric: { kk: "100% мақта, 420 г/м²", ru: "100% хлопок, 420 г/м²", en: "100% cotton, 420 gsm" },
    color: { kk: "Түйе жүні", ru: "Кэмел", en: "Camel" },
    sizes: ["S", "M", "L", "XL", "XXL"]
  },
  {
    id: "dala",
    cat: "sport",
    name: "SEMSER DALA",
    price: 46900,
    photos: 2,
    isNew: false,
    type: { kk: "Флис куртка", ru: "Флисовая куртка", en: "Fleece jacket" },
    desc: {
      kk: "Қалың, жұмсақ флистен тігілген куртка. Жаттығудан кейін, таудағы салқын кеште немесе қала ішінде жеңіл сырт киім ретінде жылытады.",
      ru: "Куртка из толстого мягкого флиса. Греет после тренировки, прохладным вечером в горах или как лёгкая верхняя одежда в городе.",
      en: "A jacket in thick, soft pile fleece. Keeps you warm after training, on a cool mountain evening or as a light layer in town."
    },
    fabric: { kk: "100% полиэстер, шерпа флис", ru: "100% полиэстер, флис шерпа", en: "100% polyester sherpa fleece" },
    color: { kk: "Сүтті ақ", ru: "Молочный", en: "Ecru" },
    sizes: ["S", "M", "L", "XL", "XXL"]
  },
  {
    id: "samal",
    cat: "sport",
    name: "SEMSER SAMAL",
    price: 69900,
    photos: 2,
    isNew: true,
    type: { kk: "Жеңіл пуховик", ru: "Лёгкий пуховик", en: "Light puffer jacket" },
    desc: {
      kk: "Жеңіл, бірақ жылы пуховик. Жоғары жағасы желден қорғайды, мата ылғал өткізбейді. Жиналған күйде рюкзакқа сыяды — қалаға да, тауға да.",
      ru: "Лёгкий, но тёплый пуховик. Высокий воротник защищает от ветра, ткань отталкивает влагу. В сложенном виде помещается в рюкзак — для города и гор.",
      en: "Light yet warm. The high collar blocks the wind and the shell repels moisture. Packs into a backpack for city days and mountain trips."
    },
    fabric: { kk: "Нейлон, 90/10 мамық", ru: "Нейлон, пух 90/10", en: "Nylon, 90/10 down fill" },
    color: { kk: "Құм", ru: "Песочный", en: "Sand" },
    sizes: ["S", "M", "L", "XL", "XXL"]
  },

  /* ---------- ЕРКІН ---------- */
  {
    id: "turan",
    cat: "casual",
    name: "SEMSER TURAN",
    price: 119900,
    photos: 3,
    isNew: true,
    type: { kk: "Замша куртка", ru: "Замшевая куртка", en: "Suede jacket" },
    desc: {
      kk: "Жұмсақ табиғи замшадан тігілген қысқа куртка. Уақыт өте келе түсі тереңдей түседі. Футболканың да, көйлектің де үстінен киюге болады.",
      ru: "Короткая куртка из мягкой натуральной замши. Со временем цвет становится только глубже. Поверх футболки или рубашки.",
      en: "A cropped jacket in soft natural suede that only deepens in colour with wear. Over a tee or a shirt."
    },
    fabric: { kk: "100% табиғи замша", ru: "100% натуральная замша", en: "100% natural suede" },
    color: { kk: "Темекі", ru: "Табачный", en: "Tobacco" },
    sizes: ["S", "M", "L", "XL", "XXL"]
  },
  {
    id: "arna",
    cat: "casual",
    name: "SEMSER ARNA",
    price: 38900,
    photos: 2,
    isNew: false,
    type: { kk: "Меринос водолазка", ru: "Водолазка из мериноса", en: "Merino roll-neck" },
    desc: {
      kk: "Жұқа меринос жүнінен тоқылған водолазка. Денені қышымайды, пиджактың астына да, жалғыз да киюге болады.",
      ru: "Тонкая водолазка из мериноса. Не колется, носится под пиджак или сама по себе.",
      en: "A fine-gauge merino roll-neck. It doesn't itch and works under a jacket or on its own."
    },
    fabric: { kk: "100% меринос жүні", ru: "100% шерсть мериноса", en: "100% merino wool" },
    color: { kk: "Даршын", ru: "Корица", en: "Cinnamon" },
    sizes: ["S", "M", "L", "XL", "XXL"]
  },
  {
    id: "keruen",
    cat: "casual",
    name: "SEMSER KERUEN",
    price: 36900,
    photos: 2,
    isNew: false,
    type: { kk: "Чинос шалбар", ru: "Брюки чинос", en: "Chino trousers" },
    desc: {
      kk: "Тік пішінді мақта чинос. Ақ көйлекпен де, свитермен де үйлеседі. Белінде жасырын силикон жолақ — көйлек шықпайды.",
      ru: "Хлопковые чинос прямого кроя. Сочетаются и с белой рубашкой, и со свитером. Силиконовая полоска на поясе держит заправленную рубашку.",
      en: "Straight-leg cotton chinos that pair with a white shirt or a sweater. A silicone strip inside the waistband keeps a tucked shirt in place."
    },
    fabric: { kk: "98% мақта, 2% эластан", ru: "98% хлопок, 2% эластан", en: "98% cotton, 2% elastane" },
    color: { kk: "Хаки-құм", ru: "Бежевый хаки", en: "Khaki" },
    sizes: ["S", "M", "L", "XL", "XXL"]
  }
];
