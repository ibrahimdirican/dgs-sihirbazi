import type { PuanTuru } from "@/types";

export type HesapPuanlari = Record<"SAY" | "SÖZ" | "EA", number>;

const ANAHTAR = "dgs-sihirbazi:son-puan";

/** Puan Hesaplama'da en son hesaplanan puanlar (tarayıcıda saklanır). */
export function sonPuanOku(): HesapPuanlari | null {
  try {
    const ham = localStorage.getItem(ANAHTAR);
    if (!ham) return null;
    const p = JSON.parse(ham);
    if (typeof p?.SAY === "number" && typeof p?.["SÖZ"] === "number" && typeof p?.EA === "number") {
      return p;
    }
  } catch {
    /* gizli sekme / bozuk kayıt */
  }
  return null;
}

export function sonPuanYaz(p: HesapPuanlari) {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(p));
  } catch {
    /* kota dolu / gizli sekme */
  }
}

/** Programın puan türüne denk gelen kayıtlı puan (DİL için yok). */
export function turunPuani(p: HesapPuanlari | null, tur: PuanTuru): number | null {
  if (!p || tur === "DİL") return null;
  return p[tur];
}

export type PuanDurumu = "rahat" | "sinirda" | "yetmiyor";

/** Sınırda payı: taban puanın en fazla bu kadar üstündeysen "sınırda". */
export const SINIR_PAYI = 10;

export function puanDurumu(puan: number | null, taban: number | null): PuanDurumu | null {
  if (puan == null || taban == null) return null;
  const fark = puan - taban;
  if (fark < 0) return "yetmiyor";
  return fark < SINIR_PAYI ? "sinirda" : "rahat";
}

export const durumEtiket: Record<PuanDurumu, string> = {
  rahat: "Rahat",
  sinirda: "Sınırda",
  yetmiyor: "Yetmiyor",
};
