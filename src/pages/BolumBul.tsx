import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAdresFiltre } from "@/lib/useAdresFiltre";
import { useVeri } from "@/lib/useVeri";
import { alandanGecilebilenler } from "@/lib/data";
import { universiteSehri } from "@/lib/sehirKonum";
import {
  durumEtiket,
  puanDurumu,
  sonPuanOku,
  turunPuani,
  type PuanDurumu,
} from "@/lib/sonPuan";
import { BosSonuc, Hata, Yukleniyor } from "@/components/Durum";
import ProgramKarti from "@/components/ProgramKarti";
import SayfaBaslik from "@/components/SayfaBaslik";
import { VERI_YILI } from "@/lib/seo";
import type { LisansProgram } from "@/types";

const SAYFA = 60;
const DURUMLAR: PuanDurumu[] = ["rahat", "sinirda", "yetmiyor"];
const FILTRELER = ["puan", "alan", "tur", "sehir", "uni", "ogretim", "durum"] as const;

export default function BolumBul() {
  const { veri, yukleniyor, hata } = useVeri();
  const kayitli = useMemo(sonPuanOku, []);

  const [filtre, degistir] = useAdresFiltre(FILTRELER);
  const { puan, alan: alanId, tur: puanTuru, sehir, uni: uniTuru, ogretim } = filtre;
  const durumFiltre = DURUMLAR.find((d) => d === filtre.durum) ?? "";
  const [limit, setLimit] = useState(SAYFA);
  // Filtre değişince liste baştan başlasın.
  useEffect(() => setLimit(SAYFA), [filtre]);

  const elle = puan === "" || Number.isNaN(Number(puan)) ? null : Number(puan);
  /** Program için karşılaştırılacak puan: elle girilen, yoksa kayıtlı puan. */
  const puaniBul = (p: LisansProgram) => elle ?? turunPuani(kayitli, p.puanTuru);
  const puanVar = elle != null || kayitli != null;

  const sehirById = useMemo(
    () => new Map(veri?.universiteler.map((u) => [u.id, universiteSehri(u)]) ?? []),
    [veri]
  );
  const sehirler = useMemo(
    () =>
      [...new Set([...sehirById.values()].filter((s): s is string => Boolean(s)))].sort((a, b) =>
        a.localeCompare(b, "tr")
      ),
    [sehirById]
  );

  // Durum filtresi hariç tüm filtreler: sayaçlar buradan hesaplanır.
  const temel = useMemo(() => {
    if (!veri) return [];
    const uniById = new Map(veri.universiteler.map((u) => [u.id, u]));
    const liste = alanId ? alandanGecilebilenler(veri, alanId) : veri.lisansProgramlari;
    return liste.filter((x) => {
      if (puanTuru && x.puanTuru !== puanTuru) return false;
      if (ogretim && x.ogretimTuru !== ogretim) return false;
      if (sehir && sehirById.get(x.universiteId) !== sehir) return false;
      if (uniTuru && uniById.get(x.universiteId)?.tur !== uniTuru) return false;
      return true;
    });
  }, [veri, alanId, puanTuru, ogretim, sehir, uniTuru, sehirById]);

  const sayac = useMemo(() => {
    const s: Record<PuanDurumu, number> = { rahat: 0, sinirda: 0, yetmiyor: 0 };
    for (const p of temel) {
      const d = puanDurumu(puaniBul(p), p.guncel.tabanPuan);
      if (d) s[d]++;
    }
    return s;
  }, [temel, elle, kayitli]);

  const sonuclar = useMemo(() => {
    const liste = durumFiltre
      ? temel.filter((p) => puanDurumu(puaniBul(p), p.guncel.tabanPuan) === durumFiltre)
      : temel.slice();
    return liste.sort((a, b) => siralama(a, b, puaniBul(a), puaniBul(b)));
  }, [temel, durumFiltre, elle, kayitli]);

  if (yukleniyor) return <Yukleniyor />;
  if (hata || !veri) return <Hata mesaj={hata ?? "Veri yok"} />;

  const gorunen = sonuclar.slice(0, limit);

  return (
    <>
      <SayfaBaslik yol="/bolum-bul" no="02" etiket="Bölüm bul" baslik="Puanın nereye yetiyor?">
        Ön lisans alanını seç; o alandan dikey geçebileceğin programları puanına göre{" "}
        <strong>rahat</strong>, <strong>sınırda</strong> (tabanın 10 puan üstüne kadar) ve{" "}
        <strong>yetmiyor</strong> diye ayırıyoruz. Taban puanlar {VERI_YILI} yerleştirme sonuçlarıdır.
      </SayfaBaslik>

      {elle == null && kayitli && (
        <p className="kayitli-bilgi etiket-mono">
          Kayıtlı puanların kullanılıyor · SAY {kayitli.SAY.toFixed(1)} · SÖZ{" "}
          {kayitli["SÖZ"].toFixed(1)} · EA {kayitli.EA.toFixed(1)}
        </p>
      )}

      <form className="filtre-form" onSubmit={(e) => e.preventDefault()}>
        <label>
          DGS puanın
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            placeholder={kayitli ? "kayıtlı puan" : "örn. 280"}
            value={puan}
            onChange={(e) => degistir({ puan: e.target.value })}
          />
        </label>

        <label className="genis">
          Ön lisans alanın
          <select value={alanId} onChange={(e) => degistir({ alan: e.target.value })}>
            <option value="">Tümü (alan seçilmedi)</option>
            {veri.onlisansAlanlari.map((a) => (
              <option key={a.id} value={a.id}>
                {a.ad}
              </option>
            ))}
          </select>
        </label>

        <label>
          Puan türü
          <select value={puanTuru} onChange={(e) => degistir({ tur: e.target.value })}>
            <option value="">Tümü</option>
            <option value="SAY">Sayısal</option>
            <option value="SÖZ">Sözel</option>
            <option value="EA">Eşit Ağırlık</option>
            <option value="DİL">Dil</option>
          </select>
        </label>

        <label>
          Şehir
          <select value={sehir} onChange={(e) => degistir({ sehir: e.target.value })}>
            <option value="">Tümü</option>
            {sehirler.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label>
          Üniversite türü
          <select value={uniTuru} onChange={(e) => degistir({ uni: e.target.value })}>
            <option value="">Tümü</option>
            <option value="Devlet">Devlet</option>
            <option value="Vakıf">Vakıf</option>
            <option value="KKTC">KKTC</option>
          </select>
        </label>

        <label>
          Öğretim türü
          <select value={ogretim} onChange={(e) => degistir({ ogretim: e.target.value })}>
            <option value="">Tümü</option>
            <option value="Örgün">Örgün</option>
            <option value="Açıköğretim">Açıköğretim</option>
            <option value="Uzaktan">Uzaktan</option>
          </select>
        </label>
      </form>

      {puanVar ? (
        <div className="durum-sekme" role="group" aria-label="Puan durumuna göre filtrele">
          <button
            type="button"
            className={durumFiltre === "" ? "aktif" : undefined}
            aria-pressed={durumFiltre === ""}
            onClick={() => degistir({ durum: "" })}
          >
            Hepsi <span>{temel.length.toLocaleString("tr")}</span>
          </button>
          {DURUMLAR.map((d) => (
            <button
              key={d}
              type="button"
              className={`${d}${durumFiltre === d ? " aktif" : ""}`}
              aria-pressed={durumFiltre === d}
              onClick={() => degistir({ durum: d })}
            >
              {durumEtiket[d]} <span>{sayac[d].toLocaleString("tr")}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="sonuc-sayisi">
          Puanını gir ya da önce <Link to="/puan-hesaplama">puanını hesapla</Link>; programlar
          rahat / sınırda / yetmiyor diye ayrılsın.
        </p>
      )}

      <p className="sonuc-sayisi" role="status">
        {sonuclar.length.toLocaleString("tr")} program
        {!alanId && <> · daha isabetli sonuç için ön lisans alanını seç</>}
      </p>

      {sonuclar.length === 0 ? (
        <BosSonuc mesaj="Filtrelere uyan program yok. Kriterleri gevşetmeyi dene." />
      ) : (
        <>
          <h2 className="gorunmez">Programlar</h2>
          <div className="kart-liste">
            {gorunen.map((p) => (
              <ProgramKarti key={p.kod} program={p} veri={veri} kullaniciPuani={puaniBul(p)} />
            ))}
          </div>
          {limit < sonuclar.length && (
            <button
              className="birincil-buton"
              style={{ marginTop: 16 }}
              onClick={() => setLimit((l) => l + SAYFA)}
            >
              Daha fazla göster ({(sonuclar.length - limit).toLocaleString("tr")} kaldı)
            </button>
          )}
        </>
      )}
    </>
  );
}

/** Puan varsa en az pay bırakan (yetenler) üstte; yoksa taban puana göre azalan. */
function siralama(a: LisansProgram, b: LisansProgram, pa: number | null, pb: number | null) {
  const ta = a.guncel.tabanPuan ?? -Infinity;
  const tb = b.guncel.tabanPuan ?? -Infinity;
  if (pa == null || pb == null) {
    if (pa == null && pb == null) return tb - ta;
    return pa == null ? 1 : -1;
  }
  const fa = pa - ta;
  const fb = pb - tb;
  if (fa >= 0 && fb >= 0) return fa - fb;
  if (fa >= 0) return -1;
  if (fb >= 0) return 1;
  return fb - fa;
}
