import { useMemo, useState } from "react";
import { useVeri } from "@/lib/useVeri";
import { alanKodunaProgramlar } from "@/lib/data";
import { BosSonuc, Hata, Yukleniyor } from "@/components/Durum";
import ProgramKarti from "@/components/ProgramKarti";
import type { VeriSeti } from "@/types";

type Yon = "onlisanstan" | "lisanstan";

const puanTuruEtiket: Record<string, string> = {
  SAY: "Sayısal",
  "SÖZ": "Sözel",
  EA: "Eşit Ağırlık",
  "DİL": "Dil",
};

export default function GecisTablosu() {
  const { veri, yukleniyor, hata } = useVeri();
  const [yon, setYon] = useState<Yon>("onlisanstan");
  const [alanId, setAlanId] = useState("");
  const [lisansKodu, setLisansKodu] = useState("");

  if (yukleniyor) return <Yukleniyor />;
  if (hata || !veri) return <Hata mesaj={hata ?? "Veri yok"} />;

  return (
    <>
      <h1>Ön Lisans → Lisans Geçiş Tablosu</h1>
      <p className="aciklama">
        ÖSYM DGS Kılavuzu Tablo-2: bir ön lisans alanından dikey geçişle hangi
        lisans programlarına gidebileceğini (veya tersini) gör.
      </p>
      <div className="not-kutu">
        <strong>Beta:</strong> Bu tablo ÖSYM Tablo-2 PDF'inden otomatik
        çıkarılır ve nadiren komşu satırlar karışabilir. Ayrıca yalnızca ana
        (örgün) bölüm işlenmiştir; açıköğretim programları için ayrı Tablo-2
        listesi henüz dahil değildir. Kesin liste için{" "}
        <a href="https://www.osym.gov.tr" target="_blank" rel="noreferrer">
          ÖSYM DGS kılavuzu
        </a>
        .
      </div>

      <div className="segment">
        <button
          className={yon === "onlisanstan" ? "aktif" : undefined}
          onClick={() => setYon("onlisanstan")}
        >
          Ön lisans alanından
        </button>
        <button
          className={yon === "lisanstan" ? "aktif" : undefined}
          onClick={() => setYon("lisanstan")}
        >
          Lisans alanından
        </button>
      </div>

      {yon === "onlisanstan" ? (
        <OnlisanstanGorunum
          veri={veri}
          alanId={alanId}
          setAlanId={setAlanId}
        />
      ) : (
        <LisanstanGorunum
          veri={veri}
          lisansKodu={lisansKodu}
          setLisansKodu={setLisansKodu}
          onAlanSec={(id) => {
            setYon("onlisanstan");
            setAlanId(id);
          }}
        />
      )}
    </>
  );
}

