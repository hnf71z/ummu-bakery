import {
  Bone,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  Uint16BufferAttribute,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import type { BagianKasir } from "./aset";
import { kotakGambar, uvPenuh } from "./geometri";
import type { Gestur } from "./keadaan";
import { acak, batik, tulisan } from "./tekstur";

/** Semua ukuran dalam meter, dari lantai tempat kasir berdiri. Kasir menghadap ke z positif. */
const LEHER = 1.36;
/**
 * Pusat bulatan bahu di model badan. Lengan baju berpangkal di sini dengan jari-jari sedikit lebih besar daripada
 * bulatannya (6,8 cm), jadi bahunya terbungkus lengan baju dan tidak ada tepi yang terlihat.
 */
const BAHU = new Vector3(0.137, 1.213, -0.003);
const JARI_BAHU = 0.0695;
/** Panjang lengan atas, sama dengan lengan bawah. */
const RUAS = 0.222;
/** Siku membelok sejauh ini di kedua ruasnya, dan pergelangan mulai condong ke arah tangan sejauh ini dari ujungnya. */
const BELOK = 0.1;
const GELANG = 0.08;
const MATA = { x: 0.049, y: 1.494, z: 0.1125 };

type Tangan = { p: Vector3; jari: Vector3; telapak: Vector3; siku: Vector3 };
type Titik = [number, number, number];
const tangan = (p: Titik, jari: Titik, telapak: Titik, siku: Titik = [-0.7, -0.6, -0.5]): Tangan => ({
  p: new Vector3(...p),
  jari: new Vector3(...jari).normalize(),
  telapak: new Vector3(...telapak).normalize(),
  siku: new Vector3(...siku).normalize(),
});

const DI_MEJA = tangan([-0.12, 0.972, 0.27], [0.5, -0.06, 0.86], [0, -1, 0.02]);

/**
 * Sikap tangan ditulis untuk tangan kanan kasir (x negatif). Tangan kiri memakai cerminnya.
 * Kasir menunjuk dengan telapak terbuka, bukan telunjuk, karena itu yang sopan di sini.
 */
const SIKAP: Record<Gestur, { kanan: Tangan; kiri: Tangan; bungkuk: number }> = {
  diam: { kanan: DI_MEJA, kiri: DI_MEJA, bungkuk: 0 },
  salam: {
    kanan: tangan([-0.0135, 1.07, 0.215], [0.02, 0.95, 0.3], [1, 0, 0], [-0.9, -0.5, 0]),
    kiri: tangan([-0.0135, 1.07, 0.215], [0.02, 0.95, 0.3], [1, 0, 0], [-0.9, -0.5, 0]),
    bungkuk: 0.13,
  },
  silakan: {
    kanan: tangan([-0.4, 1.07, 0.17], [-0.9, 0.06, 0.42], [0.3, 0.72, 0.62], [-0.2, -1, -0.1]),
    kiri: tangan([-0.03, 1.02, 0.19], [0.75, 0.3, 0.2], [0.1, 0.1, -1], [-0.7, -0.8, 0]),
    bungkuk: 0.03,
  },
  lambai: {
    kanan: tangan([-0.31, 1.36, 0.13], [-0.12, 0.99, 0.06], [0.1, -0.05, 1], [-0.6, -1, -0.1]),
    kiri: DI_MEJA,
    bungkuk: 0,
  },
  catat: {
    kanan: tangan([-0.112, 1.007, 0.199], [0.24, -0.11, 0.96], [0.8, -0.6, 0.08]),
    kiri: tangan([-0.13, 0.977, 0.262], [0.62, -0.06, 0.78], [0, -1, 0.02]),
    bungkuk: 0.05,
  },
};

const p0 = new Vector3();
const p1 = new Vector3();
const arah = new Vector3();
const samping = new Vector3();
const silang = new Vector3();
const titik = new Vector3();
const matriks = new Matrix4();

/** Satu cincin pipa: letaknya di sepanjang jalur, jari-jarinya, baris motifnya, dan terangnya (0 sampai 1). */
type Cincin = { s: number; r: number; v: number; terang?: number };

/** Pipa sepanjang sebuah jalur, dengan jari-jari yang bisa berubah. */
class Pipa {
  readonly geometri = new BufferGeometry();
  private readonly posisi: Float32BufferAttribute;
  private readonly normal: Float32BufferAttribute;
  /** Kemiringan dinding pipa di tiap cincin: ke luar, lalu ke arah jalur. */
  private readonly miring: [number, number][];
  private readonly lingkar: [number, number][];

  constructor(
    private readonly cincin: Cincin[],
    sisi: number,
  ) {
    this.lingkar = Array.from({ length: sisi + 1 }, (_, j) => {
      const sudut = (j / sisi) * Math.PI * 2;
      return [Math.cos(sudut), Math.sin(sudut)];
    });
    const n = cincin.length * (sisi + 1);
    this.posisi = new Float32BufferAttribute(n * 3, 3);
    this.normal = new Float32BufferAttribute(n * 3, 3);
    const uv = new Float32Array(n * 2);
    const warna = new Float32Array(n * 3);
    const urut: number[] = [];
    for (let i = 0; i < cincin.length; i++) {
      for (let j = 0; j <= sisi; j++) {
        const a = i * (sisi + 1) + j;
        uv.set([(j / sisi) * 2, cincin[i].v], a * 2);
        warna.fill(cincin[i].terang ?? 1, a * 3, a * 3 + 3);
        if (i < cincin.length - 1 && j < sisi) urut.push(a, a + 1, a + sisi + 1, a + 1, a + sisi + 2, a + sisi + 1);
      }
    }
    this.miring = cincin.map((_, i) => {
      const [a, b] = [cincin[Math.max(0, i - 1)], cincin[Math.min(cincin.length - 1, i + 1)]];
      const p = Math.hypot(b.s - a.s, b.r - a.r);
      return [(b.s - a.s) / p, (a.r - b.r) / p];
    });
    this.geometri.setAttribute("position", this.posisi);
    this.geometri.setAttribute("normal", this.normal);
    this.geometri.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    this.geometri.setAttribute("color", new Float32BufferAttribute(warna, 3));
    this.geometri.setIndex(urut);
  }

  /** `awal` adalah arah titik pertama tiap cincin. Arahnya tidak boleh sejajar dengan jalurnya. */
  susun(jalur: (s: number, keluar: Vector3) => void, awal: Vector3) {
    const { cincin, miring, lingkar } = this;
    samping.copy(awal);
    for (let i = 0; i < cincin.length; i++) {
      const { s, r } = cincin[i];
      jalur(s - 0.001, p0);
      jalur(s + 0.001, p1);
      arah.subVectors(p1, p0).normalize();
      samping.addScaledVector(arah, -samping.dot(arah)).normalize();
      silang.crossVectors(arah, samping);
      jalur(s, titik);
      const [luar, maju] = miring[i];
      for (let j = 0; j < lingkar.length; j++) {
        const [c, d] = lingkar[j];
        const a = i * lingkar.length + j;
        const x = c * samping.x + d * silang.x;
        const y = c * samping.y + d * silang.y;
        const z = c * samping.z + d * silang.z;
        this.normal.setXYZ(a, x * luar + arah.x * maju, y * luar + arah.y * maju, z * luar + arah.z * maju);
        this.posisi.setXYZ(a, titik.x + x * r, titik.y + y * r, titik.z + z * r);
      }
    }
    this.posisi.needsUpdate = true;
    this.normal.needsUpdate = true;
  }
}

/** Pipa diam dari beberapa titik kendali, dipakai untuk alis dan bulu mata. */
function garis(kendali: Titik[], jari: [number, number, number]): BufferGeometry {
  const kurva = new CatmullRomCurve3(kendali.map((k) => new Vector3(...k)));
  const panjang = kurva.getLength();
  const cincin = Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    const r = t < 0.5 ? MathUtils.lerp(jari[0], jari[1], t * 2) : MathUtils.lerp(jari[1], jari[2], t * 2 - 1);
    return { s: t * panjang, r: i === 0 || i === 11 ? r * 0.3 : r, v: t };
  });
  const pipa = new Pipa(cincin, 8);
  pipa.susun((s, v) => kurva.getPoint(MathUtils.clamp(s / panjang, 0, 1), v), new Vector3(1, 0.31, 0.17));
  return pipa.geometri;
}

