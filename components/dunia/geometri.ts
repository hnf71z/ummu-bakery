import {
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  Path,
  Quaternion,
  Shape,
  ShapeGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

type Titik = [x?: number, y?: number, z?: number];

/** Pindahkan dan putar geometri, lalu kembalikan geometri yang sama. */
export function taruh(geo: BufferGeometry, [x = 0, y = 0, z = 0]: Titik, [rx = 0, ry = 0, rz = 0]: Titik = []) {
  if (rx) geo.rotateX(rx);
  if (ry) geo.rotateY(ry);
  if (rz) geo.rotateZ(rz);
  return geo.translate(x, y, z);
}

/**
 * Gabungkan bagian satu bahan menjadi satu geometri supaya cukup satu draw call.
 * UV dihitung ulang dengan proyeksi kotak dalam satuan meter, jadi ukuran bintik enamel seragam.
 */
export function gabung(bagian: BufferGeometry[]): BufferGeometry {
  const rata = bagian.map((g) => {
    const lepas = g.index ? g.toNonIndexed() : g.clone();
    for (const nama of Object.keys(lepas.attributes)) {
      if (nama !== "position" && nama !== "normal") lepas.deleteAttribute(nama);
    }
    g.dispose();
    return lepas;
  });
  const hasil = mergeGeometries(rata);
  rata.forEach((g) => g.dispose());
  return petakanUv(hasil);
}

function petakanUv(geo: BufferGeometry): BufferGeometry {
  const p = geo.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  const [a, b, c, n] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    n.subVectors(c, b).cross(b.clone().sub(a)).set(Math.abs(n.x), Math.abs(n.y), Math.abs(n.z));
    [a, b, c].forEach((v, k) => {
      const [s, t] = n.y >= n.x && n.y >= n.z ? [v.x, v.z] : n.x >= n.z ? [v.z, v.y] : [v.x, v.y];
      uv.set([s, t], (i + k) * 2);
    });
  }
  geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return geo;
}

/**
 * Lembaran tipis yang terlihat dari dua sisi. Sisi belakangnya dibuat sungguhan, bukan dengan DoubleSide, supaya
 * lembaran memakai shader yang sama dengan benda lain. Geometrinya harus berindeks.
 */
export function duaSisi(depan: BufferGeometry): BufferGeometry {
  const belakang = depan.clone();
  const n = belakang.getAttribute("normal");
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  belakang.index!.array.reverse();
  const hasil = mergeGeometries([depan, belakang]);
  [depan, belakang].forEach((g) => g.dispose());
  return hasil;
}

/** Kotak bersudut bulat. Sudut sampai 12 mm cukup dua potong, selisihnya kurang dari satu piksel di layar. */
export function kotak(l: number, t: number, d: number, r = 0.02, segmen = r > 0.012 ? 2 : 1): BufferGeometry {
  return new RoundedBoxGeometry(l, t, d, segmen, Math.min(r, l / 2, t / 2, d / 2));
}

/** Jalur persegi bersudut bulat, berpusat di (x, y). */
export function persegi<T extends Path>(jalur: T, l: number, t: number, r: number, x = 0, y = 0): T {
  const [kiri, kanan, bawah, atas] = [x - l / 2, x + l / 2, y - t / 2, y + t / 2];
  jalur.moveTo(kiri + r, bawah);
  jalur.lineTo(kanan - r, bawah);
  jalur.absarc(kanan - r, bawah + r, r, -Math.PI / 2, 0, false);
  jalur.lineTo(kanan, atas - r);
  jalur.absarc(kanan - r, atas - r, r, 0, Math.PI / 2, false);
  jalur.lineTo(kiri + r, atas);
  jalur.absarc(kiri + r, atas - r, r, Math.PI / 2, Math.PI, false);
  jalur.lineTo(kiri, bawah + r);
  jalur.absarc(kiri + r, bawah + r, r, Math.PI, Math.PI * 1.5, false);
  return jalur;
}

/** Bentuk datar yang ditebalkan ke arah +z, tepinya dibulatkan. */
export function tebalkan(bentuk: Shape, tebal: number, bulat: number, segmen = 3, lengkung = 10): BufferGeometry {
  const geo = new ExtrudeGeometry(bentuk, {
    depth: Math.max(0.0001, tebal - bulat * 2),
    bevelEnabled: bulat > 0,
    bevelThickness: bulat,
    bevelSize: bulat,
    bevelOffset: -bulat,
    bevelSegments: segmen,
    curveSegments: lengkung,
  });
  geo.translate(0, 0, bulat);
  return toCreasedNormals(geo, 0.75);
}

export function lembar(bentuk: Shape, lengkung = 14): BufferGeometry {
  return new ShapeGeometry(bentuk, lengkung);
}

/** Rentangkan UV supaya satu gambar menutupi seluruh bentuk datar. */
export function uvPenuh(geo: BufferGeometry): BufferGeometry {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  const p = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y));
  }
  return geo;
}

/** Benda putar dari profil [jari-jari, tinggi]. */
export function putar(profil: [number, number][], segmen = 28): BufferGeometry {
  return toCreasedNormals(
    new LatheGeometry(
      profil.map(([r, y]) => new Vector2(r, y)),
      segmen,
    ),
    0.8,
  );
}

export function batang(r: number, panjang: number, segmen = 14): BufferGeometry {
  return new CylinderGeometry(r, r, panjang, segmen);
}

/** Batang lurus dari titik a ke titik b. */
export function rusuk(a: [number, number, number], b: [number, number, number], r: number, segmen = 8): BufferGeometry {
  const [dari, ke] = [new Vector3(...a), new Vector3(...b)];
  const arah = ke.clone().sub(dari);
  const geo = new CylinderGeometry(r, r, arah.length(), segmen);
  geo.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), arah.normalize()));
  return geo.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

/** Kelopak kawung: lensa dari titik asal ke arah diagonal kanan atas. */
export function kelopak(jalur: Path, x: number, y: number, sudut: number, panjang: number, lebar: number) {
  const m = new Matrix4().makeRotationZ(sudut);
  const titik = (u: number, v: number) => {
    const p = new Vector3(u, v, 0).applyMatrix4(m);
    return [p.x + x, p.y + y] as const;
  };
  jalur.moveTo(...titik(0, 0));
  jalur.quadraticCurveTo(...titik(panjang / 2, lebar), ...titik(panjang, 0));
  jalur.quadraticCurveTo(...titik(panjang / 2, -lebar), ...titik(0, 0));
}
