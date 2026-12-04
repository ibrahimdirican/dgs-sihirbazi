import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import type { VeriSeti } from "@/types";
import { universiteSehri } from "@/lib/sehirKonum";

interface Props {
  veri: VeriSeti;
  sehir: string;
  onKapat: () => void;
}

/** Küredeki bir şehre tıklanınca açılan üniversite listesi. */
export default function SehirPaneli({ veri, sehir, onKapat }: Props) {
  const kapatRef = useRef<HTMLButtonElement>(null);

  const satirlar = useMemo(() => {
    const unis = veri.universiteler.filter((u) => universiteSehri(u) === sehir);
    return unis
      .map((u) => {
        const programlar = veri.lisansProgramlari.filter((p) => p.universiteId === u.id);
        const tabanlar = programlar
          .map((p) => p.guncel.tabanPuan)
          .filter((t): t is number => t != null);
        return {
          u,
          programSayisi: programlar.length,
          kontenjan: programlar.reduce((t, p) => t + p.guncel.kontenjan, 0),
          enDusuk: tabanlar.length ? Math.min(...tabanlar) : null,
        };
      })
      .sort((a, b) => b.programSayisi - a.programSayisi);
  }, [veri, sehir]);

  const toplamProgram = satirlar.reduce((t, s) => t + s.programSayisi, 0);
  const toplamKontenjan = satirlar.reduce((t, s) => t + s.kontenjan, 0);

  useEffect(() => {
    kapatRef.current?.focus();
    const tus = (e: KeyboardEvent) => e.key === "Escape" && onKapat();
    window.addEventListener("keydown", tus);
    return () => window.removeEventListener("keydown", tus);
  }, [sehir, onKapat]);

  return (
    <aside className="sehir-paneli" aria-label={`${sehir} üniversiteleri`}>
      <div className="sehir-paneli-ust">
        <div>
          <p className="etiket-mono vurgu">Şehir</p>
          <h2>{sehir.charAt(0) + sehir.slice(1).toLocaleLowerCase("tr")}</h2>
        </div>
        <button ref={kapatRef} className="kapat" onClick={onKapat} aria-label="Paneli kapat">
          ✕
        </button>
      </div>

      <dl className="sehir-ozet">
        <div>
          <dt>Üniversite</dt>
          <dd>{satirlar.length}</dd>
        </div>
        <div>
          <dt>Program</dt>
          <dd>{toplamProgram}</dd>
        </div>
        <div>
          <dt>Kontenjan</dt>
          <dd>{toplamKontenjan.toLocaleString("tr")}</dd>
        </div>
      </dl>

      <ol className="sehir-liste">
        {satirlar.map(({ u, programSayisi, enDusuk }) => (
          <li key={u.id}>
            <Link to={`/universite/${u.id}`}>
              <span className="sehir-uni-ad">{u.ad}</span>
              <span className="sehir-uni-bilgi etiket-mono">
                {u.tur} · {programSayisi} program
                {enDusuk != null && ` · taban ≥ ${enDusuk.toFixed(1)}`}
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <Link to={`/bolum-bul?sehir=${encodeURIComponent(sehir)}`} className="sehir-paneli-alt">
        Bu şehirde bölüm bul →
      </Link>
    </aside>
  );
}
