import { useId, useMemo, useState } from "react";

interface Secenek {
  deger: string;
  ad: string;
}

interface Props {
  etiket: string;
  secenekler: Secenek[];
  secili: string;
  onSec: (deger: string) => void;
  yerTutucu?: string;
}

const EN_FAZLA = 40;

/** Uzun listeler için: yazdıkça daralan seçim kutusu. */
export default function AramaliSecim({ etiket, secenekler, secili, onSec, yerTutucu }: Props) {
  const [ara, setAra] = useState("");
  const kimlik = useId();
  const seciliAd = secenekler.find((s) => s.deger === secili)?.ad;

  const eslesen = useMemo(() => {
    const q = ara.trim().toLocaleLowerCase("tr");
    if (!q) return [];
    const kelimeler = q.split(/\s+/);
    return secenekler.filter((s) => {
      const ad = s.ad.toLocaleLowerCase("tr");
      return kelimeler.every((k) => ad.includes(k));
    });
  }, [ara, secenekler]);

  return (
    <div className="aramali-secim">
      <label htmlFor={kimlik}>{etiket}</label>
      {seciliAd && !ara ? (
        <div className="aramali-secili">
          <span>{seciliAd}</span>
          <button type="button" className="baglanti-buton" onClick={() => onSec("")}>
            Değiştir
          </button>
        </div>
      ) : (
        <>
          <input
            id={kimlik}
            type="search"
            autoComplete="off"
            placeholder={yerTutucu ?? `${secenekler.length} seçenek içinde ara`}
            value={ara}
            onChange={(e) => setAra(e.target.value)}
          />
          {ara.trim() && (
            <ul className="aramali-liste" role="listbox" aria-label={etiket}>
              {eslesen.length === 0 && <li className="aramali-bos">Eşleşme yok</li>}
              {eslesen.slice(0, EN_FAZLA).map((s) => (
                <li key={s.deger}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={s.deger === secili}
                    onClick={() => {
                      onSec(s.deger);
                      setAra("");
                    }}
                  >
                    {s.ad}
                  </button>
                </li>
              ))}
              {eslesen.length > EN_FAZLA && (
                <li className="aramali-bos">
                  +{eslesen.length - EN_FAZLA} sonuç daha · aramayı daralt
                </li>
              )}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
