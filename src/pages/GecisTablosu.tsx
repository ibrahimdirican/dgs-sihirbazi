import { useMemo, useState } from "react";
import { useAdresFiltre } from "@/lib/useAdresFiltre";
import { useVeri } from "@/lib/useVeri";
import { alanKodunaProgramlar } from "@/lib/data";
import { BosSonuc, Hata, Yukleniyor } from "@/components/Durum";
import ProgramKarti from "@/components/ProgramKarti";
import SayfaBaslik from "@/components/SayfaBaslik";
import AramaliSecim from "@/components/AramaliSecim";
import { VERI_YILI } from "@/lib/seo";
import type { VeriSeti } from "@/types";

const FILTRELER = ["yon", "alan", "lisans"] as const;

const puanTuruEtiket: Record<string, string> = {
  SAY: "Sayısal",
  "SÖZ": "Sözel",
  EA: "Eşit Ağırlık",
  "DİL": "Dil",
};

export default function GecisTablosu() {
  const { veri, yukleniyor, hata } = useVeri();
  const [filtre, degistir] = useAdresFiltre(FILTRELER);
  const { alan: alanId, lisans: lisansKodu } = filtre;
  const yon = filtre.yon === "lisanstan" ? "lisanstan" : "onlisanstan";

  if (yukleniyor) return <Yukleniyor />;
  if (hata || !veri) return <Hata mesaj={hata ?? "Veri yok"} />;

  return (
    <>
      <SayfaBaslik yol="/gecis-tablosu" no="04" etiket="Geçiş tablosu" baslik="Ön lisanstan lisansa geçiş">
        ÖSYM DGS Kılavuzu Tablo-2: ön lisans alanının adını yaz, dikey geçişle gidebileceğin
        lisans programlarını gör (ya da tersini).
      </SayfaBaslik>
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

      <div className="segment" role="group" aria-label="Arama yönü">
        <button
          type="button"
          className={yon === "onlisanstan" ? "aktif" : undefined}
          aria-pressed={yon === "onlisanstan"}
          onClick={() => degistir({ yon: "" })}
        >
          Ön lisans alanından
        </button>
        <button
          type="button"
          className={yon === "lisanstan" ? "aktif" : undefined}
          aria-pressed={yon === "lisanstan"}
          onClick={() => degistir({ yon: "lisanstan" })}
        >
          Lisans alanından
        </button>
      </div>

      {yon === "onlisanstan" ? (
        <OnlisanstanGorunum
          veri={veri}
          alanId={alanId}
          setAlanId={(alan) => degistir({ alan })}
        />
      ) : (
        <LisanstanGorunum
          veri={veri}
          lisansKodu={lisansKodu}
          setLisansKodu={(lisans) => degistir({ lisans })}
          onAlanSec={(id) => degistir({ yon: "", alan: id })}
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
  const onlisansSecenek = useMemo(
    () => veri.onlisansAlanlari.map((a) => ({ deger: a.id, ad: a.ad })),
    [veri]
  );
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
      <div className="filtre-form">
        <AramaliSecim
          etiket="Ön lisans alanın"
          yerTutucu="örn. bilgisayar programcılığı"
          secenekler={onlisansSecenek}
          secili={alanId}
          onSec={setAlanId}
        />
      </div>

      {!alanId ? (
        <BosSonuc mesaj="Bir ön lisans alanı seç." />
      ) : hedefler.length === 0 ? (
        <BosSonuc mesaj="Bu alan için Tablo-2 eşleşmesi bulunamadı." />
      ) : (
        <>
          <p className="sonuc-sayisi">
            {hedefler.length} lisans programına dikey geçiş yapabilirsin
          </p>
          <h2 className="gorunmez">Geçilebilen lisans programları</h2>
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
      <button
        type="button"
        className="baglanti-buton"
        aria-expanded={acik}
        onClick={() => setAcik((a) => !a)}
      >
        {acik ? "Üniversiteleri gizle" : "Bu programı hangi üniversiteler veriyor?"}
      </button>
      {acik &&
        (programlar.length === 0 ? (
          <p className="alt-bilgi">
            {VERI_YILI} yerleştirme verisinde bu alanda program yok (yeni açılmış olabilir).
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
  const lisansSecenek = useMemo(
    () =>
      veri.lisansAlanlari
        .map((a) => ({ deger: a.kod, ad: a.ad }))
        .sort((a, b) => a.ad.localeCompare(b.ad, "tr")),
    [veri]
  );
  const alanlar = useMemo(() => {
    if (!lisansKodu) return [];
    return (veri.tersGecis[lisansKodu] ?? [])
      .map((id) => veri.onlisansAlanlari.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a))
      .sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
  }, [veri, lisansKodu]);

  return (
    <>
      <div className="filtre-form">
        <AramaliSecim
          etiket="Lisans alanı"
          yerTutucu="örn. yazılım mühendisliği"
          secenekler={lisansSecenek}
          secili={lisansKodu}
          onSec={setLisansKodu}
        />
      </div>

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
