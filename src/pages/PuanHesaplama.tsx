import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { useVeri } from "@/lib/useVeri";
import { Hata, Yukleniyor } from "@/components/Durum";
import { dgsPuanHesapla, type HesaplamaGirdisi } from "@/lib/dgsPuan";

type SayiAlan =
  | "sozelDogru"
  | "sozelYanlis"
  | "sayisalDogru"
  | "sayisalYanlis"
  | "agno";

export default function PuanHesaplama() {
  const { veri, yukleniyor, hata } = useVeri();
  const [form, setForm] = useState<Record<SayiAlan, string>>({
    sozelDogru: "",
    sozelYanlis: "",
    sayisalDogru: "",
    sayisalYanlis: "",
    agno: "",
  });
  const [agnoOlcek, setAgnoOlcek] = useState<"dortluk" | "yuzluk">("dortluk");
  const [gonderildi, setGonderildi] = useState(false);
  const azaltilmisHareket = useReducedMotion();

  const soru = veri?.hesaplama.soruSayisi;

  const girdi: HesaplamaGirdisi = useMemo(
    () => ({
      sozelDogru: Number(form.sozelDogru) || 0,
      sozelYanlis: Number(form.sozelYanlis) || 0,
      sayisalDogru: Number(form.sayisalDogru) || 0,
      sayisalYanlis: Number(form.sayisalYanlis) || 0,
      agno: form.agno === "" ? null : Number(form.agno),
      agnoOlcek,
    }),
    [form, agnoOlcek]
  );

  const sonuc = useMemo(
    () => (veri ? dgsPuanHesapla(girdi, veri.hesaplama) : null),
    [veri, girdi]
  );

  if (yukleniyor) return <Yukleniyor />;
  if (hata || !veri) return <Hata mesaj={hata ?? "Veri yok"} />;

  const uyari = dogrulukUyarisi(girdi, soru);

  function alan(ad: SayiAlan, e: React.ChangeEvent<HTMLInputElement>) {
    setForm((f) => ({ ...f, [ad]: e.target.value }));
  }

  return (
    <>
      <h1>DGS Puan Hesaplama</h1>
      <p className="aciklama">
        Sözel ve sayısal bölümdeki doğru/yanlış sayını gir. Sonuç, üç puan türü
        için de <strong>tahmini</strong> DGS puanını gösterir.
      </p>

      <div className="not-kutu">
        <strong>Neden tahmini?</strong> ÖSYM gerçek puanı, o yıl sınava giren{" "}
        <em>tüm</em> adayların ortalama ve standart sapmasına göre hesaplar. Bu
        değerler sınav öncesi bilinemez. Bu araç, geçmiş yıl aday dağılımından
        kalibre edilmiş katsayılar ({veri.hesaplama.yil} referans) kullanır —
        gerçek puanınla farklı olabilir.
      </div>

      <form
        className="hesap-form"
        onSubmit={(e) => {
          e.preventDefault();
          setGonderildi(true);
        }}
      >
        <fieldset>
          <legend>Sözel Bölüm ({soru?.sozel} soru)</legend>
          <label>
            Doğru
            <input
              type="number"
              min={0}
              max={soru?.sozel}
              value={form.sozelDogru}
              onChange={(e) => alan("sozelDogru", e)}
            />
          </label>
          <label>
            Yanlış
            <input
              type="number"
              min={0}
              max={soru?.sozel}
              value={form.sozelYanlis}
              onChange={(e) => alan("sozelYanlis", e)}
            />
          </label>
        </fieldset>

        <fieldset>
          <legend>Sayısal Bölüm ({soru?.sayisal} soru)</legend>
          <label>
            Doğru
            <input
              type="number"
              min={0}
              max={soru?.sayisal}
              value={form.sayisalDogru}
              onChange={(e) => alan("sayisalDogru", e)}
            />
          </label>
          <label>
            Yanlış
            <input
              type="number"
              min={0}
              max={soru?.sayisal}
              value={form.sayisalYanlis}
              onChange={(e) => alan("sayisalYanlis", e)}
            />
          </label>
        </fieldset>

        <fieldset>
          <legend>Ön Lisans AGNO (isteğe bağlı)</legend>
          <label>
            AGNO
            <input
              type="number"
              step="0.01"
              min={0}
              value={form.agno}
              onChange={(e) => alan("agno", e)}
            />
          </label>
          <label>
            Ölçek
            <select
              value={agnoOlcek}
              onChange={(e) =>
                setAgnoOlcek(e.target.value as "dortluk" | "yuzluk")
              }
            >
              <option value="dortluk">4'lük</option>
              <option value="yuzluk">100'lük</option>
            </select>
          </label>
        </fieldset>

        <button type="submit" className="birincil-buton">
          Hesapla
        </button>
      </form>

      {uyari && <div className="durum hata-kutu">{uyari}</div>}

      {gonderildi && sonuc && !uyari && (
        <motion.section
          className="sonuc"
          initial={azaltilmisHareket ? false : { opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
        >
          <h2>Tahmini Puanlar</h2>
          <div className="puan-izgara">
            {(["SAY", "SÖZ", "EA"] as const).map((pt, i) => (
              <motion.div
                key={pt}
                className="puan-kutu"
                initial={azaltilmisHareket ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.25,
                  ease: [0.23, 1, 0.32, 1],
                  delay: azaltilmisHareket ? 0 : 0.08 + i * 0.05,
                }}
              >
                <span className="puan-tur">{tamAd(pt)}</span>
                <span className="puan-deger">
                  {sonuc.puanlar[pt].toFixed(2)}
                </span>
              </motion.div>
            ))}
          </div>

          <details className="ayrinti">
            <summary>Hesap ayrıntısı</summary>
            <ul>
              <li>Sözel net: {sonuc.sozelNet}</li>
              <li>Sayısal net: {sonuc.sayisalNet}</li>
              <li>Sözel standart puan: {sonuc.sozelStandart}</li>
              <li>Sayısal standart puan: {sonuc.sayisalStandart}</li>
              {sonuc.obp != null && <li>ÖBP katkısı: {sonuc.obp}</li>}
            </ul>
          </details>

          <p className="devam">
            Bu puanla nereye girebileceğini görmek için{" "}
            <Link to="/bolum-bul">Bölüm Bul</Link> sayfasını kullan.
          </p>
        </motion.section>
      )}
    </>
  );
}

function tamAd(pt: "SAY" | "SÖZ" | "EA"): string {
  return pt === "SAY" ? "Sayısal" : pt === "SÖZ" ? "Sözel" : "Eşit Ağırlık";
}

function dogrulukUyarisi(
  g: HesaplamaGirdisi,
  soru?: { sozel: number; sayisal: number }
): string | null {
  if (!soru) return null;
  if (g.sozelDogru + g.sozelYanlis > soru.sozel)
    return `Sözel bölümde doğru + yanlış ${soru.sozel}'ı geçemez.`;
  if (g.sayisalDogru + g.sayisalYanlis > soru.sayisal)
    return `Sayısal bölümde doğru + yanlış ${soru.sayisal}'ı geçemez.`;
  if ([g.sozelDogru, g.sozelYanlis, g.sayisalDogru, g.sayisalYanlis].some((n) => n < 0))
    return "Negatif değer giremezsin.";
  return null;
}