/** Cincin lengan baju dari bahu ke manset. Barisan motifnya mengikuti besar lengannya, supaya kawungnya tidak gepeng. */
const CINCIN_LENGAN: Cincin[] = (() => {
  const panjang = RUAS * 2;
  /** Letak, jari-jari, dan terangnya. */
  const bentuk: [number, number, number][] = [];
  // Pangkalnya ditutup setengah bola.
  for (let i = 0; i < 6; i++) {
    const sudut = ((1 - i / 6) * Math.PI) / 2;
    bentuk.push([-JARI_BAHU * Math.sin(sudut), JARI_BAHU * Math.cos(sudut), 0.8]);
  }
  // Menyusut dari bulatan bahu ke lengan atas, lalu mengecil sampai pergelangan. Bahunya teduh oleh kerudung.
  for (let i = 0; i <= 25; i++) {
    const s = (i / 25) * (panjang - 0.022);
    const r = 0.037 + 0.0185 * (1 - s / panjang) + (JARI_BAHU - 0.0555) * Math.exp(-((s / 0.055) ** 2));
    bentuk.push([s, r, MathUtils.lerp(0.8, 1, MathUtils.smoothstep(s, 0, 0.06))]);
  }
  // Mansetnya melebar sedikit, lalu terlipat ke dalam dan menggelap sampai menyentuh pergelangan.
  bentuk.push([panjang - 0.01, 0.0398, 1], [panjang - 0.002, 0.0402, 1], [panjang, 0.0388, 0.95]);
  bentuk.push([panjang - 0.002, 0.0372, 0.7], [panjang - 0.014, 0.034, 0.34], [panjang - 0.026, 0.016, 0.16]);
  let v = 0;
  return bentuk.map(([s, r, terang], i) => {
    if (i > 0) {
      const [t, q] = bentuk[i - 1];
      v += Math.hypot(s - t, r - q) / (Math.PI * Math.max(0.02, (r + q) / 2));
    }
    return { s, r, v, terang };
  });
})();

