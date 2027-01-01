-- Skema toko: produk, pesanan, dan akses admin.
-- Jalankan sekali di Supabase: SQL Editor > New query > tempel seluruh isi berkas ini > Run.

-- ---------------------------------------------------------------- Tabel

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,60}$'),
  nama text not null check (char_length(nama) between 1 and 80),
  deskripsi text not null default '',
  harga integer not null check (harga >= 0),
  foto_url text not null default '',
  kategori text not null default '',
  stok integer not null default 0 check (stok >= 0),
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  nama_pelanggan text not null check (char_length(nama_pelanggan) between 2 and 80),
  no_hp text not null check (no_hp ~ '^62[0-9]{8,13}$'),
  alamat text not null check (char_length(alamat) between 10 and 400),
  catatan text not null default '' check (char_length(catatan) <= 300),
  total bigint not null check (total >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'dibayar', 'disiapkan', 'selesai', 'batal')),
  created_at timestamptz not null default now()
);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  qty integer not null check (qty between 1 and 50),
  harga_satuan integer not null check (harga_satuan >= 0),
  unique (order_id, product_id)
);

create index orders_created_at_idx on public.orders (created_at desc);
create index orders_no_hp_idx on public.orders (no_hp, created_at desc);
create index order_items_product_id_idx on public.order_items (product_id);

-- Akun Supabase Auth yang boleh melihat dan mengubah pesanan.
create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Hak akses

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.admin_users enable row level security;

-- Hak tabel dibuat sesempit mungkin, lalu RLS menyaring barisnya.
revoke all on public.products, public.orders, public.order_items, public.admin_users from anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant select on public.orders, public.order_items, public.admin_users to authenticated;
grant update (status) on public.orders to authenticated;

create policy "Pengunjung melihat produk aktif" on public.products
  for select to anon using (aktif);
create policy "Akun masuk melihat produk aktif, admin melihat semua" on public.products
  for select to authenticated using (aktif or (select public.is_admin()));
create policy "Admin menambah produk" on public.products
  for insert to authenticated with check ((select public.is_admin()));
create policy "Admin mengubah produk" on public.products
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admin menghapus produk" on public.products
  for delete to authenticated using ((select public.is_admin()));

create policy "Admin melihat pesanan" on public.orders
  for select to authenticated using ((select public.is_admin()));
create policy "Admin mengubah status pesanan" on public.orders
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admin melihat isi pesanan" on public.order_items
  for select to authenticated using ((select public.is_admin()));
create policy "Akun melihat status adminnya sendiri" on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- Pesanan baru

