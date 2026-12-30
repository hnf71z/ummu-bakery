import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, Vector3 } from "three";
import { jangkar, laju } from "./keadaan";
import { TITIK } from "./tata";
import { TEPI_LABEL } from "./ukuran";

/** Jarak ke panel, dalam piksel, yang terlalu sempit untuk kata terpanjang di balon ucapan. */
const SEMPIT = 240;

const v = new Vector3();

/** Menulis letak titik ke --x dan --y, dan jaraknya ke panel ke --sisa. Elemennya sendiri yang memakai angka itu. */
export function Penunjuk() {
  const lama = useRef(new WeakMap<HTMLElement, string>());
  useFrame(({ camera, size }) => {
    for (const [nama, el] of jangkar) {
      const titik = TITIK[nama];
      if (!titik) continue;
      v.set(...titik).project(camera);
      const x = MathUtils.clamp(((v.x + 1) / 2) * size.width, 0, size.width).toFixed(1);
      const y = MathUtils.clamp(((1 - v.y) / 2) * size.height, 0, innerHeight - TEPI_LABEL).toFixed(1);
      const sisa = Math.round((laju.jendela?.kanan ?? size.width) - Number(x));
      const kini = `${x} ${y} ${sisa}`;
      if (lama.current.get(el) === kini) continue;
      lama.current.set(el, kini);
      el.style.setProperty("--x", `${x}px`);
      el.style.setProperty("--y", `${y}px`);
      el.style.setProperty("--sisa", `${sisa}px`);
      el.toggleAttribute("data-sempit", sisa < SEMPIT);
    }
  });
  return null;
}
