-- Dashboard: tanggal dan cara terima, asal pesanan, waktu bayar, dan pesanan yang dicatat admin.
-- Jalankan sekali di Supabase setelah 0001_init.sql: SQL Editor > New query > tempel seluruh isi berkas ini > Run.

begin;

-- ---------------------------------------------------------------- Kolom baru

alter table public.orders
  add column cara_terima text not null default 'kirim' check (cara_terima in ('kirim', 'ambil')),
  add column tanggal_terima date,
  add column asal text not null default 'situs' check (asal in ('situs', 'whatsapp', 'telepon', 'toko')),
  add column dibayar_at timestamptz,
  -- Saat pesanan selesai atau dibatalkan.
  add column ditutup_at timestamptz;

-- Pesanan lama belum punya tanggal dan waktu bayar, jadi dipakai waktu pemesanannya.
update public.orders set
  tanggal_terima = (created_at at time zone 'Asia/Jakarta')::date,
  dibayar_at = case when status in ('dibayar', 'disiapkan', 'selesai') then created_at end,
  ditutup_at = case when status in ('selesai', 'batal') then created_at end;
alter table public.orders alter column tanggal_terima set not null;

-- Pesanan yang dicatat admin boleh tanpa nomor HP, dan alamatnya boleh singkat.
alter table public.orders drop constraint orders_no_hp_check;
alter table public.orders drop constraint orders_alamat_check;
alter table public.orders
  add constraint orders_no_hp_check check (no_hp ~ '^62[0-9]{8,13}$' or (no_hp = '' and asal <> 'situs')),
  add constraint orders_alamat_check check (
    case
      when cara_terima = 'ambil' then alamat = ''
      when asal = 'situs' then char_length(alamat) between 10 and 400
      else char_length(alamat) between 3 and 400
    end
  );

create index orders_papan_idx on public.orders (tanggal_terima, created_at)
  where status in ('pending', 'dibayar', 'disiapkan');
create index orders_ditutup_at_idx on public.orders (ditutup_at desc) where ditutup_at is not null;
create index orders_dibayar_at_idx on public.orders (dibayar_at) where dibayar_at is not null;

-- ---------------------------------------------------------------- Pesanan baru

