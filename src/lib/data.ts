import type {
  GecisHaritasi,
  HesaplamaKatsayilari,
  Kosul,
  LisansAlan,
  LisansProgram,
  OnlisansAlan,
  Universite,
  VeriSeti,
} from "@/types";

const BASE = import.meta.env.BASE_URL;

type Okuyucu = (dosya: string) => Promise<unknown>;

let oku: Okuyucu = async (dosya) => {
  const res = await fetch(`${BASE}data/${dosya}`);
  if (!res.ok) throw new Error(`${dosya} yüklenemedi (HTTP ${res.status})`);
  return res.json();
};

/** Derlemede sayfa üretilirken dosyalar ağdan değil diskten okunur. */
export function okuyucuAyarla(yeni: Okuyucu) {
  oku = yeni;
}

/** İndirilmiş dosyalar: ilk çizimde beklemeden kullanılır. */
const hazirDosya = new Map<string, unknown>();

const dosyaCache = new Map<string, Promise<unknown>>();

/** Her dosya bir kez indirilir; sonraki istekler aynı sözü paylaşır. */
function getJson<T>(dosya: string): Promise<T> {
  let p = dosyaCache.get(dosya);
  if (!p) {
    p = oku(dosya).then((veri) => {
      hazirDosya.set(dosya, veri);
      return veri;
    });
    // Hata olursa bir sonraki denemede yeniden indirilsin.
    p.catch(() => dosyaCache.delete(dosya));
    dosyaCache.set(dosya, p);
  }
  return p as Promise<T>;
}

/** Sadece üniversite listesi (~24 KB): ana sayfadaki harita için yeter. */
export function universitelerYukle(): Promise<Universite[]> {
  return getJson<Universite[]>("universiteler.json");
}

/** Sadece puan katsayıları (<1 KB): puan hesaplama formu için yeter. */
export function hesaplamaYukle(): Promise<HesaplamaKatsayilari> {
  return getJson<HesaplamaKatsayilari>("hesaplama.json");
}

export function hazirUniversiteler(): Universite[] | null {
  return (hazirDosya.get("universiteler.json") as Universite[] | undefined) ?? null;
}

export function hazirHesaplama(): HesaplamaKatsayilari | null {
  return (hazirDosya.get("hesaplama.json") as HesaplamaKatsayilari | undefined) ?? null;
}

let cache: Promise<VeriSeti> | null = null;
let hazir: VeriSeti | null = null;

export function hazirVeri(): VeriSeti | null {
  return hazir;
}

export function veriYukle(): Promise<VeriSeti> {
  if (!cache) {
    cache = Promise.all([
      universitelerYukle(),
      getJson<OnlisansAlan[]>("onlisans-alanlari.json"),
      getJson<LisansAlan[]>("lisans-alanlari.json"),
      getJson<GecisHaritasi>("gecisler.json"),
      getJson<Kosul[]>("kosullar.json"),
      getJson<LisansProgram[]>("lisans-programlari.json"),
      hesaplamaYukle(),
    ]).then(
      ([
        universiteler,
        onlisansAlanlari,
        lisansAlanlari,
        gecisler,
        kosullar,
        lisansProgramlari,
        hesaplama,
      ]) => {
        const tersGecis: Record<string, string[]> = {};
        for (const [onId, kodlar] of Object.entries(gecisler)) {
          for (const k of kodlar) {
            (tersGecis[k] ??= []).push(onId);
          }
        }
        hazir = {
          universiteler,
          onlisansAlanlari,
          lisansAlanlari,
          gecisler,
          kosullar,
          lisansProgramlari,
          hesaplama,
          tersGecis,
        };
        return hazir;
      }
    );
    // Hata olursa sayfa yeniden denediğinde baştan yüklensin.
    cache.catch(() => {
      cache = null;
    });
  }
  return cache;
}

// ---- İndeksli sorgular (bir kez kurulur) -----------------------------------

let idx: {
  uni: Map<string, Universite>;
  onlisans: Map<string, OnlisansAlan>;
  lisansAlan: Map<string, LisansAlan>;
  kosul: Map<string, Kosul>;
  alanKoduProgramlar: Map<string, LisansProgram[]>;
  uniProgramlar: Map<string, LisansProgram[]>;
} | null = null;

function indeks(v: VeriSeti) {
  if (idx) return idx;
  const alanKoduProgramlar = new Map<string, LisansProgram[]>();
  const uniProgramlar = new Map<string, LisansProgram[]>();
  for (const p of v.lisansProgramlari) {
    if (p.lisansAlanKodu) {
      const arr = alanKoduProgramlar.get(p.lisansAlanKodu) ?? [];
      arr.push(p);
      alanKoduProgramlar.set(p.lisansAlanKodu, arr);
    }
    const uarr = uniProgramlar.get(p.universiteId) ?? [];
    uarr.push(p);
    uniProgramlar.set(p.universiteId, uarr);
  }
  idx = {
    uni: new Map(v.universiteler.map((u) => [u.id, u])),
    onlisans: new Map(v.onlisansAlanlari.map((a) => [a.id, a])),
    lisansAlan: new Map(v.lisansAlanlari.map((a) => [a.kod, a])),
    kosul: new Map(v.kosullar.map((k) => [k.kod, k])),
    alanKoduProgramlar,
    uniProgramlar,
  };
  return idx;
}

export function universite(v: VeriSeti, id: string): Universite | undefined {
  return indeks(v).uni.get(id);
}
export function universiteAdi(v: VeriSeti, id: string): string {
  return indeks(v).uni.get(id)?.ad ?? id;
}
export function onlisansAlanAdi(v: VeriSeti, id: string): string {
  return indeks(v).onlisans.get(id)?.ad ?? id;
}
export function lisansAlanAdi(v: VeriSeti, kod: string): string {
  return indeks(v).lisansAlan.get(kod)?.ad ?? `Alan ${kod}`;
}
export function kosulAciklama(v: VeriSeti, kod: string): string {
  return indeks(v).kosul.get(kod)?.aciklama ?? `Bk. ${kod}`;
}

/** Bir ön lisans alanından geçilebilen lisans programları (tüm üniversiteler). */
export function alandanGecilebilenler(
  v: VeriSeti,
  onlisansAlanId: string
): LisansProgram[] {
  const kodlar = new Set(v.gecisler[onlisansAlanId] ?? []);
  const out: LisansProgram[] = [];
  for (const k of kodlar) {
    for (const p of indeks(v).alanKoduProgramlar.get(k) ?? []) out.push(p);
  }
  return out;
}

/** Bir lisans alan koduna ait tüm programlar. */
export function alanKodunaProgramlar(v: VeriSeti, kod: string): LisansProgram[] {
  return indeks(v).alanKoduProgramlar.get(kod) ?? [];
}

/** Bir üniversitenin DGS ile öğrenci aldığı tüm lisans programları. */
export function universiteProgramlari(v: VeriSeti, universiteId: string): LisansProgram[] {
  return indeks(v).uniProgramlar.get(universiteId) ?? [];
}

/** Bir programa dikey geçiş yapabilen ön lisans alan id'leri. */
export function programaGirebilenAlanlar(
  v: VeriSeti,
  program: LisansProgram
): string[] {
  if (!program.lisansAlanKodu) return [];
  return v.tersGecis[program.lisansAlanKodu] ?? [];
}
