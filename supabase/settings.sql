-- SEMSER PREMIUM — сайт баптаулары (WhatsApp нөмірі т.б.).
-- Supabase → SQL Editor → New query → осы файлды қойып, Run басыңыз. Бір рет орындалады.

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