/** Lengan baju: keluar dari bahu, membelok di siku, lalu condong mengikuti arah tangannya. */
class Lengan {
  readonly tangan: Mesh;
  readonly baju: Mesh;
  private readonly pipa = new Pipa(CINCIN_LENGAN, 18);
  private readonly kini: Tangan;
  private readonly bahu: Vector3;
  private readonly siku = new Vector3();
  private readonly pergelangan = new Vector3();
  /** Arah lengan atas, lengan bawah, dan ujung mansetnya. */
  private readonly atas = new Vector3();
  private readonly bawah = new Vector3();
  private readonly ujung = new Vector3();

  constructor(
    /** -1 untuk tangan kanan kasir, 1 untuk tangan kiri. */
    private readonly sisi: 1 | -1,
    geometriTangan: BufferGeometry,
    kulit: Material,
    kain: Material,
  ) {
    this.bahu = new Vector3(BAHU.x * sisi, BAHU.y, BAHU.z);
    this.baju = new Mesh(this.pipa.geometri, kain);
    this.tangan = new Mesh(geometriTangan, kulit);
    // Modelnya tangan kiri. Tangan kanan adalah cerminnya.
    this.tangan.scale.x = sisi;
    const awal = DI_MEJA;
    this.kini = { p: awal.p.clone(), jari: awal.jari.clone(), telapak: awal.telapak.clone(), siku: awal.siku.clone() };
    for (const m of [this.baju, this.tangan]) {
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
    }
  }

