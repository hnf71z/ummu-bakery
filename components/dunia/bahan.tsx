import { createContext, use, useEffect, useMemo, type ReactNode } from "react";
import { MeshStandardMaterial } from "three";
import { bahanRoti, type Aset } from "./aset";
import { blirik, keramik, plester } from "./tekstur";

function buatBahan({ warna }: Aset) {
  const enamel = (dasar: string, bintik: string, benih: number, rapat: number) =>
    new MeshStandardMaterial({ map: blirik(dasar, bintik, benih, rapat), roughness: 0.27, metalness: 0 });
  return {
    hijau: enamel("#1a6a52", "#e4f1e4", 1, 1),
    merahMuda: enamel("#e58799", "#fff3ef", 2, 0.9),
    putih: enamel("#eef1e6", "#1f7a5f", 3, 0.6),
    logam: new MeshStandardMaterial({ color: "#d4d6cc", roughness: 0.24, metalness: 1 }),
    pipa: new MeshStandardMaterial({ color: "#a8aa9c", roughness: 0.42, metalness: 0.85 }),
    besi: new MeshStandardMaterial({ color: "#1c221f", roughness: 0.55, metalness: 0.55 }),
    kuningan: new MeshStandardMaterial({ color: "#d9a953", roughness: 0.3, metalness: 1 }),
    gelap: new MeshStandardMaterial({ color: "#0a1612", roughness: 0.12, metalness: 0 }),
    /** Cat kayu hijau untuk pintu dan jendela depan. */
    cat: new MeshStandardMaterial({ color: "#1d6a53", roughness: 0.5 }),
    bening: new MeshStandardMaterial({
      color: "#eafff4",
      roughness: 0.04,
      metalness: 0,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
    }),
    kayu: new MeshStandardMaterial({ color: "#8a5a34", roughness: 0.62 }),
    kayuTua: new MeshStandardMaterial({ color: "#4a3222", roughness: 0.8 }),
    kertas: new MeshStandardMaterial({ color: "#c49a68", roughness: 0.92 }),
    keramik: new MeshStandardMaterial({ map: keramik(), roughness: 0.22 }),
    plester: new MeshStandardMaterial({ map: plester("#eeb9ae"), roughness: 0.95 }),
    semen: new MeshStandardMaterial({ color: "#e6e2d2", roughness: 0.9 }),
    nota: new MeshStandardMaterial({ color: "#f8c6cf", roughness: 0.95 }),
    /**
     * Bahan roti dinamai seperti modelnya. Pasang hanya di InstancedMesh, juga kalau rotinya cuma satu. Mesh biasa
     * memerlukan shader lain, dan bahan yang bolak-balik berganti shader di tiap gambar itu lambat.
     */
    croissant: bahanRoti("croissant", warna.croissant),
    "brownies-bola": bahanRoti("brownies-bola", warna["brownies-bola"]),
    "brownies-panjang": bahanRoti("brownies-panjang", warna["brownies-panjang"]),
    /** Bola cokelat di atas brownies. */
    bola: bahanRoti("brownies-bola", warna["brownies-bola"], true),
  };
}

export type Bahan = ReturnType<typeof buatBahan>;

const Konteks = createContext<Bahan | null>(null);

export function PenyediaBahan({ aset, children }: { aset: Aset; children: ReactNode }) {
  const bahan = useMemo(() => buatBahan(aset), [aset]);
  useEffect(
    () => () => {
      for (const b of Object.values(bahan)) {
        b.map?.dispose();
        b.dispose();
      }
    },
    [bahan],
  );
  return <Konteks value={bahan}>{children}</Konteks>;
}

export function useBahan(): Bahan {
  const bahan = use(Konteks);
  if (!bahan) throw new Error("useBahan harus dipakai di dalam PenyediaBahan");
  return bahan;
}
