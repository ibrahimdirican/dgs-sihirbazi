import { useEffect, useState } from "react";
import type { VeriSeti } from "@/types";
import { veriYukle } from "@/lib/data";

interface Durum {
  veri: VeriSeti | null;
  yukleniyor: boolean;
  hata: string | null;
}

/** Veri setini yükleyen basit hook. */
export function useVeri(): Durum {
  const [durum, setDurum] = useState<Durum>({
    veri: null,
    yukleniyor: true,
    hata: null,
  });

  useEffect(() => {
    let iptal = false;
    veriYukle()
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
  }, []);

  return durum;
}
