import { useState } from "react";
import { Link } from "react-router-dom";
import type { LisansProgram, VeriSeti } from "@/types";
import {
  kosulAciklama,
  lisansAlanAdi,
  onlisansAlanAdi,
  programaGirebilenAlanlar,
  universite,
} from "@/lib/data";
import { useTercihler } from "@/lib/tercih";
import DolulukCubugu from "@/components/Doluluk";

interface Props {
  program: LisansProgram;
  veri: VeriSeti;
  /** Kullanıcının puanı verilirse "girebilirsin/giremezsin" rozeti gösterilir. */
  kullaniciPuani?: number | null;
}

const puanTuruEtiket: Record<string, string> = {
  SAY: "Sayısal",
  "SÖZ": "Sözel",
  EA: "Eşit Ağırlık",
  "DİL": "Dil",
};

export default function ProgramKarti({ program, veri, kullaniciPuani }: Props) {
  const [acik, setAcik] = useState(false);
  const { kodlar, degistir } = useTercihler();
  const listede = kodlar.includes(program.kod);
  const uni = universite(veri, program.universiteId);
  const taban = program.guncel.tabanPuan;

  let rozet: { sinif: string; metin: string } | null = null;
  if (kullaniciPuani != null && taban != null) {
    rozet =
      kullaniciPuani >= taban
        ? { sinif: "olur", metin: `+${(kullaniciPuani - taban).toFixed(2)} pay` }
        : { sinif: "olmaz", metin: `${(kullaniciPuani - taban).toFixed(2)} eksik` };
  }

  const girebilen = acik ? programaGirebilenAlanlar(veri, program) : [];

  return (
    <article className={`kart program${rozet ? ` ${rozet.sinif}` : ""}`}>
      <div className="kart-bas">
        <div>
          <h3>{program.ad}</h3>
          <p className="alt-bilgi">
            {uni ? (
              <Link to={`/universite/${program.universiteId}`} className="uni-link">
                {uni.ad}
              </Link>
            ) : (
              program.universiteId
            )}
            {uni ? ` · ${uni.sehir || "—"} · ${uni.tur}` : ""} · {program.fakulte}
          </p>
        </div>
        {rozet && <span className={`rozet ${rozet.sinif}`}>{rozet.metin}</span>}
      </div>

      <div className="etiketler">
        <span className="etiket">{puanTuruEtiket[program.puanTuru] ?? program.puanTuru}</span>
        <span className="etiket">{program.ogretimTuru}</span>
        <span className="etiket kod">Kod: {program.kod}</span>
        <button
          type="button"
          className={`etiket tercih-ekle${listede ? " ekli" : ""}`}
          onClick={() => degistir(program.kod)}
          aria-pressed={listede}
        >
          {listede ? "★ Listemde" : "☆ Listeme ekle"}
        </button>
      </div>

      <dl className="istatistik">
        <div>
          <dt>Taban puan ({program.guncel.yil})</dt>
          <dd>{taban != null ? taban.toFixed(2) : "—"}</dd>
        </div>
        <div>
          <dt>Kontenjan</dt>
          <dd>{program.guncel.kontenjan}</dd>
        </div>
        <div>
          <dt>Yerleşen</dt>
          <dd>{program.guncel.yerlesen ?? "—"}</dd>
        </div>
        <div>
          <dt>Tavan puan</dt>
          <dd>{program.guncel.tavanPuan != null ? program.guncel.tavanPuan.toFixed(2) : "—"}</dd>
        </div>
      </dl>

      <DolulukCubugu
        kontenjan={program.guncel.kontenjan}
        yerlesen={program.guncel.yerlesen}
      />

      <button className="baglanti-buton" onClick={() => setAcik((a) => !a)}>
        {acik ? "Detayı gizle" : "Koşullar ve geçiş yapılabilen ön lisans alanları"}
      </button>

      {acik && (
        <div className="detay">
          {program.kosulKodlari.length > 0 && (
            <>
              <h4>Koşul ve açıklamalar (Bk.)</h4>
              <ul className="kosul-liste">
                {program.kosulKodlari.map((kod) => (
                  <li key={kod}>
                    <strong>{kod}.</strong> {kosulAciklama(veri, kod)}
                  </li>
                ))}
              </ul>
            </>
          )}

          <h4>
            Geçiş yapılabilen ön lisans alanları
            {program.lisansAlanKodu
              ? ` — ${lisansAlanAdi(veri, program.lisansAlanKodu)} (${girebilen.length})`
              : ""}
          </h4>
          {girebilen.length === 0 ? (
            <p className="alt-bilgi">
              Bu program için Tablo-2 eşleşmesi bulunamadı.
            </p>
          ) : (
            <ul className="cip-liste">
              {girebilen
                .map((id) => onlisansAlanAdi(veri, id))
                .sort((a, b) => a.localeCompare(b, "tr"))
                .map((ad) => (
                  <li key={ad}>{ad}</li>
                ))}
            </ul>
          )}
        </div>
      )}
    </article>
  );
}