-- Pengunjung tidak bisa menulis ke tabel orders secara langsung. Fungsi ini yang menulis,
-- dengan harga dari tabel products, sehingga total tidak bisa diubah dari browser.
create function public.buat_pesanan(p_nama text, p_no_hp text, p_alamat text, p_catatan text, p_items jsonb)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid := gen_random_uuid();
  v_rincian text;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'items_tidak_valid';
  end if;

  if (select count(*) from public.orders
      where no_hp = p_no_hp and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'terlalu_sering';
  end if;

  if exists (
    select 1 from jsonb_to_recordset(p_items) as i(slug text, qty integer)
    left join public.products p on p.slug = i.slug and p.aktif
    where p.id is null or i.qty is null
  ) then
    raise exception 'produk_tidak_ada';
  end if;

  select string_agg(p.nama || ' tersisa ' || p.stok, ', ' order by p.nama) into v_rincian
  from (
    select i.slug, sum(i.qty) as qty
    from jsonb_to_recordset(p_items) as i(slug text, qty integer)
    group by i.slug
  ) d
  join public.products p on p.slug = d.slug
  where d.qty > p.stok;
  if v_rincian is not null then
    raise exception 'stok_kurang' using detail = v_rincian;
  end if;

  -- Satu perintah, supaya total dan isi nota memakai harga yang sama walau admin sedang mengubahnya.
  -- Urutan roti di nota mengikuti urutan di keranjang.
  with isi as (
    select p.id, p.harga, sum(i.qty) as qty, min(i.urutan) as urutan
    from rows from (jsonb_to_recordset(p_items) as (slug text, qty integer)) with ordinality as i(slug, qty, urutan)
    join public.products p on p.slug = i.slug
    group by p.id
  ), nota as (
    insert into public.orders (id, nama_pelanggan, no_hp, alamat, catatan, total)
    select v_id, btrim(p_nama), p_no_hp, btrim(p_alamat), coalesce(btrim(p_catatan), ''), sum(qty * harga) from isi
  )
  insert into public.order_items (order_id, product_id, qty, harga_satuan)
  select v_id, id, qty, harga from isi order by urutan;

  return v_id;
end;
$$;

-- Nota untuk siapa pun yang memegang tautannya. Nomor HP dan alamat sengaja tidak dikembalikan.
create function public.lihat_pesanan(p_id uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', o.id,
    'nama_pelanggan', o.nama_pelanggan,
    'catatan', o.catatan,
    'total', o.total,
    'status', o.status,
    'created_at', o.created_at,
    'items', (
      select jsonb_agg(jsonb_build_object(
        'slug', p.slug, 'nama', p.nama, 'qty', i.qty, 'harga_satuan', i.harga_satuan) order by i.id)
      from public.order_items i join public.products p on p.id = i.product_id
      where i.order_id = o.id
    )
  )
  from public.orders o where o.id = p_id;
$$;

revoke all on function public.buat_pesanan(text, text, text, text, jsonb) from public;
revoke all on function public.lihat_pesanan(uuid) from public;
grant execute on function public.buat_pesanan(text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.lihat_pesanan(uuid) to anon, authenticated;

-- ---------------------------------------------------------------- Stok

-- Stok berkurang saat admin menandai pesanan sudah dibayar, dan kembali saat pesanan dibatalkan.
create function public.atur_stok() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_dulu boolean := old.status in ('dibayar', 'disiapkan', 'selesai');
  v_kini boolean := new.status in ('dibayar', 'disiapkan', 'selesai');
  v_rincian text;
begin
  if v_kini and not v_dulu then
    perform 1 from public.products p
      join public.order_items i on i.product_id = p.id
      where i.order_id = new.id order by p.id for update of p;
    select string_agg(p.nama || ' tersisa ' || p.stok, ', ' order by p.nama) into v_rincian
      from public.order_items i join public.products p on p.id = i.product_id
      where i.order_id = new.id and i.qty > p.stok;
    if v_rincian is not null then
      raise exception 'stok_kurang' using detail = v_rincian;
    end if;
    update public.products p set stok = p.stok - i.qty
      from public.order_items i where i.order_id = new.id and i.product_id = p.id;
  elsif v_dulu and not v_kini then
    update public.products p set stok = p.stok + i.qty
      from public.order_items i where i.order_id = new.id and i.product_id = p.id;
  end if;
  return new;
end;
$$;

revoke all on function public.atur_stok() from public, anon, authenticated;

create trigger orders_atur_stok
  before update of status on public.orders
  for each row when (old.status is distinct from new.status)
  execute function public.atur_stok();

-- ---------------------------------------------------------------- Foto produk

insert into storage.buckets (id, name, public) values ('products', 'products', true)
on conflict (id) do nothing;

create policy "Admin mengunggah foto produk" on storage.objects
  for insert to authenticated with check (bucket_id = 'products' and (select public.is_admin()));
create policy "Admin melihat berkas foto produk" on storage.objects
  for select to authenticated using (bucket_id = 'products' and (select public.is_admin()));
create policy "Admin mengganti foto produk" on storage.objects
  for update to authenticated using (bucket_id = 'products' and (select public.is_admin()))
  with check (bucket_id = 'products' and (select public.is_admin()));
create policy "Admin menghapus foto produk" on storage.objects
  for delete to authenticated using (bucket_id = 'products' and (select public.is_admin()));

-- ---------------------------------------------------------------- Data awal

-- Harga dan stok ini contoh. Ganti di Table Editor > products.
insert into public.products (id, slug, nama, deskripsi, harga, foto_url, kategori, stok, created_at) values
  (
    '5b0c1f0e-6a55-4c3e-9d57-0a4f5f6d1a01', 'croissant', 'Croissant',
    'Berlapis-lapis, kulitnya cokelat keemasan dan mengilap. Ujungnya digulung rapat, bagian tengahnya gemuk.',
    18000, '/roti/croissant-potong.webp', 'Roti', 24, now()
  ),
  (
    '5b0c1f0e-6a55-4c3e-9d57-0a4f5f6d1a02', 'brownies', 'Brownies',
    'Cokelat pekat dengan remah yang padat. Di atasnya ada lapisan cokelat, taburan kacang, dan satu bola cokelat.',
    25000, '/roti/brownies-bola-potong.webp', 'Kue', 16, now() + interval '1 second'
  ),
  (
    '5b0c1f0e-6a55-4c3e-9d57-0a4f5f6d1a03', 'bun-keju-stroberi', 'Bun Keju Stroberi',
    'Bun lembut berbalut taburan remah mentega. Tengahnya cekung berisi krim keju putih dan selai stroberi merah mengilap.',
    20000, '/roti/bun-keju-stroberi.webp', 'Roti', 20, now() + interval '2 seconds'
  ),
  (
    '5b0c1f0e-6a55-4c3e-9d57-0a4f5f6d1a04', 'cookie-cokelat', 'Cookie Cokelat',
    'Cookie cokelat tebal dengan permukaan retak. Di atasnya ada potongan cokelat susu dan taburan garam laut.',
    15000, '/roti/cookie-cokelat.webp', 'Kue', 24, now() + interval '3 seconds'
  );
