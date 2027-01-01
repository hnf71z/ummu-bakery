-- Tempat menyimpan saran di menu AI Insight.
-- Jalankan sekali di SQL Editor, setelah 0002_dashboard.sql.

begin;

-- Hanya saran terbaru yang disimpan, jadi tabelnya selalu berisi paling banyak satu baris.
create table public.saran_ai (
  id smallint primary key default 1 check (id = 1),
  isi jsonb not null check (jsonb_typeof(isi) = 'object'),
  disusun_at timestamptz not null default now()
);

alter table public.saran_ai enable row level security;

revoke all on public.saran_ai from public, anon, authenticated;
grant select, insert, update on public.saran_ai to authenticated;

create policy "Admin melihat saran" on public.saran_ai
  for select to authenticated using ((select public.is_admin()));
create policy "Admin menyimpan saran pertama" on public.saran_ai
  for insert to authenticated with check ((select public.is_admin()));
create policy "Admin mengganti saran" on public.saran_ai
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

commit;
