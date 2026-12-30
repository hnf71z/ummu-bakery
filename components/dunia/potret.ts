import {
  CubeCamera,
  HalfFloatType,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  PMREMGenerator,
  ShaderMaterial,
  WebGLCubeRenderTarget,
  type Camera,
  type Scene,
  type Texture,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import { rakit } from "./pemanasan";

const UKURAN = 128;

/**
 * Foto ruangan ke enam arah, supaya enamel memantulkan roster dan dinding yang benar-benar ada.
 * Tiap arah digambar dulu di `sisi`, baru disalin ke kubus. `sisi` sejenis dengan kanvas utama, karena kartu grafis
 * menyiapkan semua bahan dari awal untuk tiap jenis kanvas. Di kunjungan pertama itu memakan satu detik lebih.
 */
export class PotretRuang {
  readonly sisi: WebGLRenderTarget;
  private readonly gl: WebGLRenderer;
  private readonly penyaring: PMREMGenerator;
  private readonly kubus = new WebGLCubeRenderTarget(UKURAN, { type: HalfFloatType, depthBuffer: false });
  private readonly kamera = new CubeCamera(0.1, 30, this.kubus);
  private readonly penyalin: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly datar = new OrthographicCamera();
  private hasil: WebGLCubeRenderTarget | null = null;

  constructor(gl: WebGLRenderer, kanvasUtama: WebGLRenderTarget) {
    this.gl = gl;
    this.penyaring = new PMREMGenerator(gl);
    this.sisi = kanvasUtama.clone();
    this.sisi.setSize(UKURAN, UKURAN);
    this.penyalin = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: { gambar: { value: this.sisi.texture } },
        vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: "uniform sampler2D gambar; varying vec2 v; void main() { gl_FragColor = texture2D(gambar, v); }",
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.penyalin.frustumCulled = false;
    // Dititipkan sekarang, supaya sudah jadi saat dipakai. `tujuan`-nya sama dengan saat dipakai nanti.
    rakit(gl, this.penyalin, this.datar, this.kubus);
    gl.setRenderTarget(this.kubus);
    this.penyaring.compileCubemapShader();
    gl.setRenderTarget(null);

    this.kamera.position.set(0.25, 1.25, -1.6);
    this.kamera.coordinateSystem = gl.coordinateSystem;
    this.kamera.updateCoordinateSystem();
    this.kamera.updateMatrixWorld();
  }

  /** Foto ruangan yang gelap gulita, dipakai selagi shader dirakit. */
  gelap(): Texture {
    this.kubus.clear(this.gl, true, false, false);
    return this.saring();
  }

  ambil(adegan: Scene): Texture {
    const { gl, sisi, kubus } = this;
    const semula = gl.autoClear;
    gl.autoClear = true;
    this.kamera.children.forEach((arah, i) => {
      gl.setRenderTarget(sisi);
      gl.render(adegan, arah as Camera);
      gl.setRenderTarget(kubus, i);
      gl.render(this.penyalin, this.datar);
    });
    gl.setRenderTarget(null);
    gl.autoClear = semula;
    return this.saring();
  }

  private saring(): Texture {
    this.hasil = this.penyaring.fromCubemap(this.kubus.texture, this.hasil);
    return this.hasil.texture;
  }

  /** Setelah fotonya jadi, kanvas kerjanya tidak dipakai lagi. */
  rapikan() {
    this.sisi.dispose();
    this.kubus.dispose();
    this.penyaring.dispose();
    this.penyalin.geometry.dispose();
    this.penyalin.material.dispose();
  }

  buang() {
    this.rapikan();
    this.hasil?.dispose();
  }
}
