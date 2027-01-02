"use client";

import { useRouter } from "next/navigation";
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type PointerEvent,
  type ReactNode,
} from "react";
import { punyaModel, slugModel } from "@/lib/model";
import { pesanAwal } from "./berkas";
import type { PropsDunia } from "./dunia";
import { laju, useAdegan, type SlugModel } from "./keadaan";
import { pasangSuara } from "./lagu";
import type { Stasiun } from "./tata";

let dukungan: boolean | null = null;

function bisaWebgl(): boolean {
  if (dukungan === null) {
    const gl = document.createElement("canvas").getContext("webgl2");
    dukungan = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return dukungan;
}

const gagal = () => useAdegan.setState({ status: "gagal", bicara: false });
const lapor = (e: unknown) => {
  console.error("Adegan 3D gagal dimuat:", e);
  gagal();
};

/** Kalau adegan 3D rusak di tengah jalan, halaman kembali memakai foto dan tetap bisa dipakai belanja. */
class JagaGalat extends Component<{ children: ReactNode }, { rusak: boolean }> {
  state = { rusak: false };
  static getDerivedStateFromError() {
    return { rusak: true };
  }
  componentDidCatch(e: Error) {
    lapor(e);
  }
  render() {
    return this.state.rusak ? null : this.props.children;
  }
}

/** Menyalin status adegan ke <html>, supaya CSS tahu kapan memakai tata letak 3D. */
function useCerminStatus() {
  useEffect(() => {
    const terapkan = () => {
      const { status } = useAdegan.getState();
      const { dataset } = document.documentElement;
      if (dataset.adegan !== status) dataset.adegan = status;
    };
    terapkan();
    return useAdegan.subscribe(terapkan);
  }, []);
}

function usePointer() {
  useEffect(() => {
    const pindah = (e: globalThis.PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      laju.pointer.x = (e.clientX / innerWidth) * 2 - 1;
      laju.pointer.y = 1 - (e.clientY / innerHeight) * 2;
      laju.pointer.aktif = true;
    };
    const lepas = () => {
      laju.pointer.aktif = false;
    };
    window.addEventListener("pointermove", pindah, { passive: true });
    document.documentElement.addEventListener("pointerleave", lepas);
    return () => {
      window.removeEventListener("pointermove", pindah);
      document.documentElement.removeEventListener("pointerleave", lepas);
    };
  }, []);
}

/** Di layar tegak, panel yang digulir ke atas bisa menutup seluruh adegan. Saat itu kanvas berhenti menggambar. */
const ikutiGulir = (ubah: () => void) => {
  window.addEventListener("scroll", ubah, { passive: true });
  window.addEventListener("resize", ubah);
  return () => {
    window.removeEventListener("scroll", ubah);
    window.removeEventListener("resize", ubah);
  };
};
const tertutup = () => innerWidth < innerHeight * 0.95 && scrollY > innerHeight * 0.9;

type Props = { harga: Record<string, number> };

/**
 * Toko 3D di belakang semua halaman. Dipasang di layout, jadi tetap menyala saat berpindah halaman:
 * tiap halaman cukup menyebutkan stasiunnya lewat DiStasiun.
 */
export function Panggung({ harga }: Props) {
  const router = useRouter();
  const dukung = useSyncExternalStore(() => () => {}, bisaWebgl, () => null);
  const [Dunia, setDunia] = useState<ComponentType<PropsDunia> | null>(null);
  const sembunyi = useSyncExternalStore(ikutiGulir, tertutup, () => false);
  const geser = useRef<{ x: number; slug: SlugModel } | null>(null);
  /** Kanvas ke berapa. Naik setiap kali kanvas lama dicabut kartu grafis, -1 berarti menyerah. */
  const [kanvas, setKanvas] = useState(0);
  const hilangTerakhir = useRef(-Infinity);

  useCerminStatus();
  usePointer();
  useEffect(pasangSuara, []);
  useEffect(() => {
    if (dukung === false) gagal();
    if (!dukung) return;
    // DiStasiun di halamannya baru berjalan setelah ini, jadi stasiunnya dibaca dari Latar yang dikirim server.
    const latar = document.querySelector<HTMLElement>("[data-stasiun]");
    pesanAwal((latar?.dataset.stasiun as Stasiun | undefined) ?? "pintu");
    // Bukan next/dynamic atau Suspense, karena React menahan isi Suspense yang baru siap sampai 300 milidetik.
    import("./dunia").then((modul) => setDunia(() => modul.default), lapor);
  }, [dukung]);

  /** `harga` hanya memuat produk yang aktif, jadi roti yang sedang tidak dijual tidak bisa ditekan. */
  const pilihan = useMemo(() => {
    const buka = (slug: SlugModel) => () => {
      useAdegan.setState({ stasiun: slug, sorot: null });
      router.push(`/produk/${slug}`);
    };
    return Object.fromEntries(slugModel.filter((slug) => slug in harga).map((slug) => [slug, buka(slug)]));
  }, [harga, router]);
  /** Mengunduh berkas dihitung separuh jalan. Separuh sisanya diisi Efek saat menyiapkan bahan di kartu grafis. */
  const maju = useCallback((bagian: number) => useAdegan.setState({ kemajuan: bagian / 2 }), []);
  const hilang = useCallback(() => {
    const kini = performance.now();
    const beruntun = kini - hilangTerakhir.current < 30_000;
    hilangTerakhir.current = kini;
    if (beruntun) gagal();
    setKanvas((n) => (beruntun ? -1 : n + 1));
  }, []);

  const mulaiGeser = (e: PointerEvent) => {
    const { stasiun } = useAdegan.getState();
    if (punyaModel(stasiun)) geser.current = { x: e.clientX, slug: stasiun };
  };
  const lanjutGeser = (e: PointerEvent) => {
    const g = geser.current;
    if (!g) return;
    laju.putar[g.slug] += (e.clientX - g.x) * 0.011;
    g.x = e.clientX;
  };
  const akhiriGeser = () => {
    geser.current = null;
  };

  return (
    <div
      aria-hidden
      className="fixed inset-x-0 top-0 h-lvh touch-pan-y overflow-hidden bg-pandan-900 select-none"
      onPointerDown={mulaiGeser}
      onPointerMove={lanjutGeser}
      onPointerUp={akhiriGeser}
      onPointerLeave={akhiriGeser}
      onPointerCancel={akhiriGeser}
    >
      {Dunia && kanvas >= 0 && (
        <JagaGalat>
          <Dunia key={kanvas} terlihat={!sembunyi} harga={harga} pilihan={pilihan} onMuat={maju} onHilang={hilang} />
        </JagaGalat>
      )}
    </div>
  );
}