-- Dipakai oleh buat_pesanan dan catat_pesanan. Tidak bisa dipanggil langsung dari luar.
create function public.simpan_pesanan(
  p_nama text, p_no_hp text, p_alamat text, p_catatan text, p_items jsonb,
  p_cara text, p_tanggal date, p_asal text, p_cek_stok boolean
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid := gen_random_uuid();
  v_hari_ini date := (now() at time zone 'Asia/Jakarta')::date;
  v_rincian text;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'items_tidak_valid';
  end if;
  if p_tanggal is null or p_tanggal not between v_hari_ini and v_hari_ini + 60 then
    raise exception 'tanggal_tidak_valid';
  end if;

  if exists (
    select 1 from jsonb_to_recordset(p_items) as i(slug text, qty integer)
    left join public.products p on p.slug = i.slug and p.aktif
    where p.id is null or i.qty is null
  ) then
    raise exception 'produk_tidak_ada';
  end if;

  -- Semua tanggal memakai angka stok yang sama.
  if p_cek_stok then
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
  end if;

  -- Satu perintah, supaya total dan isi nota memakai harga yang sama walau admin sedang mengubahnya.
  -- Urutan roti di nota mengikuti urutan di keranjang.
  with isi as (
    select p.id, p.harga, sum(i.qty) as qty, min(i.urutan) as urutan
    from rows from (jsonb_to_recordset(p_items) as (slug text, qty integer)) with ordinality as i(slug, qty, urutan)
    join public.products p on p.slug = i.slug
    group by p.id
  ), nota as (
    insert into public.orders (id, nama_pelanggan, no_hp, alamat, catatan, total, cara_terima, tanggal_terima, asal)
    select v_id, btrim(p_nama), coalesce(p_no_hp, ''),
      case when p_cara = 'ambil' then '' else btrim(coalesce(p_alamat, '')) end,
      coalesce(btrim(p_catatan), ''), sum(qty * harga), p_cara, p_tanggal, p_asal
    from isi
  )
  insert into public.order_items (order_id, product_id, qty, harga_satuan)
  select v_id, id, qty, harga from isi order by urutan;

  return v_id;
end;
$$;

-- Dari situs. Versi lama tanpa tanggal dihapus supaya tidak ada pesanan tanpa tanggal terima.
drop function public.buat_pesanan(text, text, text, text, jsonb);
create function public.buat_pesanan(
  p_nama text, p_no_hp text, p_alamat text, p_catatan text, p_items jsonb, p_cara text, p_tanggal date
) returns uuid
language plpgsql security definer set search_path = ''
as $$
begin
  if (select count(*) from public.orders
      where no_hp = p_no_hp and asal = 'situs' and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'terlalu_sering';
  end if;
  return public.simpan_pesanan(p_nama, p_no_hp, p_alamat, p_catatan, p_items, p_cara, p_tanggal, 'situs', true);
end;
$$;

-- Dari dashboard, untuk pembeli yang memesan lewat WhatsApp, telepon, atau datang ke toko.
-- Pesanan yang belum dibayar boleh melebihi stok, karena rotinya bisa dibuat dulu. Stok diperiksa saat dibayar.
create function public.catat_pesanan(
  p_nama text, p_no_hp text, p_alamat text, p_catatan text, p_items jsonb, p_cara text, p_tanggal date,
  p_asal text, p_status text
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'bukan_admin';
  end if;
  if p_asal is null or p_asal = 'situs' or p_status is null or p_status not in ('pending', 'dibayar', 'selesai') then
    raise exception 'isian_tidak_valid';
  end if;
  v_id := public.simpan_pesanan(p_nama, p_no_hp, p_alamat, p_catatan, p_items, p_cara, p_tanggal, p_asal, false);
  if p_status <> 'pending' then
    update public.orders set status = p_status where id = v_id;
  end if;
  return v_id;
end;
$$;

-- Nota untuk siapa pun yang memegang tautannya. Nomor HP dan alamat sengaja tidak dikembalikan.
create or replace function public.lihat_pesanan(p_id uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', o.id,
    'nama_pelanggan', o.nama_pelanggan,
    'catatan', o.catatan,
    'total', o.total,
    'status', o.status,
    'cara_terima', o.cara_terima,
    'tanggal_terima', o.tanggal_terima,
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

revoke all on function public.simpan_pesanan(text, text, text, text, jsonb, text, date, text, boolean)
  from public, anon, authenticated;
revoke all on function public.buat_pesanan(text, text, text, text, jsonb, text, date) from public;
revoke all on function public.catat_pesanan(text, text, text, text, jsonb, text, date, text, text) from public, anon;
grant execute on function public.buat_pesanan(text, text, text, text, jsonb, text, date) to anon, authenticated;
grant execute on function public.catat_pesanan(text, text, text, text, jsonb, text, date, text, text) to authenticated;

-- ---------------------------------------------------------------- Stok dan waktu bayar

-- Sama seperti sebelumnya, ditambah waktu bayar dan waktu ditutup.
create or replace function public.atur_stok() returns trigger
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

  -- Pesanan yang batal tetap menyimpan waktu bayarnya. Kalau pembatalannya diurungkan, bulan pendapatannya tidak berubah.
  if v_kini then
    new.dibayar_at := coalesce(old.dibayar_at, now());
  elsif new.status = 'pending' then
    new.dibayar_at := null;
  end if;
  new.ditutup_at := case when new.status in ('selesai', 'batal') then now() end;
  return new;
end;
$$;

-- ---------------------------------------------------------------- Pendapatan

-- Penjualan per hari menurut tanggal bayar di WIB. Memakai hak pemanggilnya, jadi RLS hanya memberi isi kepada admin.
create function public.rekap_harian(p_dari date, p_sampai date)
returns table (tanggal date, nota bigint, isi jsonb)
language sql stable security invoker set search_path = ''
as $$
  with terbayar as (
    select o.id, (o.dibayar_at at time zone 'Asia/Jakarta')::date as tanggal
    from public.orders o
    where o.status in ('dibayar', 'disiapkan', 'selesai')
      and o.dibayar_at >= p_dari::timestamp at time zone 'Asia/Jakarta'
      and o.dibayar_at < (p_sampai + 1)::timestamp at time zone 'Asia/Jakarta'
  ), per_produk as (
    select t.tanggal, p.slug, p.nama, p.created_at, sum(i.qty) as qty, sum(i.qty::bigint * i.harga_satuan) as uang
    from terbayar t
    join public.order_items i on i.order_id = t.id
    join public.products p on p.id = i.product_id
    group by t.tanggal, p.id
  )
  select h.tanggal, h.nota, (
    select jsonb_agg(jsonb_build_object('slug', x.slug, 'nama', x.nama, 'qty', x.qty, 'uang', x.uang) order by x.created_at)
    from per_produk x where x.tanggal = h.tanggal
  )
  from (select t.tanggal, count(*) as nota from terbayar t group by t.tanggal) h
  order by h.tanggal;
$$;

revoke all on function public.rekap_harian(date, date) from public, anon;
grant execute on function public.rekap_harian(date, date) to authenticated;

commit;
