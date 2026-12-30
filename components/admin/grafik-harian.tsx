"use client";

import { cn } from "cn";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipBox } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { rupiah } from "@/lib/format";
import { isiTeks } from "@/lib/isi-nota";
import { jumlahKolom, type Ringkas } from "@/lib/pendapatan";
import { angkaTanggal, namaHari, tanggalBulan } from "@/lib/tanggal";

type Hari = Ringkas & { tanggal: string };

/** 200000 menjadi "200 rb", 1500000 menjadi "1,5 jt". */
function ringkas(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })}\u00a0jt`;
  return n === 0 ? "0" : `${(n / 1000).toLocaleString("id-ID")}\u00a0rb`;
}

/** Garis bantu di angka bulat, tiga sampai lima garis di atas nol. */
function skala(puncak: number): number[] {
  const kasar = Math.max(puncak, 1000) / 3;
  const pangkat = 10 ** Math.floor(Math.log10(kasar));
  const langkah = [1, 2, 2.5, 5, 10].map((k) => k * pangkat).filter((l) => l <= kasar).at(-1)!;
  return Array.from({ length: Math.ceil(puncak / langkah) + 1 }, (_, i) => i * langkah);
}

type Props = {
  namaBulan: string;
  hari: Hari[];
  /** Tanggal terakhir yang sudah terjadi. Sesudahnya tidak masuk tabel. */
  sampai: string;
  kolom: { slug: string; nama: string }[];
};

export function GrafikHarian({ namaBulan, hari, sampai, kolom }: Props) {
  const [tampilan, setTampilan] = useState("grafik");
  const puncak = hari.reduce((a, b) => (b.uang > a.uang ? b : a));
  const garis = skala(puncak.uang);
  // Di dekat tepi, angka di atas batang tertinggi digeser supaya tidak keluar dari grafik.
  const letak = hari.indexOf(puncak);
  const jangkar = letak < 3 ? "start" : letak > hari.length - 4 ? "end" : "middle";
  return (
    <Tabs value={tampilan} onValueChange={setTampilan} className="order-2 min-w-0">
      <Card className={cn("gap-4.5 lg:gap-4.5", tampilan === "tabel" && "pb-0 lg:pb-0")}>
        <CardHeader className="max-sm:grid-cols-1!">
          <CardTitle>Pendapatan per hari</CardTitle>
          <CardDescription>
            {namaBulan}, menurut tanggal bayar
            {tampilan === "grafik" && <span className="sm:hidden">. Tekan batang untuk melihat rinciannya.</span>}
          </CardDescription>
          <CardAction className="max-sm:col-start-1 max-sm:row-start-3 max-sm:mt-3 max-sm:w-full">
            <TabsList className="max-sm:flex max-sm:w-full lg:h-10">
              <TabsTrigger value="grafik" className="max-sm:flex-1">
                Grafik
              </TabsTrigger>
              <TabsTrigger value="tabel" className="max-sm:flex-1">
                Tabel
              </TabsTrigger>
            </TabsList>
          </CardAction>
        </CardHeader>

        <TabsContent value="grafik">
          <CardContent>
            <ChartContainer lebarAwal={690} tinggiAwal={312} className="h-62.5 lg:h-78">
              <BarChart
                data={hari}
                margin={{ top: 26, right: 0, bottom: 0, left: 0 }}
                barCategoryGap="16%"
                aria-label={`Grafik batang pendapatan per hari, ${namaBulan}. Tertinggi ${tanggalBulan(puncak.tanggal)}, ${rupiah(puncak.uang)}.`}
              >
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="tanggal"
                  tickFormatter={(t: string) => String(angkaTanggal(t))}
                  ticks={hari.map((h) => h.tanggal).filter((t) => angkaTanggal(t) === 1 || angkaTanggal(t) % 5 === 0)}
                  interval={0}
                  tickLine={false}
                  tickMargin={8}
                  tick={{ fill: "var(--muted-foreground)" }}
                  axisLine={{ stroke: "var(--input)" }}
                />
                <YAxis
                  width={48}
                  domain={[0, garis.at(-1)!]}
                  ticks={garis}
                  interval={0}
                  tickFormatter={ringkas}
                  tick={{ fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <ChartTooltip
                  isAnimationActive={false}
                  offset={12}
                  content={({ active, payload }) => {
                    const h = payload?.[0]?.payload as Hari | undefined;
                    if (!active || !h) return null;
                    return (
                      <ChartTooltipBox>
                        <p>
                          {namaHari(h.tanggal)}, {tanggalBulan(h.tanggal)}
                        </p>
                        <p className="text-[1.0625rem] leading-snug font-bold tabular-nums">{rupiah(h.uang)}</p>
                        <p>{h.isi.length ? isiTeks(h.isi) : "Tidak ada yang dibayar"}</p>
                        {h.nota > 0 && <p>{h.nota} nota</p>}
                      </ChartTooltipBox>
                    );
                  }}
                />
                <Bar
                  dataKey="uang"
                  fill="var(--chart-bar)"
                  activeBar={{ fill: "var(--chart-bar-active)" }}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={14}
                  isAnimationActive={false}
                >
                  <LabelList
                    dataKey={(h: Hari) => (h.tanggal === puncak.tanggal ? h.uang : undefined)}
                    content={({ x, y, width, value }) => {
                      if (value === undefined) return null;
                      const geser = jangkar === "start" ? 0 : jangkar === "end" ? Number(width) : Number(width) / 2;
                      return (
                        <text
                          x={Number(x) + geser}
                          y={Number(y) - 8}
                          textAnchor={jangkar}
                          className="fill-foreground text-[0.8125rem] font-bold"
                        >
                          {rupiah(puncak.uang)}
                        </text>
                      );
                    }}
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </TabsContent>

        <TabsContent
          value="tabel"
          tabIndex={0}
          className="max-h-112 overflow-y-auto border-t border-border -outline-offset-2! [&_[data-slot=table-container]]:overflow-visible"
        >
          <Table>
            <TableHeader className="sticky top-0 z-10">
              <TableRow>
                <TableHead className="max-lg:pl-5">Tanggal</TableHead>
                <TableHead className="text-right">Nota</TableHead>
                {kolom.map((k) => (
                  <TableHead key={k.slug} className="text-right max-sm:hidden">
                    {k.nama}
                  </TableHead>
                ))}
                <TableHead className="text-right max-lg:pr-5">Pendapatan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hari
                .filter((h) => h.tanggal <= sampai)
                .reverse()
                .map((h) => (
                  <TableRow key={h.tanggal}>
                    <TableCell className="py-2 max-lg:pl-5">
                      <span className="block leading-snug font-semibold">{tanggalBulan(h.tanggal)}</span>
                      <span className="block text-[0.8125rem] text-muted-foreground">
                        {namaHari(h.tanggal)}
                        <span className="sm:hidden">{h.isi.length > 0 && `, ${isiTeks(h.isi)}`}</span>
                      </span>
                    </TableCell>
                    <TableCell className="py-2 text-right tabular-nums">{h.nota}</TableCell>
                    {kolom.map((k) => (
                      <TableCell key={k.slug} className="py-2 text-right tabular-nums max-sm:hidden">
                        {jumlahKolom(k.slug, kolom, h.isi).toLocaleString("id-ID")}
                      </TableCell>
                    ))}
                    <TableCell className="py-2 text-right font-semibold tabular-nums max-lg:pr-5">{rupiah(h.uang)}</TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Card>
    </Tabs>
  );
}
