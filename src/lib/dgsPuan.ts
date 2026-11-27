import type { HesaplamaKatsayilari } from "@/types";

/** DGS puanı yalnızca bu üç türde hesaplanır (DİL programları için ayrı tür yok). */
export type HesapTuru = "SAY" | "SÖZ" | "EA";

export interface HesaplamaGirdisi {
  sozelDogru: number;
  sozelYanlis: number;
  sayisalDogru: number;
  sayisalYanlis: number;
  /** Ön lisans AGNO (0-4 veya 0-100). Boş bırakılabilir. */
  agno?: number | null;
  agnoOlcek?: "dortluk" | "yuzluk";
}

export interface HesaplamaSonucu {
  sozelNet: number;
  sayisalNet: number;
  sozelStandart: number;
  sayisalStandart: number;
  puanlar: Record<HesapTuru, number>;
  /** ÖBP dahil edildiyse yerleştirme puanları, aksi halde puanlar ile aynı. */
  yerlestirmePuanlari: Record<HesapTuru, number>;
  obp: number | null;
}

const PUAN_TURLERI: HesapTuru[] = ["SAY", "SÖZ", "EA"];

function net(dogru: number, yanlis: number, goturur: number): number {
  const n = goturur > 0 ? dogru - yanlis / goturur : dogru;
  return Math.max(0, n);
}

/** z-skoru ~ (net - ortalama) / standart sapma, sonra 50 ort. 10 s.s. ölçeğe. */
function standartPuan(
  netDeger: number,
  ortalamaNet: number,
  standartSapmaNet: number
): number {
  if (standartSapmaNet <= 0) return 50;
  const z = (netDeger - ortalamaNet) / standartSapmaNet;
  return 50 + 10 * z;
}

function agnoToYuzluk(g: HesaplamaGirdisi): number | null {
  if (g.agno == null || Number.isNaN(g.agno)) return null;
  if (g.agnoOlcek === "yuzluk") return clamp(g.agno, 0, 100);
  // 4'lük -> 100'lük yaklaşık dönüşüm (YÖK'ün resmi tablosu değil, doğrusal yaklaşım)
  return clamp((g.agno / 4) * 100, 0, 100);
}

function clamp(x: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, x));
}

function round2(x: number): number {
  return Math.round(x * 100) / 100;
}

/**
 * TAHMİNİ DGS puanı hesaplar. Gerçek ÖSYM puanı, o yıl sınava giren tüm
 * adayların standart puanlarına dayanır; bu fonksiyon geçmiş yıl
 * dağılımından kalibre edilmiş katsayılarla yaklaşık bir değer üretir.
 */
export function dgsPuanHesapla(
  g: HesaplamaGirdisi,
  k: HesaplamaKatsayilari
): HesaplamaSonucu {
  const sozelNet = net(g.sozelDogru, g.sozelYanlis, k.yanlisGoturur);
  const sayisalNet = net(g.sayisalDogru, g.sayisalYanlis, k.yanlisGoturur);

  const sozelStandart = standartPuan(
    sozelNet,
    k.standart.sozel.ortalamaNet,
    k.standart.sozel.standartSapmaNet
  );
  const sayisalStandart = standartPuan(
    sayisalNet,
    k.standart.sayisal.ortalamaNet,
    k.standart.sayisal.standartSapmaNet
  );

  const yuzlukAgno = agnoToYuzluk(g);
  const obp =
    yuzlukAgno == null ? null : yuzlukAgno * (k.obp.agnoCarpani / 100) * 5;

  const puanlar = {} as Record<HesapTuru, number>;
  const yerlestirmePuanlari = {} as Record<HesapTuru, number>;

  for (const pt of PUAN_TURLERI) {
    const a = k.agirliklar[pt];
    const agirlikli = a.sozel * sozelStandart + a.sayisal * sayisalStandart;
    const dgs = k.olcek.taban + k.olcek.carpan * (agirlikli - 50);
    puanlar[pt] = round2(clamp(dgs, 0, 500));

    const yp =
      obp == null || k.obp.yerlestirmeAgirligi === 0
        ? puanlar[pt]
        : puanlar[pt] + obp * k.obp.yerlestirmeAgirligi;
    yerlestirmePuanlari[pt] = round2(clamp(yp, 0, 500));
  }

  return {
    sozelNet: round2(sozelNet),
    sayisalNet: round2(sayisalNet),
    sozelStandart: round2(sozelStandart),
    sayisalStandart: round2(sayisalStandart),
    puanlar,
    yerlestirmePuanlari,
    obp: obp == null ? null : round2(obp),
  };
}