function OnlisanstanGorunum({
  veri,
  alanId,
  setAlanId,
}: {
  veri: VeriSeti;
  alanId: string;
  setAlanId: (s: string) => void;
}) {
  const hedefKodlari = alanId ? veri.gecisler[alanId] ?? [] : [];
  const hedefler = useMemo(
    () =>
      hedefKodlari
        .map((k) => veri.lisansAlanlari.find((a) => a.kod === k))
        .filter((a): a is NonNullable<typeof a> => Boolean(a))
        .sort((a, b) => a.ad.localeCompare(b.ad, "tr")),
    [veri, hedefKodlari.join(",")]
  );

  return (
    <>
      <form className="filtre-form" onSubmit={(e) => e.preventDefault()}>
        <label className="genis">
          Ön lisans alanın
          <select value={alanId} onChange={(e) => setAlanId(e.target.value)}>
            <option value="">Seç… ({veri.onlisansAlanlari.length} alan)</option>
            {veri.onlisansAlanlari.map((a) => (
              <option key={a.id} value={a.id}>
                {a.ad}
              </option>
            ))}
          </select>
        </label>
      </form>

      {!alanId ? (
        <BosSonuc mesaj="Bir ön lisans alanı seç." />
      ) : hedefler.length === 0 ? (
        <BosSonuc mesaj="Bu alan için Tablo-2 eşleşmesi bulunamadı." />
      ) : (
        <>
          <p className="sonuc-sayisi">
            {hedefler.length} lisans programına dikey geçiş yapabilirsin
          </p>
          <div className="kart-liste">
            {hedefler.map((h) => (
              <LisansAlanKarti key={h.kod} veri={veri} kod={h.kod} ad={h.ad} puanTuru={h.puanTuru} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

function LisansAlanKarti({
  veri,
  kod,
  ad,
  puanTuru,
}: {
  veri: VeriSeti;
  kod: string;
  ad: string;
  puanTuru: string | null;
}) {
  const [acik, setAcik] = useState(false);
  const programlar = acik
    ? alanKodunaProgramlar(veri, kod).sort(
        (a, b) => (b.guncel.tabanPuan ?? 0) - (a.guncel.tabanPuan ?? 0)
      )
    : [];
  const sayi = alanKodunaProgramlar(veri, kod).length;

  return (
    <article className="kart">
      <div className="kart-bas">
        <div>
          <h3>{ad}</h3>
          <p className="alt-bilgi">
            {puanTuru ? `${puanTuruEtiket[puanTuru] ?? puanTuru} · ` : ""}
            {sayi} üniversitede DGS ile açık
          </p>
        </div>
      </div>
      <button className="baglanti-buton" onClick={() => setAcik((a) => !a)}>
        {acik ? "Üniversiteleri gizle" : "Bu programı hangi üniversiteler veriyor?"}
      </button>
      {acik &&
        (programlar.length === 0 ? (
          <p className="alt-bilgi">
            2025 yerleştirme verisinde bu alanda program yok (yeni açılmış olabilir).
          </p>
        ) : (
          <div className="kart-liste" style={{ marginTop: 12 }}>
            {programlar.map((p) => (
              <ProgramKarti key={p.kod} program={p} veri={veri} />
            ))}
          </div>
        ))}
    </article>
  );
}

function LisanstanGorunum({
  veri,
  lisansKodu,
  setLisansKodu,
  onAlanSec,
}: {
  veri: VeriSeti;
  lisansKodu: string;
  setLisansKodu: (s: string) => void;
  onAlanSec: (id: string) => void;
}) {
  const alanlar = useMemo(() => {
    if (!lisansKodu) return [];
    return (veri.tersGecis[lisansKodu] ?? [])
      .map((id) => veri.onlisansAlanlari.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a))
      .sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
  }, [veri, lisansKodu]);

  return (
    <>
      <form className="filtre-form" onSubmit={(e) => e.preventDefault()}>
        <label className="genis">
          Lisans alanı
          <select
            value={lisansKodu}
            onChange={(e) => setLisansKodu(e.target.value)}
          >
            <option value="">Seç… ({veri.lisansAlanlari.length} alan)</option>
            {veri.lisansAlanlari
              .slice()
              .sort((a, b) => a.ad.localeCompare(b.ad, "tr"))
              .map((a) => (
                <option key={a.kod} value={a.kod}>
                  {a.ad}
                </option>
              ))}
          </select>
        </label>
      </form>

      {!lisansKodu ? (
        <BosSonuc mesaj="Bir lisans alanı seç." />
      ) : alanlar.length === 0 ? (
        <BosSonuc mesaj="Bu programa geçiş yapılan ön lisans alanı bulunamadı." />
      ) : (
        <>
          <p className="sonuc-sayisi">
            Bu programa {alanlar.length} ön lisans alanından dikey geçilebilir
          </p>
          <ul className="alan-liste">
            {alanlar.map((a) => (
              <li key={a.id}>
                <button
                  className="baglanti-buton"
                  onClick={() => onAlanSec(a.id)}
                >
                  {a.ad} →
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
