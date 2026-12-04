import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useHesaplama, useVeri } from "@/lib/useVeri";
import { Hata, Yukleniyor } from "@/components/Durum";
import SayfaBaslik from "@/components/SayfaBaslik";
import { dgsPuanHesapla, type HesaplamaGirdisi } from "@/lib/dgsPuan";
import { SINIR_PAYI, sonPuanYaz } from "@/lib/sonPuan";

type SayiAlan = "sozelDogru" | "sozelYanlis" | "sayisalDogru" | "sayisalYanlis" | "agno";

const TURLER = ["SAY", "SÖZ", "EA"] as const;
const tamAd = { SAY: "Sayısal", SÖZ: "Sözel", EA: "Eşit Ağırlık" } as const;

export default function PuanHesaplama() {
  // Form sadece katsayılarla çalışır (<1 KB); "kaç programa yetiyor"
  // sayıları için büyük veri arka planda gelir, gelince eklenir.
  const { veri: katsayilar, yukleniyor, hata } = useHesaplama();
  const { veri } = useVeri();
  const [form, setForm] = useState<Record<SayiAlan, string>>({
    sozelDogru: "",
    sozelYanlis: "",
    sayisalDogru: "",
    sayisalYanlis: "",
    agno: "",
  });
  const [agnoOlcek, setAgnoOlcek] = useState<"dortluk" | "yuzluk">("dortluk");

  const soru = katsayilar?.soruSayisi;
  const girildi = form.sozelDogru !== "" || form.sayisalDogru !== "";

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
    () => (katsayilar ? dgsPuanHesapla(girdi, katsayilar) : null),
    [katsayilar, girdi]
  );
  const uyari = dogrulukUyarisi(girdi, soru);

  // Her puan türünde: kaç program yetiyor, kaçı sınırda.
  const yetenler = useMemo(() => {
    if (!veri || !sonuc) return null;
    const say = { SAY: { yeter: 0, sinir: 0, toplam: 0 }, SÖZ: { yeter: 0, sinir: 0, toplam: 0 }, EA: { yeter: 0, sinir: 0, toplam: 0 } };
    for (const p of veri.lisansProgramlari) {
      if (p.puanTuru === "DİL" || p.guncel.tabanPuan == null) continue;
      const s = say[p.puanTuru];
      s.toplam++;
      const fark = sonuc.puanlar[p.puanTuru] - p.guncel.tabanPuan;
      if (fark >= 0) s.yeter++;
      if (fark >= 0 && fark < SINIR_PAYI) s.sinir++;
    }
    return say;
  }, [veri, sonuc]);

  // Geçerli bir hesap olunca diğer sayfalar kullansın diye sakla.
  useEffect(() => {
    if (sonuc && girildi && !uyari) sonPuanYaz(sonuc.puanlar);
  }, [sonuc, girildi, uyari]);

  if (yukleniyor) return <Yukleniyor />;
  if (hata || !katsayilar || !sonuc) return <Hata mesaj={hata ?? "Veri yok"} />;

  function alan(ad: SayiAlan, deger: string) {
    setForm((f) => ({ ...f, [ad]: deger }));
  }

  return (
    <>
      <SayfaBaslik no="01" etiket="Puan hesaplama" baslik="DGS puanını hesapla">
        Doğru ve yanlış sayını gir; üç puan türü için de <strong>tahmini</strong> puanın
        sen yazdıkça hesaplanır. 4 yanlış 1 doğruyu götürür.
      </SayfaBaslik>

      <div className="hesap-duzen">
        <form className="hesap-form" onSubmit={(e) => e.preventDefault()}>
          <Bolum
            baslik="Sözel"
            soruSayisi={soru?.sozel ?? 60}
            dogru={form.sozelDogru}
            yanlis={form.sozelYanlis}
            net={sonuc.sozelNet}
            onDogru={(v) => alan("sozelDogru", v)}
            onYanlis={(v) => alan("sozelYanlis", v)}
          />
          <Bolum
            baslik="Sayısal"
            soruSayisi={soru?.sayisal ?? 60}
            dogru={form.sayisalDogru}
            yanlis={form.sayisalYanlis}
            net={sonuc.sayisalNet}
            onDogru={(v) => alan("sayisalDogru", v)}
            onYanlis={(v) => alan("sayisalYanlis", v)}
          />

          <fieldset>
            <legend>Ön lisans AGNO · isteğe bağlı</legend>
            <label>
              AGNO
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min={0}
                placeholder={agnoOlcek === "dortluk" ? "örn. 3,20" : "örn. 82"}
                value={form.agno}
                onChange={(e) => alan("agno", e.target.value)}
              />
            </label>
            <label>
              Ölçek
              <select
                value={agnoOlcek}
                onChange={(e) => setAgnoOlcek(e.target.value as "dortluk" | "yuzluk")}
              >
                <option value="dortluk">4'lük</option>
                <option value="yuzluk">100'lük</option>
              </select>
            </label>
          </fieldset>
        </form>

        <section className="sonuc" aria-live="polite">
          <p className="etiket-mono">Tahmini puanların</p>
          {uyari ? (
            <div className="durum hata-kutu">{uyari}</div>
          ) : !girildi ? (
            <p className="bos-sonuc">Doğru sayılarını girince puanların burada belirir.</p>
          ) : (
            <>
              <div className="puan-izgara">
                {TURLER.map((pt) => {
                  const y = yetenler?.[pt];
                  return (
                    <div key={pt} className="puan-kutu">
                      <span className="puan-tur etiket-mono">{tamAd[pt]}</span>
                      <span className="puan-deger">{sonuc.puanlar[pt].toFixed(2)}</span>
                      {sonuc.obp != null && (
                        <span className="puan-alt">
                          ÖBP ile {sonuc.yerlestirmePuanlari[pt].toFixed(2)}
                        </span>
                      )}
                      {y && (
                        <>
                          <span className="puan-cubuk" aria-hidden="true">
                            <span style={{ transform: `scaleX(${y.toplam ? y.yeter / y.toplam : 0})` }} />
                          </span>
                          <span className="puan-alt">
                            <strong>{y.yeter.toLocaleString("tr")}</strong> /{" "}
                            {y.toplam.toLocaleString("tr")} programa yetiyor
                            {y.sinir > 0 && ` · ${y.sinir} sınırda`}
                          </span>
                          <Link
                            className="puan-git"
                            to={`/bolum-bul?puan=${sonuc.puanlar[pt].toFixed(2)}&tur=${encodeURIComponent(pt)}`}
                          >
                            {tamAd[pt]} bölümleri gör →
                          </Link>
                        </>
                      )}
                    </div>
                  );
                })}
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
            </>
          )}
        </section>
      </div>

      <div className="not-kutu">
        <strong>Neden tahmini?</strong> ÖSYM gerçek puanı, o yıl sınava giren <em>tüm</em>{" "}
        adayların ortalama ve standart sapmasına göre hesaplar; bu değerler sınavdan önce
        bilinemez. Bu araç {katsayilar.yil} aday dağılımından kalibre edilmiş katsayılar
        kullanır, gerçek puanınla farklı olabilir. Puanın tarayıcında saklanır; Bölüm Bul ve
        Tercih Listem onu otomatik kullanır.
      </div>
    </>
  );
}

function Bolum(props: {
  baslik: string;
  soruSayisi: number;
  dogru: string;
  yanlis: string;
  net: number;
  onDogru: (v: string) => void;
  onYanlis: (v: string) => void;
}) {
  const { baslik, soruSayisi, dogru, yanlis, net, onDogru, onYanlis } = props;
  const bos = Math.max(0, soruSayisi - (Number(dogru) || 0) - (Number(yanlis) || 0));
  return (
    <fieldset>
      <legend>
        {baslik} · {soruSayisi} soru
      </legend>
      <label>
        Doğru
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={soruSayisi}
          value={dogru}
          onChange={(e) => onDogru(e.target.value)}
        />
      </label>
      <label>
        Yanlış
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={soruSayisi}
          value={yanlis}
          onChange={(e) => onYanlis(e.target.value)}
        />
      </label>
      <div className="net-satir">
        <span className="net-cubuk" aria-hidden="true">
          <span style={{ transform: `scaleX(${Math.min(1, net / soruSayisi)})` }} />
        </span>
        <span className="etiket-mono">
          Net <strong>{net.toFixed(2)}</strong> · boş {bos}
        </span>
      </div>
    </fieldset>
  );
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
