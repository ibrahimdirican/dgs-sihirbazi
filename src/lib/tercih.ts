import { useCallback, useEffect, useState } from "react";

const ANAHTAR = "dgs-sihirbazi:tercihler";
const OLAY = "dgs-tercih-degisti";

function oku(): string[] {
  try {
    const ham = localStorage.getItem(ANAHTAR);
    if (!ham) return [];
    const dizi = JSON.parse(ham);
    return Array.isArray(dizi) ? dizi.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function yaz(kodlar: string[]) {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(kodlar));
  } catch {
    /* kota dolu / gizli sekme */
  }
  window.dispatchEvent(new Event(OLAY));
}

/** Tercih listesini (program kodları, sıralı) yöneten hook. */
export function useTercihler() {
  const [kodlar, setKodlar] = useState<string[]>(oku);

  useEffect(() => {
    const guncelle = () => setKodlar(oku());
    window.addEventListener(OLAY, guncelle);
    window.addEventListener("storage", guncelle);
    return () => {
      window.removeEventListener(OLAY, guncelle);
      window.removeEventListener("storage", guncelle);
    };
  }, []);

  const ekle = useCallback((kod: string) => {
    const m = oku();
    if (!m.includes(kod)) yaz([...m, kod]);
  }, []);

  const cikar = useCallback((kod: string) => {
    yaz(oku().filter((k) => k !== kod));
  }, []);

  const degistir = useCallback((kod: string) => {
    const m = oku();
    yaz(m.includes(kod) ? m.filter((k) => k !== kod) : [...m, kod]);
  }, []);

  const tasi = useCallback((kod: string, yon: -1 | 1) => {
    const m = oku();
    const i = m.indexOf(kod);
    const j = i + yon;
    if (i < 0 || j < 0 || j >= m.length) return;
    [m[i], m[j]] = [m[j], m[i]];
    yaz(m);
  }, []);

  const temizle = useCallback(() => yaz([]), []);

  return { kodlar, ekle, cikar, degistir, tasi, temizle };
}
