-- SEMSER PREMIUM — Supabase баптауы.
-- Supabase → SQL Editor → New query → осы файлды толық қойып, Run басыңыз. Бір рет орындалады.

-- 1. Киімдер кестесі
create table if not exists public.products (
  id         text primary key,
  cat        text not null check (cat in ('classic', 'sport', 'casual')),
  name       text not null,
  price      integer not null check (price >= 0),
  is_new     boolean not null default false,
  visible    boolean not null default true,
  sort       integer not null default 0,
  type       jsonb not null default '{}',   -- {"kk": "...", "ru": "...", "en": "..."}
  descr      jsonb not null default '{}',
  fabric     jsonb not null default '{}',
  color      jsonb not null default '{}',
  sizes      jsonb not null default '[]',   -- [{"s": "M", "ok": true}, {"s": "L", "ok": false}]
  photos     jsonb not null default '[]',   -- фото сілтемелері, біріншісі — карточкада
  updated_at timestamptz not null default now()
);

-- 2. Админдер тізімі (тек осы email-дар өзгерте алады)
create table if not exists public.admins (
  email text primary key
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

-- 3. Қауіпсіздік: барлығы тек көрінетін киімдерді оқиды, өзгертуді тек админ жасайды
alter table public.products enable row level security;
alter table public.admins   enable row level security;  -- саясат жоқ: тізімді сырттан ешкім оқи алмайды

drop policy if exists "products: read" on public.products;
create policy "products: read" on public.products
  for select using (visible or public.is_admin());

drop policy if exists "products: admin write" on public.products;
create policy "products: admin write" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Data API-ге рұқсат (жобада «Grant API access to new tables automatically» өшірулі болса да жұмыс істейді)
grant usage on schema public to anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- 4. Фото қоймасы (оқу — бәріне, жүктеу/өшіру — тек админге)
insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do update set public = true;

drop policy if exists "photos: admin insert" on storage.objects;
create policy "photos: admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'products' and public.is_admin());

drop policy if exists "photos: admin update" on storage.objects;
create policy "photos: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'products' and public.is_admin());

drop policy if exists "photos: admin delete" on storage.objects;
create policy "photos: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'products' and public.is_admin());

-- 5. Қазіргі каталог (бар киімдер өзгермейді)
insert into public.products (id, cat, name, price, is_new, visible, sort, type, descr, fabric, color, sizes, photos) values
  ('alatau', 'classic', 'SEMSER ALATAU', 189900, true, true, 10, '{"kk":"Жүн пальто","ru":"Шерстяное пальто","en":"Wool overcoat"}'::jsonb, '{"kk":"Тізеге дейінгі, түзу пішінді пальто. Жүн мен кашемир қоспасы жылуды ұстайды, бірақ иыққа ауыр түспейді. Водолазкамен де, костюммен де жарасады.","ru":"Прямое пальто до колена. Смесь шерсти и кашемира держит тепло и не тянет плечи. Носится и с водолазкой, и с костюмом.","en":"A straight-cut, knee-length coat. The wool and cashmere blend keeps the warmth without weighing on the shoulders. Works over a roll-neck or a suit."}'::jsonb, '{"kk":"80% жүн, 20% кашемир","ru":"80% шерсть, 20% кашемир","en":"80% wool, 20% cashmere"}'::jsonb, '{"kk":"Түйе жүні","ru":"Кэмел","en":"Camel"}'::jsonb, '[{"s":"S","ok":true},{"s":"M","ok":true},{"s":"L","ok":true},{"s":"XL","ok":true},{"s":"XXL","ok":true}]'::jsonb, '["assets/img/products/alatau-1.jpg","assets/img/products/alatau-2.jpg"]'::jsonb),
  ('orda', 'classic', 'SEMSER ORDA', 249900, false, true, 20, '{"kk":"Екі бөлікті костюм","ru":"Костюм-двойка","en":"Two-piece suit"}'::jsonb, '{"kk":"Жұмсақ иықты пиджак пен тік балақты, кең шалбар. Шоколад түсті жүн ақ көйлекпен галстуксыз да салтанатты көрінеді: күндізгі кездесуге де, кешкі тойға да.","ru":"Пиджак с мягким плечом и прямые свободные брюки. Шерсть цвета горького шоколада выглядит торжественно даже с белой рубашкой без галстука: и на дневную встречу, и на вечерний той.","en":"A soft-shouldered jacket with straight, easy trousers. Dark chocolate wool looks dressed-up even with an open white shirt: a daytime meeting or an evening celebration."}'::jsonb, '{"kk":"100% меринос жүні","ru":"100% шерсть мериноса","en":"100% merino wool"}'::jsonb, '{"kk":"Қою қоңыр","ru":"Тёмно-коричневый","en":"Dark brown"}'::jsonb, '[{"s":"S","ok":true},{"s":"M","ok":true},{"s":"L","ok":true},{"s":"XL","ok":true},{"s":"XXL","ok":true}]'::jsonb, '["assets/img/products/orda-1.jpg","assets/img/products/orda-2.jpg","assets/img/products/orda-3.jpg","assets/img/products/orda-4.jpg"]'::jsonb),
  ('sarai', 'classic', 'SEMSER SARAI', 34900, false, true, 30, '{"kk":"Мақта көйлек","ru":"Хлопковая рубашка","en":"Cotton shirt"}'::jsonb, '{"kk":"Тығыз мақтадан тігілген ақ көйлек. Жағасы галстуксыз да пішінін сақтайды, жеңі білекке дәл келеді. Костюмнің астына да, джинсымен де киюге болады.","ru":"Белая рубашка из плотного хлопка. Воротник держит форму и без галстука, рукав точно по запястью. Под костюм и с джинсами.","en":"A white shirt in dense cotton. The collar holds its shape without a tie and the sleeve ends right at the wrist. Wear it under a suit or with denim."}'::jsonb, '{"kk":"100% мақта","ru":"100% хлопок","en":"100% cotton"}'::jsonb, '{"kk":"Ақ","ru":"Белый","en":"White"}'::jsonb, '[{"s":"S","ok":true},{"s":"M","ok":true},{"s":"L","ok":true},{"s":"XL","ok":true},{"s":"XXL","ok":true}]'::jsonb, '["assets/img/products/sarai-1.jpg","assets/img/products/sarai-2.jpg"]'::jsonb),
  ('bastau', 'sport', 'SEMSER BASTAU', 39900, true, true, 40, '{"kk":"Қалың худи","ru":"Плотное худи","en":"Heavyweight hoodie"}'::jsonb, '{"kk":"Тығыз футер матадан тігілген еркін пішінді худи. Капюшоны екі қабатты, жуғаннан кейін созылмайды. Жаттығуға барғанда да, демалыс күні де ыңғайлы.","ru":"Свободное худи из плотного футера. Двойной капюшон, не растягивается после стирки. Удобно и по дороге на тренировку, и в выходной.","en":"A relaxed hoodie in dense loopback fleece. Double-layer hood that keeps its shape after washing. Made for the gym run and the slow weekend."}'::jsonb, '{"kk":"100% мақта, 420 г/м²","ru":"100% хлопок, 420 г/м²","en":"100% cotton, 420 gsm"}'::jsonb, '{"kk":"Түйе жүні","ru":"Кэмел","en":"Camel"}'::jsonb, '[{"s":"S","ok":true},{"s":"M","ok":true},{"s":"L","ok":true},{"s":"XL","ok":true},{"s":"XXL","ok":true}]'::jsonb, '["assets/img/products/bastau-1.jpg","assets/img/products/bastau-2.jpg"]'::jsonb),
  ('dala', 'sport', 'SEMSER DALA', 46900, false, true, 50, '{"kk":"Флис куртка","ru":"Флисовая куртка","en":"Fleece jacket"}'::jsonb, '{"kk":"Қалың, жұмсақ флистен тігілген куртка. Жаттығудан кейін, таудағы салқын кеште немесе қала ішінде жеңіл сырт киім ретінде жылытады.","ru":"Куртка из толстого мягкого флиса. Греет после тренировки, прохладным вечером в горах или как лёгкая верхняя одежда в городе.","en":"A jacket in thick, soft pile fleece. Keeps you warm after training, on a cool mountain evening or as a light layer in town."}'::jsonb, '{"kk":"100% полиэстер, шерпа флис","ru":"100% полиэстер, флис шерпа","en":"100% polyester sherpa fleece"}'::jsonb, '{"kk":"Сүтті ақ","ru":"Молочный","en":"Ecru"}'::jsonb, '[{"s":"S","ok":true},{"s":"M","ok":true},{"s":"L","ok":true},{"s":"XL","ok":true},{"s":"XXL","ok":true}]'::jsonb, '["assets/img/products/dala-1.jpg","assets/img/products/dala-2.jpg"]'::jsonb),
  ('samal', 'sport', 'SEMSER SAMAL', 69900, true, true, 60, '{"kk":"Жеңіл пуховик","ru":"Лёгкий пуховик","en":"Light puffer jacket"}'::jsonb, '{"kk":"Жеңіл, бірақ жылы пуховик. Жоғары жағасы желден қорғайды, мата ылғал өткізбейді. Жиналған күйде рюкзакқа сыяды — қалаға да, тауға да.","ru":"Лёгкий, но тёплый пуховик. Высокий воротник защищает от ветра, ткань отталкивает влагу. В сложенном виде помещается в рюкзак — для города и гор.","en":"Light yet warm. The high collar blocks the wind and the shell repels moisture. Packs into a backpack for city days and mountain trips."}'::jsonb, '{"kk":"Нейлон, 90/10 мамық","ru":"Нейлон, пух 90/10","en":"Nylon, 90/10 down fill"}'::jsonb, '{"kk":"Құм","ru":"Песочный","en":"Sand"}'::jsonb, '[{"s":"S","ok":true},{"s":"M","ok":true},{"s":"L","ok":true},{"s":"XL","ok":true},{"s":"XXL","ok":true}]'::jsonb, '["assets/img/products/samal-1.jpg","assets/img/products/samal-2.jpg"]'::jsonb),
  ('turan', 'casual', 'SEMSER TURAN', 119900, true, true, 70, '{"kk":"Замша куртка","ru":"Замшевая куртка","en":"Suede jacket"}'::jsonb, '{"kk":"Жұмсақ табиғи замшадан тігілген қысқа куртка. Уақыт өте келе түсі тереңдей түседі. Футболканың да, көйлектің де үстінен киюге болады.","ru":"Короткая куртка из мягкой натуральной замши. Со временем цвет становится только глубже. Поверх футболки или рубашки.","en":"A cropped jacket in soft natural suede that only deepens in colour with wear. Over a tee or a shirt."}'::jsonb, '{"kk":"100% табиғи замша","ru":"100% натуральная замша","en":"100% natural suede"}'::jsonb, '{"kk":"Темекі","ru":"Табачный","en":"Tobacco"}'::jsonb, '[{"s":"S","ok":true},{"s":"M","ok":true},{"s":"L","ok":true},{"s":"XL","ok":true},{"s":"XXL","ok":true}]'::jsonb, '["assets/img/products/turan-1.jpg","assets/img/products/turan-2.jpg","assets/img/products/turan-3.jpg"]'::jsonb),
  ('arna', 'casual', 'SEMSER ARNA', 38900, false, true, 80, '{"kk":"Меринос водолазка","ru":"Водолазка из мериноса","en":"Merino roll-neck"}'::jsonb, '{"kk":"Жұқа меринос жүнінен тоқылған водолазка. Денені қышымайды, пиджактың астына да, жалғыз да киюге болады.","ru":"Тонкая водолазка из мериноса. Не колется, носится под пиджак или сама по себе.","en":"A fine-gauge merino roll-neck. It doesn''t itch and works under a jacket or on its own."}'::jsonb, '{"kk":"100% меринос жүні","ru":"100% шерсть мериноса","en":"100% merino wool"}'::jsonb, '{"kk":"Даршын","ru":"Корица","en":"Cinnamon"}'::jsonb, '[{"s":"S","ok":true},{"s":"M","ok":true},{"s":"L","ok":true},{"s":"XL","ok":true},{"s":"XXL","ok":true}]'::jsonb, '["assets/img/products/arna-1.jpg","assets/img/products/arna-2.jpg"]'::jsonb),
  ('keruen', 'casual', 'SEMSER KERUEN', 36900, false, true, 90, '{"kk":"Чинос шалбар","ru":"Брюки чинос","en":"Chino trousers"}'::jsonb, '{"kk":"Тік пішінді мақта чинос. Ақ көйлекпен де, свитермен де үйлеседі. Белінде жасырын силикон жолақ — көйлек шықпайды.","ru":"Хлопковые чинос прямого кроя. Сочетаются и с белой рубашкой, и со свитером. Силиконовая полоска на поясе держит заправленную рубашку.","en":"Straight-leg cotton chinos that pair with a white shirt or a sweater. A silicone strip inside the waistband keeps a tucked shirt in place."}'::jsonb, '{"kk":"98% мақта, 2% эластан","ru":"98% хлопок, 2% эластан","en":"98% cotton, 2% elastane"}'::jsonb, '{"kk":"Хаки-құм","ru":"Бежевый хаки","en":"Khaki"}'::jsonb, '[{"s":"S","ok":true},{"s":"M","ok":true},{"s":"L","ok":true},{"s":"XL","ok":true},{"s":"XXL","ok":true}]'::jsonb, '["assets/img/products/keruen-1.jpg","assets/img/products/keruen-2.jpg"]'::jsonb)
on conflict (id) do nothing;

-- 6. Сайт баптаулары (WhatsApp нөмірі)
create table if not exists public.settings (
  key        text primary key,
  value      text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.settings enable row level security;

drop policy if exists "settings: read" on public.settings;
create policy "settings: read" on public.settings
  for select using (true);

drop policy if exists "settings: admin write" on public.settings;
create policy "settings: admin write" on public.settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.settings to anon, authenticated;
grant insert, update, delete on public.settings to authenticated;

-- WhatsApp нөмірі: тек цифрлар, ел кодымен (Қазақстан — 7)
insert into public.settings (key, value) values ('whatsapp', '77000000000')
on conflict (key) do nothing;
