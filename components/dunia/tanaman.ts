import { BufferGeometry, Color, Float32BufferAttribute, Matrix4 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { duaSisi } from "./geometri";
import { acak } from "./tekstur";

const HIJAU = new Color("#2c6a41");
const GELAP = new Color("#1d4a30");
const TEPI = new Color("#c4bd63");

/** Satu bilah lidah mertua: tebal di tengah, meruncing di ujung, bertepi kuning. */
function bilah(panjang: number, lebar: number, lengkung: number): BufferGeometry {
  const ruas = 9;
  const posisi: number[] = [];
  const warna: number[] = [];
  const urut: number[] = [];
  for (let i = 0; i <= ruas; i++) {
    const t = i / ruas;
    const w = lebar * Math.min(1, (1 - t) * 2.6) ** 0.7 * (0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, t * 1.3)));
    const z = lengkung * t * t;
    const belang = GELAP.clone().lerp(HIJAU, 0.5 + 0.5 * Math.sin(t * 38));
    for (const [x, dz, c] of [
      [-0.5, 0, TEPI],
      [-0.4, 0.05, belang],
      [0, 0.16, belang],
      [0.4, 0.05, belang],
      [0.5, 0, TEPI],
    ] as const) {
      posisi.push(x * w, t * panjang, z - dz * w);
      warna.push(c.r, c.g, c.b, 1);
    }
    if (i < ruas) {
      for (let j = 0; j < 4; j++) {
        const a = i * 5 + j;
        urut.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(posisi, 3));
  // Empat angka seperti warna di model kasir, supaya shadernya sama.
  g.setAttribute("color", new Float32BufferAttribute(warna, 4));
  g.setIndex(urut);
  g.computeVertexNormals();
  return g;
}

/** Serumpun lidah mertua di setiap titik pot. */
export function lidahMertua(pot: [x: number, y: number, z: number][]): BufferGeometry {
  const r = acak(19);
  const daun = pot.flatMap(([x, y, z]) =>
    Array.from({ length: 13 }, (_, i) => {
      const s = (i / 13) * Math.PI * 2 + r() * 0.6;
      const jauh = i < 4 ? 0.02 : 0.055 + r() * 0.02;
      const g = bilah(0.38 + r() * 0.3 - jauh, 0.062, 0.03 + r() * 0.09);
      g.applyMatrix4(new Matrix4().makeRotationY(s));
      return g.translate(x + Math.sin(s) * jauh, y, z + Math.cos(s) * jauh);
    }),
  );
  const hasil = mergeGeometries(daun);
  daun.forEach((g) => g.dispose());
  return duaSisi(hasil);
}

/** Profil pot bundar untuk `putar`. */
export const POT: [number, number][] = [
  [0, 0],
  [0.115, 0],
  [0.128, 0.02],
  [0.165, 0.24],
  [0.182, 0.245],
  [0.184, 0.285],
  [0.166, 0.288],
  [0.156, 0.25],
  [0, 0.248],
];
