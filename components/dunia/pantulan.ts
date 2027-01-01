import {
  HalfFloatType,
  LinearMipmapLinearFilter,
  Matrix4,
  MeshStandardMaterial,
  PerspectiveCamera,
  Vector3,
  WebGLRenderTarget,
  type Object3D,
  type Scene,
  type WebGLRenderer,
} from "three";
import { KARPET, KEPING } from "./tata";

/**
 * Pantulan di lantai tegel (bidang y = 0). Kamera dicerminkan ke bawah lantai, adegan digambar
 * sekali lagi dengan resolusi rendah, lalu bahan lantai mengambilnya dengan sudut Fresnel.
 */
export class Pantulan {
  readonly sasaran = new WebGLRenderTarget(512, 512, {
    type: HalfFloatType,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  });
  readonly seragam = {
    pantulan: { value: this.sasaran.texture },
    matriksPantulan: { value: new Matrix4() },
    kuatPantulan: { value: 0 },
  };
  private readonly kamera = new PerspectiveCamera();
  private readonly arah = new Vector3();

  /** Kanvasnya sejenis dengan kanvas utama, supaya kartu grafis tidak menyiapkan semua bahan dua kali. */
  samakan(kanvasUtama: WebGLRenderTarget) {
    const kedalaman = kanvasUtama.depthTexture?.clone() ?? null;
    // Salinannya masih tercatat milik kanvas utama. Kalau dibiarkan, ukurannya tidak ikut berubah bersama jendela.
    if (kedalaman) kedalaman.renderTarget = null;
    this.sasaran.dispose();
    this.sasaran.samples = kanvasUtama.samples;
    this.sasaran.texture.format = kanvasUtama.texture.format;
    this.sasaran.texture.type = kanvasUtama.texture.type;
    this.sasaran.depthTexture = kedalaman;
    this.sasaran.resolveDepthBuffer = false;
  }

  setSize(lebar: number, tinggi: number) {
    this.sasaran.setSize(Math.max(1, Math.round(lebar / 4)), Math.max(1, Math.round(tinggi / 4)));
  }

  nyalakan(nyala: boolean) {
    this.seragam.kuatPantulan.value = nyala ? 1 : 0;
  }

  render(gl: WebGLRenderer, adegan: Scene, kamera: PerspectiveCamera, sembunyi: Object3D[]) {
    const c = this.kamera;
    c.position.setFromMatrixPosition(kamera.matrixWorld);
    kamera.getWorldDirection(this.arah);
    c.position.y *= -1;
    this.arah.y *= -1;
    c.up.set(0, -1, 0);
    c.lookAt(this.arah.add(c.position));
    c.projectionMatrix.copy(kamera.projectionMatrix);
    // Kamera cermin melihat kiri dan kanan tertukar, jadi geseran lensanya juga dibalik.
    c.projectionMatrix.elements[8] *= -1;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.updateMatrixWorld();
    this.seragam.matriksPantulan.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(c.projectionMatrix)
      .multiply(c.matrixWorldInverse);

    const tampak = sembunyi.map((o) => o.visible);
    sembunyi.forEach((o) => (o.visible = false));
    gl.setRenderTarget(this.sasaran);
    gl.clear();
    gl.render(adegan, c);
    gl.setRenderTarget(null);
    sembunyi.forEach((o, i) => (o.visible = tampak[i]));
  }

  pasang(bahan: MeshStandardMaterial) {
    bahan.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.seragam);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform mat4 matriksPantulan;\nvarying vec4 vPantul;\nvarying vec2 vKeping;")
        .replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nvec4 diDunia = modelMatrix * vec4(transformed, 1.0);\nvPantul = matriksPantulan * diDunia;\nvKeping = diDunia.xz;",
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform sampler2D pantulan;\nuniform float kuatPantulan;\nvarying vec4 vPantul;\nvarying vec2 vKeping;",
        )
        .replace(
          "#include <opaque_fragment>",
          /* glsl */ `
          if (kuatPantulan > 0.0) {
            // Tiap keping tegel sedikit miring, jadi pantulannya patah di garis nat.
            vec2 keping = floor((vKeping - vec2(${KARPET.kiri.toFixed(3)}, 0.0)) / ${KEPING.toFixed(3)});
            vec2 miring = fract(sin(vec2(dot(keping, vec2(12.9, 78.2)), dot(keping, vec2(39.3, 11.1)))) * 43758.5) - 0.5;
            vec2 u = vPantul.xy / vPantul.w + miring * vec2(0.012, 0.02);
            float pandang = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
            float fresnel = 0.03 + 0.4 * pow(pandang, 3.6);
            outgoingLight += textureLod(pantulan, u, 0.6).rgb * fresnel * kuatPantulan;
          }
          #include <opaque_fragment>`,
        );
    };
  }

  buang() {
    this.sasaran.dispose();
  }
}
