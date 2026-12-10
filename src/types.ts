// Uygulamanın tüm veri tipleri. public/data/*.json dosyaları bu şekle uyar.
// Kaynak: ÖSYM DGS Kılavuzu (Tablo-1 / Tablo-2) ve "DGS Yerleştirme
// Sonuçlarına İlişkin Sayısal Bilgiler". Üretim: scripts/osym-parser.mjs.

export type PuanTuru = "SAY" | "SÖZ" | "EA" | "DİL";

export type OgretimTuru =
  | "Örgün"
  | "İkinci Öğretim"
  | "Açıköğretim"
  | "Uzaktan";

export type UniversiteTuru = "Devlet" | "Vakıf" | "KKTC" | "Yurt Dışı";

export interface Universite {
  id: string;
  ad: string;
  sehir: string;
  tur: UniversiteTuru;
}

/** ÖSYM DGS Kılavuzu koşul/açıklama kodları (Bk. N). */
export interface Kosul {
  kod: string;
  aciklama: string;
}

/** Ön lisans mezuniyet alanı (Tablo-2 satır başlıkları). */
export interface OnlisansAlan {
  id: string;
  ad: string;
}

/** Tablo-2'deki hedef lisans alanı (birden çok üniversitede olabilir). */
export interface LisansAlan {
  kod: string;
  ad: string;
  puanTuru: PuanTuru | null;
}

/** Bir yıla ait yerleştirme istatistiği. */
export interface YilIstatistik {
  yil: number;
  kontenjan: number;
  yerlesen: number | null;
  tabanPuan: number | null; // en küçük yerleşme puanı
  tavanPuan: number | null; // en büyük yerleşme puanı
  basariSirasi: number | null;
}

/** DGS ile merkezi yerleştirme yapılan bir lisans programı. */
export interface LisansProgram {
  kod: string; // ÖSYM program kodu
  universiteId: string;
  fakulte: string;
  ad: string;
  puanTuru: PuanTuru;
  ogretimTuru: OgretimTuru;
  /** Tablo-1'deki "Lisans Alan Kodu" — Tablo-2 ile eşleşmeyi sağlar. */
  lisansAlanKodu: string | null;
  guncel: YilIstatistik;
  gecmis: YilIstatistik[]; // en yeni yıl başta
  kosulKodlari: string[];
}

/** Ön lisans alan id -> geçiş yapılabilen lisans alan kodları. */
export type GecisHaritasi = Record<string, string[]>;

/** Puan hesaplama kalibrasyon katsayıları (yıllık güncellenir). */
export interface HesaplamaKatsayilari {
  yil: number;
  aciklama: string;
  kaynak?: string;
  soruSayisi: { sozel: number; sayisal: number };
  yanlisGoturur: number;
  standart: {
    sozel: { ortalamaNet: number; standartSapmaNet: number };
    sayisal: { ortalamaNet: number; standartSapmaNet: number };
  };
  agirliklar: Record<"SAY" | "SÖZ" | "EA", { sozel: number; sayisal: number }>;
  obp: {
    /** 100'lük not bu sayıyla çarpılarak ÖBP olur (0,8 → 40-80). */
    notCarpani: number;
    /** Bunun altındaki notlar bu değer sayılır. */
    enDusukNot: number;
    /** ÖBP'nin DGS puanına katsayısı. */
    katsayi: number;
    /** Geçen yıl DGS ile bir programa yerleşenler için katsayı. */
    oncekiYerlesenKatsayi: number;
  };
}

export interface VeriSeti {
  universiteler: Universite[];
  onlisansAlanlari: OnlisansAlan[];
  lisansAlanlari: LisansAlan[];
  gecisler: GecisHaritasi;
  kosullar: Kosul[];
  lisansProgramlari: LisansProgram[];
  hesaplama: HesaplamaKatsayilari;
  // türetilmiş: lisans alan kodu -> geçiş yapabilen ön lisans alan id'leri
  tersGecis: Record<string, string[]>;
}
