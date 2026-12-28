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
import { universiteSehri } from "@/lib/sehirKonum";
import { durumEtiket, puanDurumu } from "@/lib/sonPuan";
import DolulukCubugu from "@/components/Doluluk";
import { OlmazIkonu, OlurIkonu, YildizIkonu } from "@/components/Ikonlar";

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
  const durum = puanDurumu(kullaniciPuani ?? null, taban);
  if (durum && kullaniciPuani != null && taban != null) {
    const fark = Math.abs(kullaniciPuani - taban).toFixed(2);
    rozet =
      durum === "yetmiyor"
        ? { sinif: "olmaz", metin: `${fark} eksik` }
        : { sinif: durum === "rahat" ? "olur" : "sinirda", metin: `+${fark} · ${durumEtiket[durum]}` };
  }

  const girebilen = acik ? programaGirebilenAlanlar(veri, program) : [];

  const detayId = `detay-${program.kod}`;
  // Ekran okuyucuda hangi satırın düğmesi olduğu anlaşılsın.
  const tamAd = `${program.ad}, ${uni?.ad ?? program.universiteId}`;

  return (
    <article className={`satir-program${rozet ? ` ${rozet.sinif}` : ""}${acik ? " acik" : ""}`}>
      <div className="sp-ana">
        <div className="sp-ad">
          <h3>{program.ad}</h3>
          <p className="alt-bilgi">
            {uni ? (
              <Link to={`/universite/${program.universiteId}`} className="uni-link">
                {uni.ad}
              </Link>
            ) : (
              program.universiteId
            )}
            {uni ? ` · ${universiteSehri(uni) ?? "—"} · ${uni.tur}` : ""}
          </p>
        </div>

        <div className="sp-sayi">
          <span className="etiket-mono">Taban</span>
          <strong>{taban != null ? taban.toFixed(2) : "—"}</strong>
        </div>
        <div className="sp-sayi">
          <span className="etiket-mono">Yer./Kont.</span>
          <strong>
            {program.guncel.yerlesen ?? "—"}/{program.guncel.kontenjan}
          </strong>
        </div>

        <div className="sp-rozet">
          {rozet && (
            <span className={`rozet ${rozet.sinif}`}>
              {rozet.sinif === "olmaz" ? <OlmazIkonu /> : <OlurIkonu />}
              {rozet.metin}
            </span>
          )}
        </div>

        <div className="sp-eylem">
          <button
            type="button"
            className={`ikon-buton${listede ? " ekli" : ""}`}
            onClick={() => degistir(program.kod)}
            aria-label={`${listede ? "Tercih listesinden çıkar" : "Tercih listesine ekle"}: ${tamAd}`}
            title={listede ? "Listemde" : "Listeme ekle"}
          >
            <YildizIkonu dolu={listede} />
          </button>
          <button
            type="button"
            className="ikon-buton ok"
            onClick={() => setAcik((a) => !a)}
            aria-expanded={acik}
            aria-controls={detayId}
            aria-label={`Ayrıntılar: ${tamAd}`}
          >
            ▾
          </button>
        </div>
      </div>

      {acik && (
        <div className="sp-detay" id={detayId}>
          <div className="etiketler">
            <span className="etiket">{puanTuruEtiket[program.puanTuru] ?? program.puanTuru}</span>
            <span className="etiket">{program.ogretimTuru}</span>
            <span className="etiket kod">Kod: {program.kod}</span>
            <span className="etiket">{program.fakulte}</span>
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
        </div>
      )}
    </article>
  );
}
