import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  MathUtils,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  type Texture,
} from "three";
import { rupiah } from "@/lib/format";
import { toko } from "@/lib/toko";
import type { Aset, NamaRoti } from "./aset";
import { useBahan } from "./bahan";
import { gabung, kotak, putar, rusuk, taruh, tebalkan } from "./geometri";
import { useAdegan } from "./keadaan";
import { useIsiTiba } from "./perjalanan";
import { letakkan, letakKosong, SusunRoti } from "./susun-roti";
import { MEJA, URUTAN } from "./tata";
import { tulisan } from "./tekstur";

const { x, z, l, d, t } = MEJA;
const DEPAN = z + d / 2;
const ATAS = t + 0.022;
const NAMPAN: [number, number, number] = [x - 0.02, ATAS, z + 0.19];
const MESIN: [number, number, number] = [x + 0.38, ATAS, z - 0.04];
/** Roti terbanyak yang muat di nampan. Sisanya tetap tercatat di nota. */
const MUAT = 8;

/** Mesin kasir tua. Tombolnya menghadap kasir, jendela harganya menghadap pembeli. */
function mesinKasir() {
  const sisi = new Shape();
  sisi.moveTo(-0.15, 0);
  sisi.lineTo(0.13, 0);
  sisi.lineTo(0.13, 0.26);
  sisi.lineTo(0.02, 0.26);
  sisi.lineTo(-0.15, 0.09);
  sisi.lineTo(-0.15, 0);
  // Bentuk digambar dari samping, lalu diputar supaya tebalnya menjadi lebar mesin.
  const badan = tebalkan(sisi, 0.3, 0.016, 3).translate(0, 0, -0.15).rotateY(-Math.PI / 2);
  const diMeja = <G extends BoxGeometry | CylinderGeometry | ReturnType<typeof kotak>>(g: G) =>
    g.rotateY(-0.62).translate(...MESIN);

  const tombol = [];
  const lereng = Math.atan2(0.17, 0.17);
  for (let baris = 0; baris < 4; baris++) {
    for (let k = 0; k < 5; k++) {
      const s = 0.03 + baris * 0.05;
      tombol.push(
        diMeja(
          taruh(
            new CylinderGeometry(0.0135, 0.0135, 0.022, 14),
            [-0.1 + k * 0.05, 0.094 + s * Math.sin(lereng) + 0.006, -0.156 + s * Math.cos(lereng) - 0.006],
            [-(Math.PI / 2 - lereng)],
          ),
        ),
      );
    }
  }
  return {
    badan: [
      diMeja(taruh(kotak(0.34, 0.1, 0.32, 0.014), [0, 0.05, 0])),
      diMeja(taruh(badan, [0, 0.1, 0])),
    ],
    tombol,
    logam: [
      diMeja(taruh(kotak(0.12, 0.014, 0.014, 0.006), [0, 0.055, -0.168])),
      diMeja(taruh(kotak(0.24, 0.02, 0.012, 0.005), [0, 0.105, 0.162])),
      diMeja(rusuk([0.16, 0.2, 0.02], [0.215, 0.2, 0.02], 0.009)),
      diMeja(rusuk([0.21, 0.2, 0.02], [0.21, 0.3, -0.03], 0.007)),
    ],
    jendela: [diMeja(taruh(kotak(0.26, 0.09, 0.05, 0.012), [0, 0.415, 0.06]))],
    layar: diMeja(taruh(new PlaneGeometry(0.22, 0.06), [0, 0.415, 0.0865])),
    kenop: [diMeja(taruh(kotak(0.03, 0.03, 0.03, 0.014), [0.21, 0.31, -0.035]))],
  };
}

function buatBentuk() {
  const mesin = mesinKasir();
  return {
    kayu: gabung([taruh(kotak(l + 0.05, 0.044, d + 0.06, 0.014), [x, t, z])]),
    kayuTua: gabung([taruh(kotak(l - 0.02, 0.09, d - 0.06, 0.01), [x, 0.045, z - 0.02])]),
    putih: gabung([taruh(kotak(l, t - 0.11, d, 0.022), [x, 0.09 + (t - 0.11) / 2, z]), ...mesin.kenop]),
    tegel: taruh(new PlaneGeometry(l - 0.12, t - 0.27), [x, 0.09 + (t - 0.11) / 2, DEPAN + 0.004]),
    merahMuda: gabung([
      ...mesin.badan,
      // Nampan belanjaan.
      taruh(kotak(0.46, 0.012, 0.3, 0.006), [NAMPAN[0], ATAS + 0.006, NAMPAN[2]]),
      ...[-1, 1].flatMap((s) => [
        taruh(kotak(0.47, 0.026, 0.012, 0.005), [NAMPAN[0], ATAS + 0.014, NAMPAN[2] + s * 0.149]),
        taruh(kotak(0.012, 0.026, 0.3, 0.005), [NAMPAN[0] + s * 0.229, ATAS + 0.014, NAMPAN[2]]),
      ]),
    ]),
    enamel: gabung(mesin.tombol),
    logam: gabung([
      ...mesin.logam,
      // Bel meja.
      taruh(
        putar(
          [
            [0.052, 0],
            [0.05, 0.016],
            [0.034, 0.036],
            [0.012, 0.045],
            [0.008, 0.056],
            [0, 0.058],
          ],
          24,
        ),
        [x - 0.45, ATAS, z + 0.2],
      ),
    ]),
    gelap: gabung(mesin.jendela),
    layar: mesin.layar,
    nota: gabung(
      Array.from({ length: 5 }, (_, i) =>
        taruh(new BoxGeometry(0.13, 0.003, 0.18), [x - 0.1, ATAS + 0.002 + i * 0.003, z - 0.2], [0, 0.06 + i * 0.02, 0]),
      ),
    ),
    kantong: gabung([
      taruh(kotak(0.24, 0.31, 0.13, 0.012), [0, 0.155, 0]),
      taruh(kotak(0.24, 0.04, 0.06, 0.012), [0, 0.318, -0.01], [-0.2]),
    ]),
    labelKantong: taruh(new PlaneGeometry(0.17, 0.115), [0, 0.15, 0.0665]),
  };
}

