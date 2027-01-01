import { BlendFunction, Effect, EffectAttribute, ShaderPass } from "postprocessing";
import {
  Color,
  HalfFloatType,
  Matrix4,
  NearestFilter,
  NoBlending,
  ShaderMaterial,
  Uniform,
  Vector3,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type Texture,
  type Vector4,
  type WebGLRenderer,
} from "three";
import { RUANG } from "./tata";

/**
 * Kabut bercahaya. Sinar dari kamera ditelusuri beberapa langkah sampai permukaan pertama. Di tiap
 * langkah titiknya diproyeksikan ke arah matahari: kalau jatuh di lubang roster, udara di titik itu
 * ikut menyala. Hasilnya berkas cahaya bermotif kawung yang lurus dengan bayangan di lantai, karena
 * keduanya memakai gambar roster yang sama.
 *
 * Penelusuran ini bagian termahal di layar besar, padahal isinya halus. Jadi dikerjakan di separuh
 * ukuran layar, lalu dibesarkan di `campur`. Hasilnya menyimpan terang sinar dan jarak permukaannya.
 */
const telusur = /* glsl */ `
uniform sampler2D kedalaman;
uniform sampler2D roster;
uniform mat4 keMatahari;
uniform mat4 balikKamera;
uniform vec3 mata;
uniform vec4 batas;
uniform float dinding;
uniform float waktu;
uniform float urutan;
uniform int jumlahLangkah;

/** Kerapatan gumpalan udara di tiap arah. */
const vec3 GUMPAL = vec3(2.3, 2.9, 1.7);

float derau(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

// Menyempitkan ruas sinar ke bagian yang memenuhi a + b * t >= 0.
void potong(float a, float b, inout float awal, inout float akhir) {
  float t = -a / (abs(b) < 1e-5 ? 1e-5 : b);
  if (b > 0.0) awal = max(awal, t);
  else akhir = min(akhir, t);
}

void main() {
  // Satu titik di sini mewakili 2x2 piksel layar.
  ivec2 layar = textureSize(kedalaman, 0);
  ivec2 titik = ivec2(gl_FragCoord.xy) * 2;
  float depth = texelFetch(kedalaman, min(titik, layar - 1), 0).r;
  vec4 q = balikKamera * vec4(vec3((vec2(titik) + 1.0) / vec2(layar), depth) * 2.0 - 1.0, 1.0);
  vec3 arah = q.xyz / q.w - mata;
  float jarak = length(arah);
  arah /= jarak;
  jarak = min(jarak, 15.0);

  // Cahaya hanya ada di balik lubang roster, jadi langkahnya cukup disebar di ruas itu.
  float awal = 0.0;
  float akhir = jarak;
  vec4 a = keMatahari * vec4(mata, 1.0);
  vec4 b = keMatahari * vec4(arah, 0.0);
  potong(a.x - batas.x * a.w, b.x - batas.x * b.w, awal, akhir);
  potong(batas.z * a.w - a.x, batas.z * b.w - b.x, awal, akhir);
  potong(a.y - batas.y * a.w, b.y - batas.y * b.w, awal, akhir);
  potong(batas.w * a.w - a.y, batas.w * b.w - b.y, awal, akhir);
  potong(dinding - mata.x, -arah.x, awal, akhir);

  float sinar = 0.0;
  if (akhir > awal) {
    float langkah = (akhir - awal) / float(jumlahLangkah);
    // Pola derau bergeser tiap frame, jadi mata melihatnya sebagai kabut halus, bukan bintik tetap.
    float t = awal + langkah * derau(gl_FragCoord.xy + 5.588238 * urutan);
    // Letak di gambar roster, letak di gumpalan, dan redupnya berubah tetap di tiap langkah, jadi cukup ditambahkan.
    vec3 s = a.xyw + b.xyw * t;
    vec3 majuS = b.xyw * langkah;
    vec3 g = (mata + arah * t) * GUMPAL + waktu * vec3(0.21, -0.13, 0.17);
    vec3 majuG = arah * langkah * GUMPAL;
    float redup = exp(-t * 0.13);
    float susut = exp(-langkah * 0.13);
    for (int i = 0; i < jumlahLangkah; i++) {
      float terang = textureLod(roster, s.xy / s.z, KABURNYA).r;
      vec3 gelombang = sin(g);
      sinar += terang * (0.72 + 0.28 * gelombang.x * gelombang.y * gelombang.z) * redup;
      s += majuS;
      g += majuG;
      redup *= susut;
    }
    sinar *= langkah;
  }
  // Rata-rata kabut di tiap 2x2 titik, kecuali di tepi benda. Bintik deraunya hilang tanpa menambah langkah.
  vec2 sisi = 0.5 - mod(floor(gl_FragCoord.xy), 2.0);
  float menerus = step(fwidth(jarak), jarak * 0.06);
  sinar += dFdx(sinar) * sisi.x * menerus;
  sinar += dFdy(sinar) * sisi.y * menerus;
  gl_FragColor = vec4(sinar, jarak, 0.0, 1.0);
}
`;

