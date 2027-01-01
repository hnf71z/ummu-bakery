import "server-only";
import { z } from "zod";

const kunci = process.env.GROQ_API_KEY ?? "";
const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const BATAS_WAKTU = 20_000;

/** Kunci ini hanya dibaca di server. Jangan diberi awalan NEXT_PUBLIC_. */
export const adaKunciGroq = Boolean(kunci);

const skemaJawaban = z.object({
  choices: z.array(z.object({ finish_reason: z.string(), message: z.object({ content: z.string().nullable() }) })).min(1),
});

const skemaGalat = z.object({ error: z.object({ code: z.string().nullish() }) });

export class GalatGroq extends Error {
  /** `bisaDiulang` kalau permintaan yang sama masih mungkin berhasil saat itu juga. */
  constructor(
    pesan: string,
    readonly bisaDiulang = false,
  ) {
    super(pesan);
  }
}

const TIDAK_MENJAWAB = "Layanan AI tidak menjawab.";
const TIDAK_TERBACA = "Jawaban AI tidak terbaca.";
const pesanStatus: Record<number, string> = {
  401: "Kunci Groq ditolak. Periksa GROQ_API_KEY di server.",
  403: "Kunci Groq ditolak. Periksa GROQ_API_KEY di server.",
  404: "Model AI tidak ditemukan. Periksa GROQ_MODEL di server.",
  413: "Batas pemakaian Groq sedang penuh. Coba lagi beberapa menit lagi.",
  429: "Batas pemakaian Groq sedang penuh. Coba lagi beberapa menit lagi.",
};

/** Meminta jawaban JSON yang bentuknya dijamin mengikuti `bentuk`. Melempar GalatGroq dengan pesan untuk admin. */
export async function tanyaGroq(permintaan: {
  sistem: string;
  isi: string;
  nama: string;
  bentuk: Record<string, unknown>;
}): Promise<unknown> {
  let jawaban: Response;
  try {
    jawaban = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${kunci}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: permintaan.sistem },
          { role: "user", content: permintaan.isi },
        ],
        // Batas ini termasuk token yang dipakai model untuk berpikir.
        max_completion_tokens: 3000,
        reasoning_effort: "low",
        response_format: {
          type: "json_schema",
          json_schema: { name: permintaan.nama, strict: true, schema: permintaan.bentuk },
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(BATAS_WAKTU),
    });
  } catch (galat) {
    console.error("Groq tidak tersambung:", galat instanceof Error ? galat.name : "galat tidak dikenal");
    throw new GalatGroq(TIDAK_MENJAWAB);
  }
  if (!jawaban.ok) {
    const { error } = skemaGalat.safeParse(await jawaban.json().catch(() => null)).data ?? {};
    console.error("Groq menolak permintaan:", jawaban.status, error?.code ?? "");
    // Terjadi kalau jatah tokennya habis sebelum jawabannya selesai ditulis.
    if (error?.code === "json_validate_failed") throw new GalatGroq(TIDAK_TERBACA, true);
    throw new GalatGroq(pesanStatus[jawaban.status] ?? TIDAK_MENJAWAB);
  }
  try {
    const { finish_reason, message } = skemaJawaban.parse(await jawaban.json()).choices[0];
    if (finish_reason !== "stop") throw new Error(`berhenti karena ${finish_reason}`);
    return JSON.parse(message.content ?? "");
  } catch (galat) {
    console.error("Jawaban Groq tidak terbaca:", galat instanceof Error ? galat.message : "galat tidak dikenal");
    throw new GalatGroq(TIDAK_TERBACA, true);
  }
}
