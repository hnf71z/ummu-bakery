import type { Camera, Mesh, WebGLRenderer } from "three";

/**
 * Menanyakan ke kartu grafis apakah sebuah benda terlihat di layar atau seluruhnya tertutup benda lain. Jawabannya
 * datang satu atau dua gambar kemudian, jadi tidak ada yang menunggu. Bendanya harus digambar setelah semua yang bisa
 * menutupinya (lihat URUTAN di tata.ts).
 */
export class Pengintip {
  /** Dianggap terlihat sampai ada jawaban. */
  tampak = true;
  /** Pertanyaan berikutnya menunggu bendanya digambar. */
  private bertanya = false;
  /** Bendanya sedang digambar, jadi pertanyaannya belum ditutup. */
  private terbuka = false;
  private tanya: WebGLQuery | null = null;

  /** `kamera` adalah kamera pembeli. Gambar dari kamera lain, seperti pantulan, tidak dihitung. */
  pasang(benda: Mesh, kamera: Camera) {
    benda.onBeforeRender = (gl, _, k) => {
      if (!this.bertanya || k !== kamera) return;
      const c = gl.getContext() as WebGL2RenderingContext;
      this.bertanya = false;
      this.terbuka = true;
      this.tanya = c.createQuery();
      c.beginQuery(c.ANY_SAMPLES_PASSED, this.tanya);
    };
    benda.onAfterRender = (gl) => {
      if (!this.terbuka) return;
      this.terbuka = false;
      const c = gl.getContext() as WebGL2RenderingContext;
      c.endQuery(c.ANY_SAMPLES_PASSED);
    };
  }

  /** Dipanggil sekali di awal tiap gambar: membaca jawaban yang sudah datang, lalu bertanya lagi. */
  perbarui(gl: WebGLRenderer) {
    const c = gl.getContext() as WebGL2RenderingContext;
    if (this.tanya) {
      if (!c.getQueryParameter(this.tanya, c.QUERY_RESULT_AVAILABLE)) return;
      this.tampak = Boolean(c.getQueryParameter(this.tanya, c.QUERY_RESULT));
      c.deleteQuery(this.tanya);
      this.tanya = null;
    } else if (this.bertanya) {
      // Sudah ditanyakan, tetapi bendanya tidak ikut digambar karena berada di luar layar.
      this.tampak = false;
    }
    this.bertanya = true;
  }
}
