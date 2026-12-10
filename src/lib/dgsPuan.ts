import type { HesaplamaKatsayilari } from "@/types";

/** DGS puanı yalnızca bu üç türde hesaplanır (DİL programları için ayrı tür yok). */
export type HesapTuru = "SAY" | "SÖZ" | "EA";

export interface HesaplamaGirdisi {
  sozelDogru: number;
  sozelYanlis: number;
  sayisalDogru: number;
  sayisalYanlis: number;
  /** Ön lisans akademik not ortalaması (0-4 veya 0-100). Boş bırakılabilir. */
  agno?: number | null;
  agnoOlcek?: "dortluk" | "yuzluk";
  /** Geçen yıl DGS ile bir programa yerleştiyse ÖBP katsayısı düşer. */
  oncekiYilYerlesti?: boolean;
}

export interface HesaplamaSonucu {
  sozelNet: number;
  sayisalNet: number;
  sozelStandart: number;
  sayisalStandart: number;
  /** Sınav kısmı: standart puanlar × Tablo-A katsayıları (ÖBP hariç). */
  puanlar: Record<HesapTuru, number>;
  /** ÖBP dahil DGS puanı (yerleştirmede kullanılan, taban puanlarla kıyaslanabilir). Not girilmediyse null. */
  yerlestirmePuanlari: Record<HesapTuru, number> | null;
  /** ÖBP (40-80) ve puana katkısı (ÖBP × katsayı). */
  obp: number | null;
  obpKatkisi: number | null;
  /** Kılavuz 4.3: iki testten de en az 1 ham puan yoksa DGS puanı hesaplanmaz. */
  puanHesaplanmaz: boolean;
}

const PUAN_TURLERI: HesapTuru[] = ["SAY", "SÖZ", "EA"];

/** Kılavuz 4.1: doğru sayısından yanlış sayısının dörtte biri çıkarılır. */
function net(dogru: number, yanlis: number, goturur: number): number {
  return goturur > 0 ? dogru - yanlis / goturur : dogru;
}

/** Kılavuz 4.1: ortalaması 50, standart sapması 10 olan standart puan. */
function standartPuan(ham: number, ortalama: number, standartSapma: number): number {
  if (standartSapma <= 0) return 50;
  return 50 + (10 * (ham - ortalama)) / standartSapma;
}

function yuzlukNot(g: HesaplamaGirdisi): number | null {
  if (g.agno == null || Number.isNaN(g.agno)) return null;
  // Kılavuz 4.2: "Bütün not sistemleri doğru orantı kurularak, 100'lü not
  // sistemine dönüştürülecektir."
  const n = g.agnoOlcek === "yuzluk" ? g.agno : (g.agno / 4) * 100;
  return clamp(n, 0, 100);
}

function clamp(x: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, x));
}

function round2(x: number): number {
  return Math.round(x * 100) / 100;
}

/**
 * DGS puanını ÖSYM kılavuzundaki formülle hesaplar:
 *   DGS-SAY = 3 × Sayısal SP + 0,6 × Sözel SP + 0,6 × ÖBP  (Tablo-A)
 * Formül kesindir; ancak standart puan için gereken o yılki ham puan
 * ortalaması ve standart sapması sınavdan sonra belli olur, burada geçmiş
 * resmî değerler kullanıldığı için sonuç TAHMİNİDİR.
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

  // Kılavuz 4.2: not (50'nin altı 50 sayılır) × 0,8 → ÖBP (40-80).
  const not = yuzlukNot(g);
  const obp = not == null ? null : Math.max(not, k.obp.enDusukNot) * k.obp.notCarpani;
  const obpKatsayi = g.oncekiYilYerlesti ? k.obp.oncekiYerlesenKatsayi : k.obp.katsayi;
  const obpKatkisi = obp == null ? null : obp * obpKatsayi;

  const puanlar = {} as Record<HesapTuru, number>;
  const yerlestirme = {} as Record<HesapTuru, number>;
  for (const pt of PUAN_TURLERI) {
    const a = k.agirliklar[pt];
    const sinav = a.sayisal * sayisalStandart + a.sozel * sozelStandart;
    puanlar[pt] = round2(Math.max(0, sinav));
    if (obpKatkisi != null) yerlestirme[pt] = round2(Math.max(0, sinav + obpKatkisi));
  }

  return {
    sozelNet: round2(sozelNet),
    sayisalNet: round2(sayisalNet),
    sozelStandart: round2(sozelStandart),
    sayisalStandart: round2(sayisalStandart),
    puanlar,
    yerlestirmePuanlari: obpKatkisi == null ? null : yerlestirme,
    obp: obp == null ? null : round2(obp),
    obpKatkisi: obpKatkisi == null ? null : round2(obpKatkisi),
    puanHesaplanmaz: sozelNet < 1 || sayisalNet < 1,
  };
}
