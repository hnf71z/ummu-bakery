import { createRoot, events, extend, type ReconcilerRoot, type RenderProps, type Size } from "@react-three/fiber";
import { Component, useInsertionEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  BoxGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  PointLight,
  Points,
  SpotLight,
} from "three";

/**
 * Yang boleh ditulis sebagai elemen JSX di dalam Kanvas. Elemen lain harus didaftarkan dulu di sini. Kalau lupa,
 * pesan galatnya menyebut nama yang kurang.
 */
extend({ BoxGeometry, DirectionalLight, Group, HemisphereLight, InstancedMesh, Mesh, PointLight, Points, SpotLight });

type Props = Pick<
  RenderProps<HTMLCanvasElement>,
  "camera" | "dpr" | "flat" | "frameloop" | "gl" | "shadows"
> & { children: ReactNode };

/** Galat di dalam adegan diteruskan ke pohon React di luarnya, supaya halaman bisa beralih ke foto. */
class Teruskan extends Component<{ onGalat: (e: unknown) => void; children: ReactNode }, { rusak: boolean }> {
  state = { rusak: false };
  static getDerivedStateFromError() {
    return { rusak: true };
  }
  componentDidCatch(e: unknown) {
    this.props.onGalat(e);
  }
  render() {
    return this.state.rusak ? null : this.props.children;
  }
}

/**
 * Pengganti <Canvas> milik React Three Fiber. <Canvas> mendaftarkan seluruh isi three.js, jadi bagian yang tidak
 * pernah dipakai toko ini ikut terunduh, sekitar seperdelapan dari kode 3D-nya.
 */
export function Kanvas({ children, ...atur }: Props) {
  const wadah = useRef<HTMLDivElement>(null);
  const kanvas = useRef<HTMLCanvasElement>(null);
  const akar = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null);
  const [ukuran, setUkuran] = useState<Size | null>(null);
  const [galat, setGalat] = useState<{ isi: unknown } | null>(null);
  if (galat) throw galat.isi;

  useLayoutEffect(() => {
    const el = wadah.current!;
    const pengamat = new ResizeObserver(() => {
      const { width, height, top, left } = el.getBoundingClientRect();
      if (width > 0 && height > 0) setUkuran({ width, height, top, left });
    });
    pengamat.observe(el);
    return () => pengamat.disconnect();
  }, []);

  // Pembersihan di sini hanya berjalan saat kanvasnya benar-benar dibuang, bukan saat halamannya disembunyikan React.
  useInsertionEffect(
    () => () => {
      akar.current?.unmount();
      akar.current = null;
    },
    [],
  );

  useLayoutEffect(() => {
    if (!ukuran) return;
    const teruskan = (isi: unknown) => setGalat({ isi });
    akar.current ??= createRoot(kanvas.current!);
    akar.current
      .configure({ ...atur, events, size: ukuran, onCreated: (s) => s.events.connect?.(wadah.current!) })
      .catch(teruskan);
    akar.current.render(<Teruskan onGalat={teruskan}>{children}</Teruskan>);
  });

  return (
    <div ref={wadah} className="relative size-full overflow-hidden">
      <canvas ref={kanvas} className="block" />
    </div>
  );
}