const campur = /* glsl */ `
uniform sampler2D sinarKecil;
uniform mat4 balikKamera;
uniform vec3 mata;
uniform vec3 arahMatahari;
uniform vec3 warnaSinar;
uniform vec3 warnaTeduh;
uniform vec3 warnaTerang;
uniform vec3 putih;
uniform float pekat;

void mainImage(const in vec4 masuk, const in vec2 uv, const in float depth, out vec4 keluar) {
  vec4 q = balikKamera * vec4(vec3(uv, depth) * 2.0 - 1.0, 1.0);
  vec3 arah = q.xyz / q.w - mata;
  float jarak = length(arah);
  arah /= jarak;
  jarak = min(jarak, 15.0);

  // Rata-rata empat titik terdekat. Titik milik benda lain, yang jaraknya berbeda, hampir tidak dihitung,
  // supaya kabut di belakang benda tidak merembes ke tepinya.
  vec2 letak = gl_FragCoord.xy * 0.5 - 0.5;
  ivec2 pojok = ivec2(floor(letak));
  vec2 sisa = fract(letak);
  ivec2 ujung = textureSize(sinarKecil, 0) - 1;
  vec2 jumlah = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    ivec2 geser = ivec2(i & 1, i >> 1);
    vec2 s = texelFetch(sinarKecil, clamp(pojok + geser, ivec2(0), ujung), 0).rg;
    vec2 dekat = mix(1.0 - sisa, sisa, vec2(geser));
    jumlah += vec2(s.r, 1.0) * dekat.x * dekat.y * (step(abs(s.g - jarak), jarak * 0.06) + 0.001);
  }
  float sinar = jumlah.x / jumlah.y;

  float hadap = dot(arah, arahMatahari);
  // Fase Henyey-Greenstein: berkas lebih terang saat kamera menghadap ke arah datangnya cahaya.
  // Ke arah lain hampir tidak ada, supaya roti yang gelap di etalase tidak tertutup selubung pucat.
  float fase = 0.75 / pow(1.25 - hadap, 1.5);
  float tebal = 1.0 - exp(-jarak * pekat);
  vec3 udara = mix(warnaTeduh, warnaTerang, smoothstep(-0.25, 0.95, hadap));
  keluar = vec4((mix(masuk.rgb, udara, tebal) + warnaSinar * sinar * fase) * putih, masuk.a);
}
`;

export class Kabut extends Effect {
  readonly sasaran: WebGLRenderTarget;
  readonly penelusur: ShaderMaterial;
  private readonly pelukis: ShaderPass;

  constructor(
    private readonly kamera: PerspectiveCamera,
    roster: Texture,
    keMatahari: Matrix4,
    /** Kotak roster di gambar siluetnya: kiri, bawah, kanan, atas. */
    batas: Vector4,
    arahMatahari: Vector3,
  ) {
    const sasaran = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      depthBuffer: false,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
    });
    const balikKamera = new Uniform(new Matrix4());
    const mata = new Uniform(new Vector3());
    super("Kabut", campur, {
      attributes: EffectAttribute.DEPTH,
      blendFunction: BlendFunction.SRC,
      uniforms: new Map<string, Uniform>([
        ["sinarKecil", new Uniform(sasaran.texture)],
        ["balikKamera", balikKamera],
        ["mata", mata],
        ["arahMatahari", new Uniform(arahMatahari)],
        ["warnaSinar", new Uniform(new Color(0.24, 0.12, 0.036))],
        ["warnaTeduh", new Uniform(new Color(0.09, 0.1, 0.075))],
        ["warnaTerang", new Uniform(new Color(1, 0.6, 0.28))],
        // Keseimbangan putih: kamera menyesuaikan diri dengan lampu yang hangat.
        ["putih", new Uniform(new Vector3(1.03, 1.09, 1.27))],
        ["pekat", new Uniform(0.02)],
      ]),
    });
    this.sasaran = sasaran;
    this.penelusur = new ShaderMaterial({
      // Tingkat mipmap: cukup kabur supaya langkah yang jarang tidak menimbulkan bintik.
      defines: { KABURNYA: "3.4" },
      uniforms: {
        kedalaman: new Uniform(null),
        roster: new Uniform(roster),
        keMatahari: new Uniform(keMatahari),
        balikKamera,
        mata,
        batas: new Uniform(batas),
        dinding: new Uniform(RUANG.kanan),
        waktu: new Uniform(0),
        urutan: new Uniform(0),
        jumlahLangkah: new Uniform(0),
      },
      vertexShader: "void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }",
      fragmentShader: telusur,
      blending: NoBlending,
      depthTest: false,
      depthWrite: false,
    });
    this.pelukis = new ShaderPass(this.penelusur);
  }

  /** `langkah` adalah banyaknya titik yang diperiksa di sepanjang tiap sinar. */
  siapkan(delta: number, langkah: number) {
    const { waktu, urutan, jumlahLangkah } = this.penelusur.uniforms;
    jumlahLangkah.value = langkah;
    waktu.value += delta;
    urutan.value = (urutan.value + 1) % 64;
  }

  override setDepthTexture(kedalaman: Texture) {
    this.penelusur.uniforms.kedalaman.value = kedalaman;
  }

  override setSize(lebar: number, tinggi: number) {
    this.sasaran.setSize(Math.ceil(lebar / 2), Math.ceil(tinggi / 2));
  }

  override update(gl: WebGLRenderer) {
    const { balikKamera, mata } = this.penelusur.uniforms;
    balikKamera.value.multiplyMatrices(this.kamera.matrixWorld, this.kamera.projectionMatrixInverse);
    mata.value.setFromMatrixPosition(this.kamera.matrixWorld);
    this.pelukis.render(gl, null, this.sasaran);
  }
}
