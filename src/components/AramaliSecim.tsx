import { useEffect, useId, useMemo, useState } from "react";
import type { KeyboardEvent } from "react";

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
  const [aktif, setAktif] = useState(-1);
  const kimlik = useId();
  const listeKimlik = `${kimlik}-liste`;
  const secenekKimlik = (i: number) => `${kimlik}-secenek-${i}`;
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

  const gosterilen = eslesen.slice(0, EN_FAZLA);
  const acik = ara.trim().length > 0;

  // Arama değişince vurguyu sıfırla.
  useEffect(() => setAktif(-1), [ara]);

  // Ok tuşlarıyla gelinen seçenek liste dışına taşarsa görünür kıl.
  useEffect(() => {
    if (aktif < 0) return;
    document.getElementById(secenekKimlik(aktif))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktif]);

  const sec = (deger: string) => {
    onSec(deger);
    setAra("");
  };

  const tusaBasildi = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      if (!gosterilen.length) return;
      e.preventDefault();
      setAktif((i) => (i + 1) % gosterilen.length);
    } else if (e.key === "ArrowUp") {
      if (!gosterilen.length) return;
      e.preventDefault();
      setAktif((i) => (i <= 0 ? gosterilen.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      if (aktif >= 0 && gosterilen[aktif]) {
        e.preventDefault();
        sec(gosterilen[aktif].deger);
      }
    } else if (e.key === "Escape" && ara) {
      e.preventDefault();
      setAra("");
    }
  };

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
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={acik}
            aria-controls={listeKimlik}
            aria-activedescendant={aktif >= 0 ? secenekKimlik(aktif) : undefined}
            autoComplete="off"
            placeholder={yerTutucu ?? `${secenekler.length} seçenek içinde ara`}
            value={ara}
            onChange={(e) => setAra(e.target.value)}
            onKeyDown={tusaBasildi}
          />
          {acik && (
            <ul
              id={listeKimlik}
              className="aramali-liste"
              role="listbox"
              aria-label={etiket}
            >
              {eslesen.length === 0 && (
                <li className="aramali-bos" role="presentation">
                  Eşleşme yok
                </li>
              )}
              {gosterilen.map((s, i) => (
                <li key={s.deger} role="presentation">
                  <button
                    type="button"
                    id={secenekKimlik(i)}
                    role="option"
                    tabIndex={-1}
                    aria-selected={i === aktif}
                    data-aktif={i === aktif}
                    onMouseEnter={() => setAktif(i)}
                    onClick={() => sec(s.deger)}
                  >
                    {s.ad}
                  </button>
                </li>
              ))}
              {eslesen.length > EN_FAZLA && (
                <li className="aramali-bos" role="presentation">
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
