import { useEffect, useState } from "react";
import type { HesaplamaKatsayilari, Universite, VeriSeti } from "@/types";
import {
  hazirHesaplama,
  hazirUniversiteler,
  hazirVeri,
  hesaplamaYukle,
  universitelerYukle,
  veriYukle,
} from "@/lib/data";

interface Durum<T> {
  veri: T | null;
  yukleniyor: boolean;
  hata: string | null;
}

/**
 * Bir yükleyiciyi çalıştırıp sonucunu durum olarak döndürür.
 * Veri daha önce indirilmişse (`hazir`) ilk çizimde hemen kullanılır.
 */
function useYukle<T>(
  yukle: () => Promise<T>,
  hazir: () => T | null,
  etkin: boolean
): Durum<T> {
  const [durum, setDurum] = useState<Durum<T>>(() => {
    const veri = etkin ? hazir() : null;
    return { veri, yukleniyor: etkin && !veri, hata: null };
  });

  useEffect(() => {
    if (!etkin || durum.veri) return;
    let iptal = false;
    setDurum((d) => (d.veri ? d : { veri: null, yukleniyor: true, hata: null }));
    yukle()
      .then((veri) => {
        if (!iptal) setDurum({ veri, yukleniyor: false, hata: null });
      })
      .catch((e: unknown) => {
        if (!iptal)
          setDurum({
            veri: null,
            yukleniyor: false,
            hata: e instanceof Error ? e.message : "Veri yüklenemedi",
          });
      });
    return () => {
      iptal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etkin]);

  return durum;
}

/**
 * Bütün veri seti (~2,8 MB, sıkıştırılmış ~230 KB).
 * `etkin` false iken hiçbir şey indirilmez; true olunca yüklenir.
 */
export function useVeri(etkin = true): Durum<VeriSeti> {
  return useYukle(veriYukle, hazirVeri, etkin);
}

/** Sadece üniversite listesi. */
export function useUniversiteler(): Durum<Universite[]> {
  return useYukle(universitelerYukle, hazirUniversiteler, true);
}

/** Sadece puan katsayıları. */
export function useHesaplama(): Durum<HesaplamaKatsayilari> {
  return useYukle(hesaplamaYukle, hazirHesaplama, true);
}
