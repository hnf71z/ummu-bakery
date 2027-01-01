import { useFrame, useThree } from "@react-three/fiber";
import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  HalfFloatType,
  Material,
  RGBFormat,
  UnsignedInt101111Type,
  type Group,
  type Mesh,
  type PerspectiveCamera,
  type Points,
  type WebGLRenderer,
} from "three";
import { PenjagaBayangan } from "./bayangan";
import { Irama } from "./irama";
import { Kabut } from "./kabut";
import { useAdegan } from "./keadaan";
import type { Matahari } from "./matahari";
import type { Pantulan } from "./pantulan";
import { napas, panaskan, rakitLayar } from "./pemanasan";
import { Pengintip } from "./pengintip";
import { PotretRuang } from "./potret";
import { ARAH_MATAHARI } from "./tata";

/** 0 hemat, 1 sedang, 2 penuh. */
export type Mutu = 0 | 1 | 2;
/**
 * Semua yang berubah saat mutu turun, dan semuanya hanya angka. Mengganti shader atau jenis kanvas membuat kartu grafis
 * menyiapkan semua bahan dari awal, dan halamannya membeku beberapa detik justru di perangkat yang lambat.
 */
export const PENGATURAN = [
  { bayangan: 1024, langkah: 10, debu: 90 },
  { bayangan: 1024, langkah: 16, debu: 140 },
  { bayangan: 2048, langkah: 26, debu: 220 },
] as const;
/**
 * Penghalus tepi menentukan jenis kanvas, jadi dipilih menurut mutu awal dan tidak ikut turun. Di layar yang rapat
 * titiknya, dua contoh per titik sudah tidak bisa dibedakan dari empat, dan jauh lebih ringan.
 */
const penghalusTepi = (mutu: Mutu) => (mutu === 0 ? 0 : mutu === 2 && devicePixelRatio < 1.5 ? 4 : 2);

/**
 * Titik kanvas per titik layar, paling banyak. Di atas 1,5 bedanya tidak terlihat, padahal bebannya bertambah sepertiga.
 * Laptop yang mutunya turun dikurangi lebih jauh, karena layarnya jauh lebih besar daripada layar HP.
 */
export const ketajaman = (mutu: Mutu, awal: Mutu) => (awal === 2 ? [0.85, 1.2, 1.5] : [1, 1.5, 1.5])[mutu];

/** Bisakah kartu grafis memakai warna 11 bit tanpa kanal alfa bersama penghalus tepi sebanyak `contoh`? */
function bisaRingkas(gl: WebGLRenderer, contoh: number): boolean {
  if (!gl.extensions.has("EXT_color_buffer_float")) return false;
  const c = gl.getContext() as WebGL2RenderingContext;
  const bisa = c.getInternalformatParameter(c.RENDERBUFFER, c.R11F_G11F_B10F, c.SAMPLES) as Int32Array | null;
  return (bisa?.[0] ?? 0) >= contoh;
}

type Props = {
  matahari: Matahari;
  pantulan: Pantulan;
  lantaiRef: RefObject<Group | null>;
  debuRef: RefObject<Points | null>;
  mutu: Mutu;
};

type Alat = { composer: EffectComposer; kabut: Kabut; bloom: BloomEffect; akhir: EffectPass };

