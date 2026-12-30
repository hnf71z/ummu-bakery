import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Vector3 } from "three";
import type { Aset } from "./aset";
import { BonekaKasir } from "./boneka-kasir";
import { laju, useAdegan } from "./keadaan";
import { KASIR } from "./tata";

const pandang = new Vector3();

/** Kasir berdiri di belakang meja. Matanya mengikuti pembeli, dan sedikit mengikuti pointer. */
export function Kasir({ aset }: { aset: Aset }) {
  const boneka = useMemo(() => new BonekaKasir(aset.kasir), [aset]);
  useEffect(() => () => boneka.buang(), [boneka]);

  useFrame(({ camera }, delta) => {
    const { gestur, bicara } = useAdegan.getState();
    pandang.copy(camera.position);
    pandang.x -= KASIR.x;
    pandang.y -= KASIR.y;
    pandang.z -= KASIR.z;
    if (laju.pointer.aktif) {
      pandang.x += laju.pointer.x * 0.9;
      pandang.y += laju.pointer.y * 0.4;
    }
    boneka.perbarui(Math.min(delta, 0.05), { gestur, bicara, pandang });
  });

  return <primitive object={boneka.akar} position={[KASIR.x, KASIR.y, KASIR.z]} />;
}
