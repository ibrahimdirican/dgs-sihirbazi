import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useVeri } from "@/lib/useVeri";
import { VERI_YILI, uniKisaAd, useSayfaMeta } from "@/lib/seo";
import Bulunamadi from "@/pages/Bulunamadi";
import { universite, universiteProgramlari } from "@/lib/data";
import { BosSonuc, Hata, Yukleniyor } from "@/components/Durum";
import ProgramKarti from "@/components/ProgramKarti";
import { universiteSehri } from "@/lib/sehirKonum";
import DolulukCubugu from "@/components/Doluluk";
import type { LisansProgram, VeriSeti } from "@/types";

export default function UniversiteDetay() {
  const { id = "" } = useParams();
  const { veri, yukleniyor, hata } = useVeri();
  const [ara, setAra] = useState("");

  if (yukleniyor) return <Yukleniyor />;
  if (hata || !veri) return <Hata mesaj={hata ?? "Veri yok"} />;

  const uni = universite(veri, id);
  if (!uni) {
    return (
      <Bulunamadi
        baslik="Üniversite bulunamadı"
        mesaj={`"${id}" koduyla bir üniversite bulunamadı.`}
        geri={{ yol: "/programlar", ad: "Programlara dön" }}
      />
    );
  }

  return <Icerik veri={veri} universiteId={id} ara={ara} setAra={setAra} />;
}

function Icerik({
  veri,
  universiteId,
  ara,
  setAra,
}: {
  veri: VeriSeti;
  universiteId: string;
  ara: string;
  setAra: (s: string) => void;
}) {
  const uni = universite(veri, universiteId)!;
  const tumProgramlar = useMemo(
    () => universiteProgramlari(veri, universiteId),
    [veri, universiteId]
  );

  const ozet = useMemo(() => {
    let kontenjan = 0;
    let yerlesen = 0;
    let tabanToplam = 0;
    let tabanSayi = 0;
    for (const p of tumProgramlar) {
      kontenjan += p.guncel.kontenjan;
      yerlesen += p.guncel.yerlesen ?? 0;
      if (p.guncel.tabanPuan != null) {
        tabanToplam += p.guncel.tabanPuan;
        tabanSayi++;
      }
    }
    return {
      kontenjan,
      yerlesen,
      ortalamaTaban: tabanSayi > 0 ? tabanToplam / tabanSayi : null,
    };
  }, [tumProgramlar]);

  const kisaAd = uniKisaAd(uni.ad);
  useSayfaMeta({
    baslik: `${kisaAd} DGS Taban Puanları ${VERI_YILI}`,
    aciklama: `${kisaAd} DGS ile ${tumProgramlar.length} lisans programına öğrenci alıyor. ${VERI_YILI} taban puanları, ${ozet.kontenjan.toLocaleString("tr")} kişilik kontenjan ve yerleşen sayıları bölüm bölüm.`,
    ust: { ad: "Programlar", yol: "/programlar" },
  });

  const q = ara.trim().toLocaleLowerCase("tr");
  const programlar = useMemo(() => {
    const liste = q
      ? tumProgramlar.filter((p) =>
          `${p.ad} ${p.fakulte} ${p.kod}`.toLocaleLowerCase("tr").includes(q)
        )
      : tumProgramlar;
    return [...liste].sort(
      (a, b) =>
        a.fakulte.localeCompare(b.fakulte, "tr") || a.ad.localeCompare(b.ad, "tr")
    );
  }, [tumProgramlar, q]);

  const gruplar = useMemo(() => {
    const m = new Map<string, LisansProgram[]>();
    for (const p of programlar) {
      const arr = m.get(p.fakulte) ?? [];
      arr.push(p);
      m.set(p.fakulte, arr);
    }
    return [...m.entries()];
  }, [programlar]);

  return (
    <>
      <p>
        <Link to="/programlar">← Programlar</Link>
      </p>

      <p className="etiket-mono vurgu">Üniversite</p>
      <h1>{uni.ad}</h1>
      <p className="aciklama">
        {universiteSehri(uni) ?? "—"} · {uni.tur} · DGS ile öğrenci alan{" "}
        <strong>{tumProgramlar.length}</strong> program
      </p>

      <dl className="istatistik">
        <div>
          <dt>Program sayısı</dt>
          <dd>{tumProgramlar.length}</dd>
        </div>
        <div>
          <dt>Toplam kontenjan</dt>
          <dd>{ozet.kontenjan.toLocaleString("tr")}</dd>
        </div>
        <div>
          <dt>Toplam yerleşen</dt>
          <dd>{ozet.yerlesen.toLocaleString("tr")}</dd>
        </div>
        <div>
          <dt>Ortalama taban puan</dt>
          <dd>{ozet.ortalamaTaban != null ? ozet.ortalamaTaban.toFixed(2) : "—"}</dd>
        </div>
      </dl>

      <DolulukCubugu kontenjan={ozet.kontenjan} yerlesen={ozet.yerlesen} />

      <form className="filtre-form" onSubmit={(e) => e.preventDefault()}>
        <label className="genis">
          Bu üniversitede ara
          <input
            type="search"
            placeholder="örn. bilgisayar, mühendislik fakültesi, 108410336"
            value={ara}
            onChange={(e) => setAra(e.target.value)}
          />
        </label>
      </form>

      {programlar.length === 0 ? (
        <BosSonuc mesaj="Eşleşen program yok." />
      ) : (
        <>
          <p className="sonuc-sayisi">
            {programlar.length.toLocaleString("tr")} program
            {q ? ` (${tumProgramlar.length} içinden filtrelendi)` : ""}
          </p>
          <div className="grup-liste">
            {gruplar.map(([fakulte, liste]) => (
              <section key={fakulte} className="grup">
                <h2>{fakulte}</h2>
                <div className="kart-liste">
                  {liste.map((p) => (
                    <ProgramKarti key={p.kod} program={p} veri={veri} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
