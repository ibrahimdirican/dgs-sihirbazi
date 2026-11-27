import { useMemo, useState } from "react";
import { useVeri } from "@/lib/useVeri";
import { alandanGecilebilenler } from "@/lib/data";
import { BosSonuc, Hata, Yukleniyor } from "@/components/Durum";
import ProgramKarti from "@/components/ProgramKarti";
import type { LisansProgram, PuanTuru } from "@/types";

const SAYFA = 60;

export default function BolumBul() {
  const { veri, yukleniyor, hata } = useVeri();

  const [puan, setPuan] = useState("");
  const [alanId, setAlanId] = useState("");
  const [puanTuru, setPuanTuru] = useState<PuanTuru | "">("");
  const [sehir, setSehir] = useState("");
  const [uniTuru, setUniTuru] = useState("");
  const [ogretim, setOgretim] = useState("");
  const [sadeceUyanlar, setSadeceUyanlar] = useState(true);
  const [limit, setLimit] = useState(SAYFA);

  const sehirler = useMemo(
    () =>
      veri
        ? [...new Set(veri.universiteler.map((u) => u.sehir).filter(Boolean))].sort(
            (a, b) => a.localeCompare(b, "tr")
          )
        : [],
    [veri]
  );

  const sonuclar = useMemo(() => {
    if (!veri) return [];
    const p = puan === "" ? null : Number(puan);
    const uniById = new Map(veri.universiteler.map((u) => [u.id, u]));

    let liste: LisansProgram[] = alanId
      ? alandanGecilebilenler(veri, alanId)
      : veri.lisansProgramlari;

    liste = liste.filter((x) => {
      if (puanTuru && x.puanTuru !== puanTuru) return false;
      if (ogretim && x.ogretimTuru !== ogretim) return false;
      if (sehir || uniTuru) {
        const u = uniById.get(x.universiteId);
        if (!u) return false;
        if (sehir && u.sehir !== sehir) return false;
        if (uniTuru && u.tur !== uniTuru) return false;
      }
      if (sadeceUyanlar && p != null) {
        if (x.guncel.tabanPuan == null) return false;
        if (p < x.guncel.tabanPuan) return false;
      }
      return true;
    });

    return liste.sort(siralama(p));
  }, [veri, puan, alanId, puanTuru, sehir, uniTuru, ogretim, sadeceUyanlar]);

  if (yukleniyor) return <Yukleniyor />;
  if (hata || !veri) return <Hata mesaj={hata ?? "Veri yok"} />;

  const puanSayi = puan === "" ? null : Number(puan);
  const gorunen = sonuclar.slice(0, limit);

  return (
    <>
      <h1>Puanına Göre Bölüm Bul</h1>
      <p className="aciklama">
        DGS puanını ve ön lisans alanını gir; o alandan dikey geçiş
        yapabileceğin ve (istersen) taban puanını aştığın lisans programlarını
        gör. Taban puanlar <strong>2025 DGS yerleştirme sonuçlarıdır</strong>.
      </p>

      <form className="filtre-form" onSubmit={(e) => e.preventDefault()}>
        <label>
          DGS puanın
          <input
            type="number"
            step="0.01"
            placeholder="örn. 280"
            value={puan}
            onChange={(e) => setPuan(e.target.value)}
          />
        </label>

        <label>
          Ön lisans alanın
          <select value={alanId} onChange={(e) => setAlanId(e.target.value)}>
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
          <select
            value={puanTuru}
            onChange={(e) => setPuanTuru(e.target.value as PuanTuru | "")}
          >
            <option value="">Tümü</option>
            <option value="SAY">Sayısal</option>
            <option value="SÖZ">Sözel</option>
            <option value="EA">Eşit Ağırlık</option>
            <option value="DİL">Dil</option>
          </select>
        </label>

        <label>
          Şehir
          <select value={sehir} onChange={(e) => setSehir(e.target.value)}>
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
          <select value={uniTuru} onChange={(e) => setUniTuru(e.target.value)}>
            <option value="">Tümü</option>
            <option value="Devlet">Devlet</option>
            <option value="Vakıf">Vakıf</option>
            <option value="KKTC">KKTC</option>
          </select>
        </label>

        <label>
          Öğretim türü
          <select value={ogretim} onChange={(e) => setOgretim(e.target.value)}>
            <option value="">Tümü</option>
            <option value="Örgün">Örgün</option>
            <option value="İkinci Öğretim">İkinci Öğretim</option>
            <option value="Açıköğretim">Açıköğretim</option>
            <option value="Uzaktan">Uzaktan</option>
          </select>
        </label>

        <label className="onay">
          <input
            type="checkbox"
            checked={sadeceUyanlar}
            onChange={(e) => setSadeceUyanlar(e.target.checked)}
          />
          Sadece puanımın yettiği programlar
        </label>
      </form>

      <p className="sonuc-sayisi">
        {sonuclar.length.toLocaleString("tr")} program bulundu
        {!alanId && (
          <> · daha isabetli sonuç için ön lisans alanını seç</>
        )}
      </p>

      {sonuclar.length === 0 ? (
        <BosSonuc mesaj="Filtrelere uyan program yok. Kriterleri gevşetmeyi dene." />
      ) : (
        <>
          <div className="kart-liste">
            {gorunen.map((p) => (
              <ProgramKarti
                key={p.kod}
                program={p}
                veri={veri}
                kullaniciPuani={puanSayi}
              />
            ))}
          </div>
          {limit < sonuclar.length && (
            <button
              className="birincil-buton"
              style={{ marginTop: 16 }}
              onClick={() => setLimit((l) => l + SAYFA)}
            >
              Daha fazla göster ({sonuclar.length - limit} kaldı)
            </button>
          )}
        </>
      )}
    </>
  );
}

/** Kullanıcı puanı varsa "en az pay bırakan" programlar üste; yoksa taban azalan. */
function siralama(p: number | null) {
  return (a: LisansProgram, b: LisansProgram) => {
    const ta = a.guncel.tabanPuan ?? -Infinity;
    const tb = b.guncel.tabanPuan ?? -Infinity;
    if (p == null) return tb - ta;
    const pa = p - ta;
    const pb = p - tb;
    const aOlur = pa >= 0;
    const bOlur = pb >= 0;
    if (aOlur && bOlur) return pa - pb;
    if (aOlur) return -1;
    if (bOlur) return 1;
    return pb - pa;
  };
}
