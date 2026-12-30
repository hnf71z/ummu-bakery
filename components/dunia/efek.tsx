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
import { HalfFloatType, Material, type Group, type PerspectiveCamera, type Points } from "three";
import { PenjagaBayangan } from "./bayangan";
import { Kabut } from "./kabut";
import { useAdegan } from "./keadaan";
import type { Matahari } from "./matahari";
import type { Pantulan } from "./pantulan";
import { napas, panaskan, rakitLayar } from "./pemanasan";
import { PotretRuang } from "./potret";
import { ARAH_MATAHARI } from "./tata";

/** 0 hemat, 1 sedang, 2 penuh. */
export type Mutu = 0 | 1 | 2;
/**
 * Semua yang berubah saat mutu turun, dan semuanya hanya angka. Mengganti shader atau jenis kanvas membuat kartu grafis
 * menyiapkan semua bahan dari awal, dan halamannya membeku beberapa detik justru di perangkat yang lambat.
 */
export const PENGATURAN = [
  { dpr: 1, bayangan: 1024, langkah: 10, debu: 90 },
  { dpr: 1.5, bayangan: 1024, langkah: 16, debu: 140 },
  { dpr: 1.75, bayangan: 2048, langkah: 26, debu: 220 },
] as const;
/** Penghalus tepi menentukan jenis kanvas, jadi dipilih menurut mutu awal dan tidak ikut turun. */
const PENGHALUS = [0, 2, 4] as const;

/** Titik kanvas per titik layar, paling banyak. Laptop di mutu hemat dikurangi lagi, karena penghalusnya tetap penuh. */
export const ketajaman = (mutu: Mutu, awal: Mutu) => (mutu === 0 && awal === 2 ? 0.85 : PENGATURAN[mutu].dpr);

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
  const [penghalus] = useState(() => PENGHALUS[mutu]);
  const [bayangan] = useState(() => new PenjagaBayangan());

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
    });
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
    pantulan.samakan(composer.inputBuffer);
    alat.current = { composer, kabut, bloom, akhir };
    return () => {
      composer.dispose();
      alat.current = null;
    };
  }, [gl, scene, camera, matahari, pantulan, penghalus]);

  useEffect(() => {
    alat.current?.composer.setSize(size.width, size.height, false);
    pantulan.setSize(size.width * Math.min(dpr, 1.25), size.height * Math.min(dpr, 1.25));
  }, [size, dpr, pantulan]);

  const terakit = useCahayaRuang(matahari, alat);

  useFrame((s, delta) => {
    const a = alat.current;
    if (!a || !terakit.current) return;
    s.scene.updateMatrixWorld();
    if (bayangan.berubah(s.scene)) s.gl.shadowMap.needsUpdate = true;
    pantulan.nyalakan(mutu === 2);
    if (mutu === 2) {
      const sembunyi = [lantaiRef.current, debuRef.current].filter((o) => o !== null);
      pantulan.render(s.gl, s.scene, s.camera as PerspectiveCamera, sembunyi);
    }
    a.kabut.siapkan(Math.min(delta, 0.05), PENGATURAN[mutu].langkah);
    a.composer.render(delta);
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