  perbarui(tuju: Tangan, dt: number, ubah?: (t: Tangan) => void) {
    const k = this.kini;
    for (const n of ["p", "jari", "telapak", "siku"] as const) k[n].lerp(tuju[n], 1 - Math.exp(-7.5 * dt));
    const t: Tangan = { p: k.p.clone(), jari: k.jari.clone(), telapak: k.telapak.clone(), siku: k.siku.clone() };
    ubah?.(t);
    // Data sikap ditulis untuk x negatif. Tangan kiri kasir memakai cerminnya.
    if (this.sisi > 0) for (const v of Object.values(t)) v.x *= -1;

    // Siku dicari dari dua ruas yang sama panjang, menekuk ke arah `siku`. Tangannya tidak boleh lebih jauh dari lengannya.
    const { bahu, siku, pergelangan, atas, bawah, ujung } = this;
    arah.subVectors(t.p, bahu);
    const jarak = Math.min(arah.length(), RUAS * 1.98);
    arah.normalize();
    pergelangan.copy(bahu).addScaledVector(arah, jarak);
    t.siku.addScaledVector(arah, -t.siku.dot(arah)).normalize();
    siku.copy(bahu).addScaledVector(arah, jarak / 2).addScaledVector(t.siku, Math.sqrt(RUAS * RUAS - (jarak / 2) ** 2));
    atas.subVectors(siku, bahu).normalize();
    bawah.subVectors(pergelangan, siku).normalize();

    t.jari.normalize();
    t.telapak.addScaledVector(t.jari, -t.telapak.dot(t.jari)).normalize();
    samping.crossVectors(t.jari, t.telapak);
    this.tangan.position.copy(pergelangan);
    this.tangan.quaternion.setFromRotationMatrix(matriks.makeBasis(samping, t.jari, t.telapak));

    // Lipatan pergelangan dibagi dua: separuh di lengan baju, separuh di tangannya.
    ujung.addVectors(bawah, t.jari).normalize();
    // Tegak lurus bidang sikunya, jadi motifnya tidak terpuntir saat lengannya bergerak.
    this.pipa.susun(this.jalur, arah.cross(t.siku).clone());
  }

  /** Titik di tengah lengan baju, `s` meter dari bahu. */
  private readonly jalur = (s: number, v: Vector3) => {
    const { bahu, siku, pergelangan, atas, bawah, ujung } = this;
    if (s < RUAS - BELOK) v.copy(bahu).addScaledVector(atas, s);
    else if (s < RUAS + BELOK) {
      const t = (s - RUAS + BELOK) / (2 * BELOK);
      v.copy(siku).addScaledVector(atas, -BELOK * (1 - t) ** 2).addScaledVector(bawah, BELOK * t * t);
    } else {
      const t = Math.max(0, (s - RUAS * 2) / GELANG + 1);
      const sisa = Math.max(GELANG, RUAS * 2 - s) * (t > 0 ? (1 - t) ** 2 * (1 + t) : 1);
      v.copy(pergelangan).addScaledVector(bawah, -sisa).addScaledVector(ujung, -GELANG * (1 - t) * t * t);
    }
  };

  buang() {
    this.pipa.geometri.dispose();
  }
}

/** Kedalaman wajah di sekitar mulut, hasil pencocokan dari model wajah. */
const zMulut = (x: number, y: number) => {
  const w = y - 1.43;
  return 0.1273 - 0.9549 * x * x + 0.2723 * w - 6.1565 * w * w + 40.5791 * x * x * w + 0.0012;
};

/** Mulut tersenyum yang bisa membuka. Lidah hanya warna di bagian bawahnya. */
class Mulut {
  readonly mesh: Mesh;
  private readonly posisi: Float32BufferAttribute;
  private static readonly L = 18;
  private static readonly T = 6;

  constructor() {
    const { L, T } = Mulut;
    const g = new BufferGeometry();
    this.posisi = new Float32BufferAttribute((L + 1) * (T + 1) * 3, 3);
    const warna: number[] = [];
    const urut: number[] = [];
    const [gelap, lidah] = [new Color("#5a161c"), new Color("#d9706f")];
    for (let j = 0; j <= T; j++) {
      for (let i = 0; i <= L; i++) {
        const x = (i / L) * 2 - 1;
        const merah = MathUtils.smoothstep(j / T, 0.5, 0.72) * (1 - MathUtils.smoothstep(Math.abs(x), 0.35, 0.62));
        warna.push(...gelap.clone().lerp(lidah, merah).toArray());
        const a = j * (L + 1) + i;
        if (i < L && j < T) urut.push(a, a + L + 1, a + 1, a + 1, a + L + 1, a + L + 2);
      }
    }
    g.setAttribute("position", this.posisi);
    g.setAttribute("color", new Float32BufferAttribute(warna, 3));
    g.setIndex(urut);
    this.mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
    this.mesh.frustumCulled = false;
    this.buka(0);
  }

  buka(b: number) {
    const { L, T } = Mulut;
    const lebar = MathUtils.lerp(0.0265, 0.0285, b);
    for (let j = 0; j <= T; j++) {
      for (let i = 0; i <= L; i++) {
        const u = (i / L) * 2 - 1;
        const x = u * lebar;
        const y = 1.4365 + 8 * x * x - (j / T) * (0.0034 + 0.019 * b) * Math.sqrt(Math.max(0, 1 - u * u));
        this.posisi.setXYZ(j * (L + 1) + i, x, y, zMulut(x, y));
      }
    }
    this.posisi.needsUpdate = true;
  }
}

