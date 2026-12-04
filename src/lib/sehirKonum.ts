import type { Universite } from "@/types";

/** İl merkezlerinin yaklaşık koordinatları (enlem, boylam). */
const IL: Record<string, [number, number]> = {
  ADANA: [37.0, 35.32], ADIYAMAN: [37.76, 38.28], AFYONKARAHİSAR: [38.76, 30.54],
  AĞRI: [39.72, 43.05], AKSARAY: [38.37, 34.03], AMASYA: [40.65, 35.83],
  ANKARA: [39.93, 32.86], ANTALYA: [36.89, 30.71], ARDAHAN: [41.11, 42.7],
  ARTVİN: [41.18, 41.82], AYDIN: [37.85, 27.84], BALIKESİR: [39.65, 27.88],
  BARTIN: [41.64, 32.34], BATMAN: [37.88, 41.13], BAYBURT: [40.26, 40.23],
  BİLECİK: [40.14, 29.98], BİNGÖL: [38.88, 40.5], BİTLİS: [38.4, 42.11],
  BOLU: [40.74, 31.61], BURDUR: [37.72, 30.29], BURSA: [40.19, 29.06],
  ÇANAKKALE: [40.15, 26.41], ÇANKIRI: [40.6, 33.61], ÇORUM: [40.55, 34.95],
  DENİZLİ: [37.78, 29.09], DİYARBAKIR: [37.91, 40.24], DÜZCE: [40.84, 31.16],
  EDİRNE: [41.68, 26.56], ELAZIĞ: [38.67, 39.22], ERZİNCAN: [39.75, 39.49],
  ERZURUM: [39.9, 41.27], ESKİŞEHİR: [39.78, 30.52], GAZİANTEP: [37.07, 37.38],
  GİRESUN: [40.91, 38.39], GÜMÜŞHANE: [40.46, 39.48], HAKKARİ: [37.57, 43.74],
  HATAY: [36.2, 36.16], IĞDIR: [39.92, 44.04], ISPARTA: [37.76, 30.55],
  İSTANBUL: [41.01, 28.98], İZMİR: [38.42, 27.14], KAHRAMANMARAŞ: [37.58, 36.94],
  KARABÜK: [41.2, 32.62], KARAMAN: [37.18, 33.22], KARS: [40.6, 43.1],
  KASTAMONU: [41.38, 33.78], KAYSERİ: [38.73, 35.48], KIRIKKALE: [39.85, 33.51],
  KIRKLARELİ: [41.73, 27.22], KIRŞEHİR: [39.15, 34.17], KİLİS: [36.72, 37.12],
  KOCAELİ: [40.77, 29.92], KONYA: [37.87, 32.48], KÜTAHYA: [39.42, 29.98],
  MALATYA: [38.35, 38.31], MANİSA: [38.61, 27.43], MARDİN: [37.31, 40.74],
  MERSİN: [36.81, 34.64], MUĞLA: [37.22, 28.36], MUŞ: [38.75, 41.49],
  NEVŞEHİR: [38.62, 34.71], NİĞDE: [37.97, 34.68], ORDU: [40.98, 37.88],
  OSMANİYE: [37.07, 36.25], RİZE: [41.02, 40.52], SAKARYA: [40.69, 30.44],
  SAMSUN: [41.29, 36.33], SİİRT: [37.93, 41.94], SİNOP: [42.03, 35.15],
  SİVAS: [39.75, 37.02], ŞANLIURFA: [37.17, 38.79], ŞIRNAK: [37.52, 42.46],
  TEKİRDAĞ: [40.98, 27.51], TOKAT: [40.31, 36.55], TRABZON: [41.0, 39.72],
  TUNCELİ: [39.11, 39.55], UŞAK: [38.68, 29.41], VAN: [38.49, 43.38],
  YALOVA: [40.65, 29.27], YOZGAT: [39.82, 34.81], ZONGULDAK: [41.45, 31.79],
  // KKTC
  GAZİMAĞUSA: [35.12, 33.94], GİRNE: [35.34, 33.32], LEFKOŞA: [35.19, 33.36],
  GÜZELYURT: [35.2, 32.99], LEFKE: [35.11, 32.85],
};

const ILLER = Object.keys(IL).sort((a, b) => b.length - a.length);

/** Üniversitenin şehrini bulur: önce `sehir` alanı, yoksa adının başı. */
export function universiteSehri(u: Universite): string | null {
  const s = u.sehir.replace(/^KKTC\s*\/\s*/, "").trim();
  if (s && IL[s]) return s;
  if (u.ad.startsWith("GEBZE ")) return "KOCAELİ";
  return ILLER.find((il) => u.ad.startsWith(il + " ") || u.ad.startsWith(il + "-")) ?? null;
}

export interface SehirNoktasi {
  sehir: string;
  enlem: number;
  boylam: number;
  sayi: number;
}

/** Şehir başına üniversite sayısı + koordinat. */
export function sehirNoktalari(universiteler: Universite[]): SehirNoktasi[] {
  const sayac = new Map<string, number>();
  for (const u of universiteler) {
    const s = universiteSehri(u);
    if (s) sayac.set(s, (sayac.get(s) ?? 0) + 1);
  }
  return [...sayac].map(([sehir, sayi]) => ({
    sehir,
    enlem: IL[sehir][0],
    boylam: IL[sehir][1],
    sayi,
  }));
}
