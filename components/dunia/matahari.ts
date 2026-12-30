import {
  Color,
  DoubleSide,
  ExtrudeGeometry,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShaderMaterial,
  Shape,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type BufferGeometry,
  type WebGLRenderer,
} from "three";
import { kelopak } from "./geometri";
import { rakit } from "./pemanasan";
import { JENDELA, POSISI_MATAHARI, PUSAT_ROSTER, ROSTER, RUANG, SUDUT_MATAHARI, TIANG } from "./tata";

/** Satu balok roster: empat lubang kelopak kawung yang bertemu di tengah. */
export function balokRoster(): BufferGeometry {
  const s = ROSTER.balok;
  const bentuk = new Shape();
  bentuk.moveTo(-s / 2, -s / 2);
  bentuk.lineTo(s / 2, -s / 2);
  bentuk.lineTo(s / 2, s / 2);
  bentuk.lineTo(-s / 2, s / 2);
  bentuk.closePath();
  for (let i = 0; i < 4; i++) {
    const sudut = Math.PI / 4 + (i * Math.PI) / 2;
    const lubang = new Path();
    kelopak(lubang, Math.cos(sudut) * 0.022, Math.sin(sudut) * 0.022, sudut, s * 0.585, s * 0.265);
    bentuk.holes.push(lubang);
  }
  return new ExtrudeGeometry(bentuk, { depth: ROSTER.tebal, bevelEnabled: false, curveSegments: 7 });
}

export function matriksRoster(): Matrix4[] {
  const hasil: Matrix4[] = [];
  const putar = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2);
  const s = ROSTER.balok;
  const baris = Math.round((ROSTER.atas - ROSTER.bawah) / s);
  for (const { awal, akhir } of JENDELA) {
    for (let z = akhir + s / 2; z < awal; z += s) {
      for (let j = 0; j < baris; j++) {
        const pusat = new Vector3(RUANG.kanan + ROSTER.tebal, ROSTER.bawah + s * (j + 0.5), z);
        hasil.push(new Matrix4().compose(pusat, putar, new Vector3(1, 1, 1)));
      }
    }
  }
  return hasil;
}

const UKURAN = 1024;

/**
 * Foto siluet roster dari arah matahari. Gambar ini dipakai dua kali: sebagai topeng lampu sorot
 * (pola cahaya di lantai dan meja) dan di dalam kabut (berkas cahaya).
 */
export class Matahari {
  private readonly sasaran = new WebGLRenderTarget(UKURAN, UKURAN, {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
  });
  private readonly kamera = new PerspectiveCamera((SUDUT_MATAHARI * 2 * 180) / Math.PI, 1, 0.5, 60);
  readonly tekstur = this.sasaran.texture;
  /** Mengubah titik dunia menjadi koordinat gambar roster. */
  readonly matriks = new Matrix4();
  /** Kotak roster di gambar itu: kiri, bawah, kanan, atas. */
  readonly batas = new Vector4(1, 1, 0, 0);

  constructor() {
    this.kamera.position.copy(POSISI_MATAHARI);
    this.kamera.lookAt(PUSAT_ROSTER);
    this.kamera.updateMatrixWorld();
    this.matriks
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(this.kamera.projectionMatrix)
      .multiply(this.kamera.matrixWorldInverse);

    const { batas } = this;
    for (const y of [ROSTER.bawah, ROSTER.atas]) {
      for (const z of [ROSTER.zAwal, ROSTER.zAkhir]) {
        const p = new Vector3(RUANG.kanan, y, z).applyMatrix4(this.matriks);
        batas.set(Math.min(batas.x, p.x), Math.min(batas.y, p.y), Math.max(batas.z, p.x), Math.max(batas.w, p.y));
      }
    }
  }

  async potret(gl: WebGLRenderer) {
    const hitam = new MeshBasicMaterial({ color: "#000", side: DoubleSide });
    const adegan = new Scene();
    adegan.background = new Color("#fff");
    const geo = balokRoster();
    const letak = matriksRoster();
    const roster = new InstancedMesh(geo, hitam, letak.length);
    letak.forEach((m, i) => roster.setMatrixAt(i, m));
    roster.frustumCulled = false;
    adegan.add(roster);

    const bidang = new PlaneGeometry(1, 1);
    const tutup = (z0: number, z1: number, y0: number, y1: number) => {
      const m = new Mesh(bidang, hitam);
      m.rotation.y = -Math.PI / 2;
      m.scale.set(Math.abs(z1 - z0), y1 - y0, 1);
      m.position.set(RUANG.kanan, (y0 + y1) / 2, (z0 + z1) / 2);
      adegan.add(m);
    };
    tutup(-30, ROSTER.zAkhir, -10, 15);
    tutup(ROSTER.zAwal, 20, -10, 15);
    TIANG.forEach(({ awal, akhir }) => tutup(akhir, awal, ROSTER.bawah, ROSTER.atas));
    tutup(ROSTER.zAkhir, ROSTER.zAwal, -10, ROSTER.bawah);
    tutup(ROSTER.zAkhir, ROSTER.zAwal, ROSTER.atas, 15);

    const mentah = new WebGLRenderTarget(UKURAN, UKURAN, { samples: 4 });
    // Matahari bukan titik, jadi tepi bayangannya sedikit kabur.
    const kabur = new ShaderMaterial({
      uniforms: { gambar: { value: mentah.texture } },
      vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform sampler2D gambar;
        varying vec2 v;
        void main() {
          float a = 0.0;
          for (int i = 0; i < 20; i++) {
            float r = sqrt((float(i) + 0.5) / 20.0) * 3.4 / ${UKURAN}.0;
            float s = float(i) * 2.399963;
            a += texture2D(gambar, v + r * vec2(cos(s), sin(s))).r;
          }
          gl_FragColor = vec4(vec3(a / 20.0), 1.0);
        }`,
    });
    const layar = new Scene();
    const persegi = new Mesh(bidang, kabur);
    persegi.frustumCulled = false;
    layar.add(persegi);

    const datar = new OrthographicCamera();
    await Promise.all([rakit(gl, adegan, this.kamera, mentah), rakit(gl, layar, datar, this.sasaran)]);
    gl.setRenderTarget(mentah);
    gl.clear();
    gl.render(adegan, this.kamera);
    gl.setRenderTarget(this.sasaran);
    gl.render(layar, datar);
    gl.setRenderTarget(null);

    roster.dispose();
    geo.dispose();
    bidang.dispose();
    hitam.dispose();
    kabur.dispose();
    mentah.dispose();
  }

  buang() {
    this.sasaran.dispose();
  }
}