export type KeadaanKasir = {
  gestur: Gestur;
  bicara: boolean;
  /** Titik yang dilihat kasir, dalam koordinat kasir. */
  pandang: Vector3;
};

export class BonekaKasir {
  readonly akar = new Group();
  private readonly tubuh = new Group();
  private readonly kepala = new Bone();
  private readonly mata: Object3D[] = [];
  private readonly alis = new Group();
  private readonly mulut = new Mulut();
  private readonly kanan: Lengan;
  private readonly kiri: Lengan;
  private readonly pena: Mesh;
  private readonly buangan: { dispose(): void }[] = [];
  private readonly r = acak(5);
  private s = { waktu: 0, kedip: 2, buka: 0.1, yaw: 0, pitch: 0, bungkuk: 0, sejak: 0, gestur: "diam" as Gestur };

  constructor(bagian: Record<BagianKasir, BufferGeometry>) {
    const kulit = this.simpan(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new Color("#ff9d7a") }));
    const kain = this.simpan(
      new MeshPhysicalMaterial({
        color: "#ea98a9",
        vertexColors: true,
        roughness: 0.86,
        sheen: 0.9,
        sheenRoughness: 0.45,
        sheenColor: new Color("#ffd3da"),
      }),
    );
    const dalaman = this.simpan(new MeshStandardMaterial({ color: "#fbeee6", vertexColors: true, roughness: 0.9 }));
    const motif = this.simpan(batik());
    const baju = this.simpan(new MeshStandardMaterial({ map: motif, vertexColors: true, roughness: 0.85 }));
    const celemek = this.simpan(new MeshStandardMaterial({ color: "#1d6a53", vertexColors: true, roughness: 0.8 }));
    const gelap = this.simpan(new MeshStandardMaterial({ color: "#1b0f0a", roughness: 0.07 }));
    const rambut = this.simpan(new MeshStandardMaterial({ color: "#2a1712", roughness: 0.7 }));
    const kilau = this.simpan(new MeshBasicMaterial({ color: "#ffffff" }));
    const kuning = this.simpan(new MeshStandardMaterial({ color: "#f7b93e", roughness: 0.3 }));

    const { tubuh, kepala } = this;
    this.akar.add(tubuh);

    // Kerudung mengikuti kepala di bagian atas dan mengikuti bahu di bagian bawah.
    const akarTulang = new Bone();
    kepala.position.y = LEHER;
    akarTulang.add(kepala);
    const kerudung = new SkinnedMesh(beriBobot(bagian.kerudung), kain);
    kerudung.add(akarTulang);
    akarTulang.updateMatrixWorld(true);
    kerudung.bind(new Skeleton([akarTulang, kepala]));
    kerudung.frustumCulled = false;
    tubuh.add(kerudung, new Mesh(petaKeliling(bagian.badan), baju), new Mesh(bagian.celemek, celemek));

    const isiKepala = new Group();
    isiKepala.position.y = -LEHER;
    kepala.add(isiKepala);
    isiKepala.add(new Mesh(bagian.wajah, kulit), new Mesh(bagian.ciput, dalaman), this.mulut.mesh, this.alis);
    this.buangan.push(this.mulut.mesh.geometry, this.mulut.mesh.material as Material);

    const bola = this.simpan(new SphereGeometry(1, 28, 20));
    const alis = this.simpan(garis([[0.026, 1.5345, 0.1205], [0.0385, 1.541, 0.116], [0.054, 1.5405, 0.1098], [0.067, 1.532, 0.1042]], [0.0028, 0.0034, 0.0016]));
    const bulu = this.simpan(garis([[0.0585, 1.507, 0.1125], [0.064, 1.5125, 0.1108], [0.0715, 1.518, 0.1068]], [0.0028, 0.0024, 0.0008]));
    for (const s of [-1, 1] as const) {
      const m = new Group();
      m.position.set(MATA.x * s, MATA.y, MATA.z);
      m.rotation.set(-0.18, 0.175 * s, 0);
      const hitam = new Mesh(bola, gelap);
      hitam.scale.set(0.0162, 0.0228, 0.0085);
      const besar = new Mesh(bola, kilau);
      besar.scale.set(0.0046, 0.0058, 0.0018);
      besar.position.set(0.0046, 0.0082, 0.0078);
      const kecil = new Mesh(bola, kilau);
      kecil.scale.set(0.0022, 0.0026, 0.0012);
      kecil.position.set(-0.0048, -0.0088, 0.0072);
      m.add(hitam, besar, kecil);
      isiKepala.add(m);
      this.mata.push(m);

      const cermin = new Group();
      cermin.scale.x = s;
      cermin.add(new Mesh(bulu, gelap));
      isiKepala.add(cermin);
      const alisIni = new Mesh(alis, rambut);
      alisIni.scale.x = s;
      this.alis.add(alisIni);
    }

    // Bros kawung di lipatan kerudung.
    const bros = new Group();
    bros.position.set(-0.066, 1.383, 0.1215);
    bros.lookAt(-0.066 - 0.448, 1.383 - 0.44, 0.1215 + 0.777);
    for (let i = 0; i < 4; i++) {
      const kelopak = new Mesh(bola, kuning);
      const sudut = (i * Math.PI) / 2 + Math.PI / 4;
      kelopak.scale.set(0.0085, 0.0042, 0.0028);
      kelopak.position.set(Math.cos(sudut) * 0.0088, Math.sin(sudut) * 0.0088, 0.001);
      kelopak.rotation.z = sudut;
      bros.add(kelopak);
    }
    isiKepala.add(bros);

    const label = this.simpan(uvPenuh(kotakGambar(0.062, 0.026, 0.004, 0.002)));
    const muka = this.simpan(tulisan(["Kasir"], { l: 256, t: 108, ukuran: 0.6, latar: "#f4f6ef", bulat: 14 }));
    const plat = new Mesh(label, this.simpan(new MeshStandardMaterial({ map: muka, roughness: 0.3 })));
    plat.position.set(0.058, 1.075, 0.1235);
    plat.rotation.y = 0.27;
    tubuh.add(plat);

    this.kanan = new Lengan(-1, bagian.tangan, kulit, baju);
    this.kiri = new Lengan(1, bagian.tangan, kulit, baju);
    tubuh.add(this.kanan.baju, this.kanan.tangan, this.kiri.baju, this.kiri.tangan);

    // Pena hanya terlihat saat menulis nota. Terjepit di antara jempol dan telunjuk, ujungnya menyentuh kertas.
    this.pena = new Mesh(this.simpan(garis([[0, -0.05, 0], [0, 0.03, 0], [0, 0.085, 0]], [0.0016, 0.004, 0.004])), kuning);
    this.pena.position.set(-0.0254, 0.1164, 0.0207);
    this.pena.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(-0.46, -0.732, -0.502).normalize());
    this.kanan.tangan.add(this.pena);

    this.akar.traverse((o) => {
      if (o instanceof Mesh && o.material !== kilau && o.material !== this.mulut.mesh.material) {
        o.castShadow = o.receiveShadow = true;
      }
    });
  }

  private simpan<T extends { dispose(): void }>(benda: T): T {
    this.buangan.push(benda);
    return benda;
  }

  perbarui(dt: number, { gestur, bicara, pandang }: KeadaanKasir) {
    const s = this.s;
    if (gestur !== s.gestur) {
      s.gestur = gestur;
      s.sejak = 0;
    }
    s.waktu += dt;
    s.sejak += dt;
    const { waktu, sejak } = s;
    const sikap = SIKAP[gestur];
    const damp = (kini: number, tuju: number, cepat: number) => MathUtils.damp(kini, tuju, cepat, dt);
    const napas = Math.sin(waktu * 1.7);

    // Membungkuk sebentar saat memberi salam, lalu tegak lagi.
    const salam = gestur === "salam" ? MathUtils.smoothstep(sejak, 0.25, 0.7) * (1 - MathUtils.smoothstep(sejak, 1.3, 1.9)) : 1;
    s.bungkuk = damp(s.bungkuk, sikap.bungkuk * salam, 8);
    this.tubuh.rotation.x = s.bungkuk;
    this.tubuh.position.set(0, napas * 0.0022, -s.bungkuk * 0.35);
    this.tubuh.rotation.z = Math.sin(waktu * 0.62) * 0.008;

    // Kepala menoleh ke etalase sebentar saat menunjuk, lalu kembali ke pembeli.
    titik.copy(pandang);
    if (gestur === "silakan" && sejak < 1.7) titik.set(-1.5, 0.95, 0.9);
    if (gestur === "catat" && Math.sin(waktu * 0.7) > -0.2) titik.set(0, 0.95, 0.36);
    titik.y -= 1.49;
    const yaw = MathUtils.clamp(Math.atan2(titik.x, titik.z), -0.72, 0.72);
    const pitch = MathUtils.clamp(-Math.atan2(titik.y, Math.hypot(titik.x, titik.z)), -0.3, 0.42);
    s.yaw = damp(s.yaw, yaw, 5);
    s.pitch = damp(s.pitch, pitch, 5);
    const angguk = bicara ? Math.sin(waktu * 5.1) * 0.022 : 0;
    this.kepala.rotation.set(
      s.pitch + s.bungkuk * 0.7 + angguk + napas * 0.006,
      s.yaw + Math.sin(waktu * 0.8) * 0.025,
      Math.sin(waktu * 0.53 + 1) * 0.02 - s.yaw * 0.12,
      "YXZ",
    );

    s.kedip -= dt;
    if (s.kedip < -0.12) s.kedip = this.r() < 0.18 ? 0.12 : 2 + this.r() * 3.6;
    const kelopak = s.kedip < 0 ? 0.08 : gestur === "salam" ? 0.78 : 1;
    for (const m of this.mata) m.scale.y = damp(m.scale.y, kelopak, 34);
    this.alis.position.y = damp(this.alis.position.y, bicara ? 0.0035 + napas * 0.001 : 0, 6);

    const suku = Math.abs(Math.sin(waktu * 11.3)) * (0.55 + 0.45 * Math.sin(waktu * 4.7 + 1));
    const santai = gestur === "salam" || gestur === "lambai" ? 0.62 : 0.14;
    s.buka = damp(s.buka, bicara ? 0.12 + suku * 0.85 : santai, bicara ? 24 : 7);
    this.mulut.buka(s.buka);

    this.kanan.perbarui(sikap.kanan, dt, (t) => {
      if (gestur === "lambai") {
        const ayun = Math.sin(waktu * 8.5);
        t.jari.x += ayun * 0.34;
        t.p.x += ayun * 0.018;
      }
      if (gestur === "catat") {
        t.p.x += Math.sin(waktu * 1.3) * 0.028;
        t.p.z += Math.sin(waktu * 9) * 0.004;
      }
      if (gestur === "silakan") t.p.y += Math.sin(waktu * 2.1) * 0.006;
    });
    this.kiri.perbarui(sikap.kiri, dt);
    this.pena.visible = gestur === "catat";
  }

  buang() {
    this.kanan.buang();
    this.kiri.buang();
    for (const b of this.buangan) b.dispose();
  }
}