/** Menggambar tiap frame: pantulan lantai, adegan, lalu kabut, bloom, dan pemetaan nada. */
export function Efek({ matahari, pantulan, lantaiRef, debuRef, mutu }: Props) {
  const { gl, scene, camera, size } = useThree();
  const dpr = useThree((s) => s.viewport.dpr);
  const alat = useRef<Alat | null>(null);
  const [penghalus] = useState(() => penghalusTepi(mutu));
  const [bayangan] = useState(() => new PenjagaBayangan());
  const [pengintip] = useState(() => new Pengintip());
  const [irama] = useState(() => new Irama());

  useEffect(() => {
    // Kanvas ini baru saja dicabut kartu grafis. Panggung menggantinya begitu kabarnya sampai.
    if (gl.getContext().isContextLost()) return;
    const composer = new EffectComposer(gl, { frameBufferType: HalfFloatType, multisampling: penghalus });
    const { tekstur, matriks, batas } = matahari;
    const kabut = new Kabut(camera as PerspectiveCamera, tekstur, matriks, batas, ARAH_MATAHARI);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({
      intensity: 0.5,
      luminanceThreshold: 1.2,
      luminanceSmoothing: 0.6,
      mipmapBlur: true,
      radius: 0.72,
      levels: 7,
    });
    // Cahaya yang menyebar itu kabur, jadi cukup dihitung di separuh ukuran layar.
    bloom.luminancePass.resolution.scale = 0.5;
    const akhir = new EffectPass(
      camera,
      kabut,
      bloom,
      new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
      new VignetteEffect({ offset: 0.32, darkness: 0.36 }),
    );
    // Menghapus garis-garis halus di dinding yang gradasinya tipis.
    akhir.dithering = true;
    composer.addPass(akhir);
    // Warna tanpa kanal alfa memakai separuh memori, dan kartu grafis menghabiskan banyak waktu untuk memindahkannya.
    // Dipasang setelah addPass, karena tiap pass meniru jenis kanvas ini tanpa ikut mengganti formatnya.
    if (bisaRingkas(gl, penghalus)) {
      composer.inputBuffer.texture.format = RGBFormat;
      composer.inputBuffer.texture.type = UnsignedInt101111Type;
    }
    pantulan.samakan(composer.inputBuffer);
    alat.current = { composer, kabut, bloom, akhir };
    return () => {
      composer.dispose();
      alat.current = null;
    };
  }, [gl, scene, camera, matahari, pantulan, penghalus]);

  useEffect(() => {
    if (alat.current) {
      const { composer, bloom } = alat.current;
      composer.setSize(size.width, size.height, false);
      const { width, height } = bloom.luminancePass.resolution;
      bloom.mipmapBlurPass.setSize(width, height);
    }
    pantulan.setSize(size.width * Math.min(dpr, 1.25), size.height * Math.min(dpr, 1.25));
  }, [size, dpr, pantulan]);

  useEffect(() => {
    const karpet = lantaiRef.current?.getObjectByName("karpet");
    if (karpet) pengintip.pasang(karpet as Mesh, camera);
  }, [pengintip, lantaiRef, camera]);

  const terakit = useCahayaRuang(matahari, alat);

  useFrame((s, delta) => {
    const a = alat.current;
    if (!a || !terakit.current) return;
    const lewat = irama.lewat(s, delta);
    if (lewat === 0) return;
    s.scene.updateMatrixWorld();
    if (bayangan.berubah(s.scene)) s.gl.shadowMap.needsUpdate = true;
    pantulan.nyalakan(mutu === 2);
    if (mutu === 2) pengintip.perbarui(s.gl);
    // Di depan etalase dan meja kasir, lantai hanya terlihat di celah sempit. Di sana cukup pantulan yang terakhir.
    if (mutu === 2 && pengintip.tampak) {
      const sembunyi = [lantaiRef.current, debuRef.current].filter((o) => o !== null);
      pantulan.render(s.gl, s.scene, s.camera as PerspectiveCamera, sembunyi);
    }
    a.kabut.siapkan(Math.min(lewat, 0.05), PENGATURAN[mutu].langkah);
    a.composer.render(lewat);
  }, 1);

  return null;
}

/**
 * Menyiapkan cahaya, shader, dan bahan sebelum toko pertama kali tampil.
 * Ref yang dikembalikan menjadi true setelah semuanya siap. Sebelum itu Efek belum boleh menggambar.
 */
function useCahayaRuang(matahari: Matahari, alat: RefObject<Alat | null>): RefObject<boolean> {
  const { gl, scene, camera } = useThree();
  const terakit = useRef(false);

  useEffect(() => {
    let batal = false;
    let ruang: PotretRuang | null = null;

    const siapkan = async () => {
      if (!alat.current) return;
      const { composer, kabut, bloom, akhir } = alat.current;
      // Memeriksa galat shader memaksa browser menunggu, jadi hanya dilakukan saat pengembangan.
      gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
      gl.shadowMap.autoUpdate = false;
      scene.environmentIntensity = 0.55;

      ruang = new PotretRuang(gl, composer.inputBuffer);
      const pengabur = Object.values(bloom.mipmapBlurPass).filter((b) => b instanceof Material);
      await Promise.all([
        matahari.potret(gl),
        rakitLayar(gl, [bloom.luminancePass.fullscreenMaterial, ...pengabur], ruang.sisi),
        rakitLayar(gl, [kabut.penelusur], kabut.sasaran),
        rakitLayar(gl, [akhir.fullscreenMaterial], null),
      ]);
      if (batal) return;

      // Ada tidaknya potret ruangan ikut menentukan isi shader, jadi yang gelap dipasang dulu.
      scene.environment = ruang.gelap();
      await napas();
      if (batal) return;

      await panaskan({
        gl,
        scene,
        camera,
        tujuan: ruang.sisi,
        saatMaju: (bagian) => useAdegan.setState({ kemajuan: 0.5 + bagian / 2 }),
        batal: () => batal,
      });
      if (batal) return;

      // Potret kedua sudah ikut diterangi oleh yang pertama.
      for (let i = 0; i < 2; i++) {
        gl.shadowMap.needsUpdate = true;
        scene.environment = ruang.ambil(scene);
      }
      ruang.rapikan();
      terakit.current = true;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!batal) useAdegan.setState({ status: "siap" });
        }),
      );
    };
    // Ditunda satu putaran, supaya efek ganda React di mode pengembangan tidak memotret dua kali.
    const tunda = setTimeout(siapkan, 0);

    return () => {
      batal = true;
      terakit.current = false;
      clearTimeout(tunda);
      scene.environment = null;
      ruang?.buang();
      matahari.buang();
      if (useAdegan.getState().status === "siap") useAdegan.setState({ status: "memuat" });
    };
  }, [gl, scene, camera, matahari, alat]);

  return terakit;
}