/** Isi nampan mengikuti keranjang, dibagi rata kalau jenisnya lebih dari satu. */
function isiNampan(keranjang: Record<string, number>) {
  const letak = letakKosong();
  const jumlah = { croissant: keranjang.croissant ?? 0, brownies: keranjang.brownies ?? 0 };
  const antrean: NamaRoti[] = [];
  let [c, b] = [jumlah.croissant, jumlah.brownies];
  while (antrean.length < MUAT && c + b > 0) {
    if (c > 0) {
      antrean.push("croissant");
      c--;
    }
    if (b > 0 && antrean.length < MUAT) {
      antrean.push(b % 2 ? "brownies-bola" : "brownies-panjang");
      b--;
    }
  }
  antrean.forEach((jenis, i) => {
    const kolom = i % 4;
    const baris = Math.floor(i / 4);
    letak[jenis].push(
      letakkan(jenis, [NAMPAN[0] - 0.165 + kolom * 0.11, ATAS + 0.012, NAMPAN[2] + 0.07 - baris * 0.13], 0.118, {
        hadap: ((i * 37) % 10) * 0.05 - 0.22,
        rebah: 0.5,
      }),
    );
  });
  return letak;
}

/** Layar mesin kasir menampilkan total belanja, sama dengan yang ada di nota. */
function useLayar(isi: Record<string, number>, harga: Record<string, number>) {
  const total = Object.entries(isi).reduce((t, [slug, qty]) => t + (harga[slug] ?? 0) * qty, 0);
  const bahan = useMemo(
    () =>
      new MeshStandardMaterial({
        map: tulisan([rupiah(total)], { l: 384, t: 105, latar: "#0a1612", huruf: "#f7b93e", garis: "", ukuran: 0.74 }),
        roughness: 0.2,
      }),
    [total],
  );
  useEffect(
    () => () => {
      bahan.map?.dispose();
      bahan.dispose();
    },
    [bahan],
  );
  return bahan;
}

export function Meja({ aset, harga }: { aset: Aset; harga: Record<string, number> }) {
  const bahan = useBahan();
  const isi = useIsiTiba();
  const layar = useLayar(isi, harga);
  const bentuk = useMemo(() => buatBentuk(), []);
  const selesai = useAdegan((s) => s.stasiun === "selesai");
  const kantong = useRef<Group>(null);
  const letak = useMemo(() => (selesai ? letakKosong() : isiNampan(isi)), [isi, selesai]);
  const kunci = Object.values(letak)
    .map((m: Matrix4[]) => m.length)
    .join("-");

  const khusus = useMemo(() => {
    const tegelMeja: Texture = aset.tegel.clone();
    tegelMeja.repeat.set(3, 2);
    return {
      tegel: new MeshStandardMaterial({ map: tegelMeja, roughness: 0.35 }),
      label: new MeshStandardMaterial({
        map: tulisan(toko.nama.split(" "), { l: 384, t: 260, latar: "#f8c6cf", ukuran: 0.4 }),
        roughness: 0.9,
      }),
    };
  }, [aset]);

  useEffect(
    () => () => {
      Object.values(bentuk).forEach((g) => g.dispose());
      Object.values(khusus).forEach((b) => {
        b.map?.dispose();
        b.dispose();
      });
    },
    [bentuk, khusus],
  );

  // Kantong kertas muncul di atas nampan begitu pesanan jadi.
  useFrame((_, delta) => {
    const k = kantong.current;
    if (!k) return;
    const skala = MathUtils.damp(k.scale.y, selesai ? 1 : 0, 7, Math.min(delta, 0.05));
    k.scale.set(0.6 + skala * 0.4, Math.max(skala, 0.001), 0.6 + skala * 0.4);
    k.visible = skala > 0.02;
  });

  return (
    <group>
      <mesh geometry={bentuk.kayu} material={bahan.kayu} castShadow receiveShadow />
      <mesh geometry={bentuk.kayuTua} material={bahan.kayuTua} />
      <mesh geometry={bentuk.putih} material={bahan.putih} castShadow receiveShadow />
      <mesh geometry={bentuk.tegel} material={khusus.tegel} renderOrder={URUTAN.papan} receiveShadow />
      <mesh geometry={bentuk.merahMuda} material={bahan.merahMuda} castShadow receiveShadow />
      <mesh geometry={bentuk.enamel} material={bahan.semen} />
      <mesh geometry={bentuk.logam} material={bahan.logam} castShadow />
      <mesh geometry={bentuk.gelap} material={bahan.gelap} />
      <mesh geometry={bentuk.layar} material={layar} />
      <mesh geometry={bentuk.nota} material={bahan.nota} receiveShadow />
      <group ref={kantong} position={[NAMPAN[0], ATAS + 0.012, NAMPAN[2]]} scale-y={0.001} visible={false}>
        <mesh geometry={bentuk.kantong} material={bahan.kertas} castShadow receiveShadow />
        <mesh geometry={bentuk.labelKantong} material={khusus.label} />
      </group>
      <SusunRoti key={kunci} aset={aset} letak={letak} rinci="kecil" bayangan />
    </group>
  );
}