/** Bobot tulang: 0 di bahu, 1 di kepala, bercampur halus di leher. */
function beriBobot(geometri: BufferGeometry): BufferGeometry {
  const p = geometri.getAttribute("position");
  const tulang = new Uint16Array(p.count * 4);
  const bobot = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    // Kain yang terletak di bahu tidak ikut menoleh, supaya bahunya tidak tersingkap.
    const w = MathUtils.smoothstep(p.getY(i), 1.275, 1.42);
    tulang.set([0, 1, 0, 0], i * 4);
    bobot.set([1 - w, w, 0, 0], i * 4);
  }
  geometri.setAttribute("skinIndex", new Uint16BufferAttribute(tulang, 4));
  geometri.setAttribute("skinWeight", new Float32BufferAttribute(bobot, 4));
  return geometri;
}

/**
 * Motif baju mengelilingi badan, seukuran motif di lengannya. Dilihat dari atas, badannya lonjong selebar 0,34 m dan
 * setebal 0,17 m. Kedua angka di `u` membuat motifnya sama besar di depan dan di sisinya.
 */
function petaKeliling(geometri: BufferGeometry): BufferGeometry {
  const p = geometri.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const sudut = Math.atan2(p.getX(i) / 0.17, p.getZ(i) / 0.085);
    uv.set([sudut * 0.786 + Math.sin(sudut * 2) * 0.117, p.getY(i) * 6], i * 2);
  }
  geometri.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return geometri;
}
