import { ANGKA_KERANJANG } from "@/components/dunia/perjalanan";

/** Lama terbang dalam milidetik. */
export const LAMA_FOTO = 780;

/** Salinan foto produk melambung ke tautan Keranjang. Dipakai kalau roti 3D-nya tidak ada. */
export function terbangkanFoto() {
  const foto = document.querySelector<HTMLImageElement>("[data-foto-produk]");
  const tujuan = document.querySelector(ANGKA_KERANJANG)?.getBoundingClientRect();
  if (!foto || !tujuan) return;
  const asal = foto.getBoundingClientRect();
  const salinan = document.createElement("img");
  salinan.src = foto.currentSrc || foto.src;
  salinan.alt = "";
  salinan.setAttribute("aria-hidden", "true");
  Object.assign(salinan.style, {
    position: "fixed",
    left: `${asal.left}px`,
    top: `${asal.top}px`,
    width: `${asal.width}px`,
    height: `${asal.height}px`,
    objectFit: "contain",
    pointerEvents: "none",
    zIndex: "40",
  });
  document.body.append(salinan);

  const [x, y] = [
    tujuan.left + tujuan.width / 2 - (asal.left + asal.width / 2),
    tujuan.top + tujuan.height / 2 - (asal.top + asal.height / 2),
  ];
  const skala = 26 / Math.min(asal.width, asal.height);
  const lepas = () => salinan.remove();
  salinan
    .animate(
      [
        { transform: "none", easing: "cubic-bezier(0.3, 0, 0.6, 1)" },
        { transform: "translate(0, 6%) scale(0.72, 0.66)", offset: 0.22, easing: "cubic-bezier(0.5, 0, 0.75, 0.6)" },
        { transform: `translate(${x * 0.55}px, ${y * 0.85}px) scale(0.36) rotate(-10deg)`, offset: 0.68 },
        { transform: `translate(${x}px, ${y}px) scale(${skala}) rotate(-18deg)` },
      ],
      { duration: LAMA_FOTO, fill: "forwards" },
    )
    .finished.then(lepas, lepas);
}
