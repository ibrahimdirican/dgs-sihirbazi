import { useEffect } from "react";

const SITE = "DGS Sihirbazı";

/**
 * Sekme başlığını sayfaya göre değiştirir: "Puan hesaplama · DGS Sihirbazı".
 * Ekran okuyucular sayfa değiştiğini bu başlıktan anlar.
 */
export function useSayfaBasligi(baslik?: string) {
  useEffect(() => {
    document.title = baslik ? `${baslik} · ${SITE}` : SITE;
  }, [baslik]);
}
