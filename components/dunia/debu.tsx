import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, type RefObject } from "react";
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, ShaderMaterial, type Points } from "three";
import type { Matahari } from "./matahari";
import { RUANG } from "./tata";
import { acak } from "./tekstur";

function terbangkan({ uniforms }: ShaderMaterial, lewat: number, skala: number) {
  uniforms.waktu.value += lewat;
  uniforms.skala.value = skala;
}

/** Butir terbanyak, dipakai di mutu penuh. Mutu di bawahnya hanya menggambar sebagian. */
const TERBANYAK = 220;

/** Tepung yang melayang. Hanya terlihat saat butirnya melewati berkas cahaya dari roster. */
export function Debu({ matahari, jumlah, debuRef }: { matahari: Matahari; jumlah: number; debuRef: RefObject<Points | null> }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const tinggi = useThree((s) => s.size.height);

  const { geometri, bahan } = useMemo(() => {
    const r = acak(41);
    const posisi = new Float32Array(TERBANYAK * 3);
    const benih = new Float32Array(TERBANYAK * 2);
    for (let i = 0; i < TERBANYAK; i++) {
      posisi.set(
        [RUANG.kiri + 0.7 + r() * (RUANG.kanan - RUANG.kiri - 0.8), 0.1 + r() * 2.6, 2.6 - r() * 10],
        i * 3,
      );
      benih.set([r(), r()], i * 2);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(posisi, 3));
    g.setAttribute("benih", new Float32BufferAttribute(benih, 2));
    const b = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        roster: { value: matahari.tekstur },
        keMatahari: { value: matahari.matriks },
        warna: { value: new Color("#ffd79a").multiplyScalar(1.5) },
        waktu: { value: 0 },
        skala: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute vec2 benih;
        uniform sampler2D roster;
        uniform mat4 keMatahari;
        uniform float waktu, skala;
        varying float vTerang;
        void main() {
          vec3 p = position;
          float s = benih.x * 6.283;
          p += vec3(sin(waktu * 0.17 + s), sin(waktu * 0.11 + s * 2.0) * 0.8, cos(waktu * 0.13 + s)) * 0.28;
          vec4 q = keMatahari * vec4(p, 1.0);
          float sinar = textureLod(roster, q.xy / q.w, 1.0).r;
          float kedip = 0.55 + 0.45 * sin(waktu * (0.6 + benih.y) + s);
          vec4 m = viewMatrix * vec4(p, 1.0);
          vTerang = sinar * kedip * smoothstep(0.35, 1.1, -m.z) * smoothstep(9.0, 4.0, -m.z);
          gl_Position = projectionMatrix * m;
          gl_PointSize = min((0.006 + benih.y * 0.009) * skala / -m.z, 26.0) * step(0.01, vTerang);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 warna;
        varying float vTerang;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(warna * vTerang * smoothstep(1.0, 0.1, d), 1.0);
        }`,
    });
    return { geometri: g, bahan: b };
  }, [matahari]);

  useEffect(
    () => () => {
      geometri.dispose();
      bahan.dispose();
    },
    [geometri, bahan],
  );

  useFrame((_, delta) => {
    if (debuRef.current) terbangkan(debuRef.current.material as ShaderMaterial, Math.min(delta, 0.05), tinggi * dpr * 1.5);
  });

  return (
    <points ref={debuRef} geometry={geometri} geometry-drawRange-count={jumlah} material={bahan} frustumCulled={false} />
  );
}
