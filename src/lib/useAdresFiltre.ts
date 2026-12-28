import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

const GECIKME = 300; // ms

function oku<K extends string>(params: URLSearchParams, anahtarlar: readonly K[]) {
  return Object.fromEntries(anahtarlar.map((k) => [k, params.get(k) ?? ""])) as Record<K, string>;
}

/**
 * Filtreleri adres çubuğunda tutar (/bolum-bul?puan=280&sehir=İZMİR): sayfa
 * yenilenince kaybolmaz, bağlantı paylaşılabilir. Boş değerler adrese yazılmaz.
 *
 * Yazı kutuları takılmasın diye değer önce burada değişir, adres kısa bir
 * gecikmeyle güncellenir. Geçmişe yeni kayıt eklenmez: geri tuşu önceki sayfaya gider.
 *
 * `anahtarlar` bileşenin dışında tanımlı sabit bir dizi olmalı.
 */
export function useAdresFiltre<K extends string>(anahtarlar: readonly K[]) {
  const [params, setParams] = useSearchParams();
  const [filtre, setFiltre] = useState(() => oku(params, anahtarlar));
  const adres = params.toString();
  const sonAdres = useRef(adres);

  // Adres dışarıdan değişti (menüye tıklandı, geri tuşu): filtreler ona uysun.
  useEffect(() => {
    if (adres === sonAdres.current) return;
    sonAdres.current = adres;
    setFiltre(oku(new URLSearchParams(adres), anahtarlar));
  }, [adres, anahtarlar]);

  useEffect(() => {
    const yeni = new URLSearchParams(sonAdres.current);
    for (const k of anahtarlar) {
      if (filtre[k]) yeni.set(k, filtre[k]);
      else yeni.delete(k);
    }
    if (yeni.toString() === sonAdres.current) return;
    const zaman = setTimeout(() => {
      sonAdres.current = yeni.toString();
      setParams(yeni, { replace: true, preventScrollReset: true });
    }, GECIKME);
    return () => clearTimeout(zaman);
    // setParams her adres değişiminde yenilenir; zamanlayıcıyı sıfırlamasın.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtre, anahtarlar]);

  const degistir = useCallback(
    (parca: Partial<Record<K, string>>) => setFiltre((f) => ({ ...f, ...parca })),
    []
  );

  return [filtre, degistir] as const;
}
