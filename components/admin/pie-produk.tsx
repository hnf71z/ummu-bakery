"use client";

import { Pie, PieChart, type PieLabelRenderProps } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipBox } from "@/components/ui/chart";
import { rupiah } from "@/lib/format";
import { persen, warnaProduk, type Terjual } from "@/lib/pendapatan";

const UKURAN = 184;
/** Juring yang lebih kecil dari ini tidak muat memuat tulisan. Angkanya tetap ada di keterangan saat ditunjuk. */
const PERSEN_MIN = 7;

/** Di dalam juring hanya ada persen, dan di bawahnya hanya nama rotinya. */
export function PieProduk({ isi, urutan }: { isi: Terjual[]; urutan: string[] }) {
  const terjual = isi.filter((i) => i.qty > 0).sort((a, b) => b.qty - a.qty);
  const bagian = persen(terjual.map((i) => i.qty));
  const warna = (slug: string) => warnaProduk(slug, urutan);

  const label = ({ cx, cy, midAngle = 0, outerRadius, index = 0 }: PieLabelRenderProps) => {
    if (bagian[index] < PERSEN_MIN) return null;
    const jarak = terjual.length === 1 ? 0 : Number(outerRadius) * 0.58;
    const sudut = (-midAngle * Math.PI) / 180;
    return (
      <text
        x={Number(cx) + jarak * Math.cos(sudut)}
        y={Number(cy) + jarak * Math.sin(sudut)}
        textAnchor="middle"
        dominantBaseline="central"
        className="pointer-events-none text-xl font-bold"
        style={{ fill: warna(terjual[index].slug).replace(")", "-foreground)") }}
      >
        {bagian[index]}%
      </text>
    );
  };

  return (
    <>
      <ChartContainer lebarAwal={UKURAN} tinggiAwal={UKURAN} className="mx-auto size-46" aria-hidden>
        <PieChart accessibilityLayer={false} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
          <ChartTooltip
            isAnimationActive={false}
            wrapperStyle={{ zIndex: 1 }}
            allowEscapeViewBox={{ x: true, y: true }}
            content={({ active, payload }) => {
              const i = payload?.[0]?.payload as Terjual | undefined;
              if (!active || !i) return null;
              return (
                <ChartTooltipBox className="w-36">
                  <p className="text-[0.9375rem] font-bold">{i.nama}</p>
                  <p>
                    {i.qty.toLocaleString("id-ID")} terjual, {bagian[terjual.findIndex((t) => t.slug === i.slug)]}%
                  </p>
                  <p>{rupiah(i.uang)}</p>
                </ChartTooltipBox>
              );
            }}
          />
          <Pie
            data={terjual.map((i) => ({ ...i, fill: warna(i.slug) }))}
            dataKey="qty"
            nameKey="nama"
            startAngle={90}
            endAngle={-270}
            outerRadius="100%"
            stroke="var(--card)"
            strokeWidth={terjual.length > 1 ? 2 : 0}
            label={label}
            labelLine={false}
            isAnimationActive={false}
          />
        </PieChart>
      </ChartContainer>
      <ul className="mt-4.5 flex flex-wrap justify-center gap-x-6 gap-y-2">
        {terjual.map((i, n) => (
          <li key={i.slug} className="flex items-center gap-2 text-[0.9375rem] font-semibold">
            <span aria-hidden className="size-3 rounded-[3px]" style={{ background: warna(i.slug) }} />
            {i.nama}
            <span className="sr-only">
              : {i.qty.toLocaleString("id-ID")} terjual, {bagian[n]} persen
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
