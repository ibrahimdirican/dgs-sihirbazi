import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useVeri } from "@/lib/useVeri";
import { useTercihler } from "@/lib/tercih";
import { universite } from "@/lib/data";
import { Hata, Yukleniyor } from "@/components/Durum";
import type { LisansProgram, VeriSeti } from "@/types";
import SayfaBaslik from "@/components/SayfaBaslik";
import { universiteSehri } from "@/lib/sehirKonum";
import { VERI_YILI } from "@/lib/seo";
import { durumEtiket, puanDurumu, sonPuanOku, turunPuani, type PuanDurumu } from "@/lib/sonPuan";

const puanTuruEtiket: Record<string, string> = {
  SAY: "Sayısal",
  "SÖZ": "Sözel",
  EA: "Eşit Ağırlık",
  "DİL": "Dil",
};

export default function TercihListem() {
  const { veri, yukleniyor, hata } = useVeri();
  const { kodlar, cikar, tasi, temizle } = useTercihler();
  const [kopya, setKopya] = useState<"" | "tamam" | "hata">("");
  const [puan, setPuan] = useState("");
  const [temizleOnay, setTemizleOnay] = useState(false);
  const kayitli = useMemo(sonPuanOku, []);

  const programlar = useMemo(() => {
    if (!veri) return [];
    const m = new Map(veri.lisansProgramlari.map((p) => [p.kod, p]));
    return kodlar.map((k) => m.get(k)).filter((p): p is LisansProgram => Boolean(p));
  }, [veri, kodlar]);

  if (yukleniyor) return <Yukleniyor />;
  if (hata || !veri) return <Hata mesaj={hata ?? "Veri yok"} />;

  // Yeni yılın verisinde olmayan, eskiden eklenmiş kodlar.
  const eksikler = kodlar.filter((k) => !programlar.some((pr) => pr.kod === k));

  const elle = puan === "" ? null : Number(puan);
  const satirPuani = (pr: LisansProgram) => elle ?? turunPuani(kayitli, pr.puanTuru);
  const p = elle ?? (kayitli ? 0 : null); // sadece "Durum" sütunu gösterilsin mi
  const ozet: Record<PuanDurumu, number> = { rahat: 0, sinirda: 0, yetmiyor: 0 };
  for (const pr of programlar) {
    const d = puanDurumu(satirPuani(pr), pr.guncel.tabanPuan);
    if (d) ozet[d]++;
  }

  const metin = programlar
    .map((pr, i) => {
      const u = universite(veri, pr.universiteId);
      const t = pr.guncel.tabanPuan != null ? pr.guncel.tabanPuan.toFixed(2) : "—";
      return `${i + 1}. ${pr.kod}  ${pr.ad} — ${u?.ad ?? pr.universiteId} (${pr.ogretimTuru}, ${pr.puanTuru}, taban ${t})`;
    })
    .join("\n");

  async function kopyala() {
    try {
      await navigator.clipboard.writeText(metin);
      setKopya("tamam");
      setTimeout(() => setKopya(""), 2000);
    } catch {
      setKopya("hata"); // pano izni yok: metin aşağıda elle seçilebilir
    }
  }

  return (
    <>
      <SayfaBaslik yol="/tercih-listem" no="05" etiket="Tercih listem" baslik="Tercih listen">
        Beğendiğin programları sırala ve puanınla karşılaştır. Liste tarayıcında saklanır,
        sunucuya gönderilmez. Bu <strong>resmî tercih değildir</strong>; tercihleri ÖSYM
        sistemine kendin girmelisin.
      </SayfaBaslik>

      {eksikler.length > 0 && (
        <div className="not-kutu">
          Listendeki {eksikler.length} program {VERI_YILI} verisinde yok (kod: {eksikler.join(", ")}
          ). ÖSYM bu programları açmamış ya da kodlarını değiştirmiş olabilir.{" "}
          <button className="baglanti-buton" onClick={() => eksikler.forEach(cikar)}>
            Listemden çıkar
          </button>
        </div>
      )}

      {programlar.length === 0 ? (
        <div className="durum bos-sonuc">
          Listen boş. <Link to="/bolum-bul">Bölüm Bul</Link> veya{" "}
          <Link to="/programlar">Programlar</Link> sayfalarından ★ ile ekle.
        </div>
      ) : (
        <>
          <div className="filtre-form" style={{ gap: 12 }}>
            <label>
              DGS puanın (karşılaştırma için)
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                placeholder={kayitli ? "kayıtlı puan" : "örn. 280"}
                value={puan}
                onChange={(e) => setPuan(e.target.value)}
              />
            </label>
            <button className="baglanti-buton" onClick={kopyala}>
              {kopya === "tamam" ? "Kopyalandı ✓" : "Listeyi metin olarak kopyala"}
            </button>
            {temizleOnay ? (
              <span className="temizle-onay">
                Tüm liste silinsin mi?{" "}
                <button
                  className="baglanti-buton tehlike"
                  onClick={() => {
                    temizle();
                    setTemizleOnay(false);
                  }}
                >
                  Evet, sil
                </button>{" "}
                <button className="baglanti-buton" onClick={() => setTemizleOnay(false)}>
                  Vazgeç
                </button>
              </span>
            ) : (
              <button className="baglanti-buton" onClick={() => setTemizleOnay(true)}>
                Listeyi temizle
              </button>
            )}
          </div>

          <div role="status">
            {kopya === "tamam" && <span className="gorunmez">Liste kopyalandı</span>}
            {kopya === "hata" && (
              <div className="not-kutu">
                Tarayıcı kopyalamaya izin vermedi. Aşağıdaki metni seçip kendin kopyalayabilirsin:
                <pre style={{ whiteSpace: "pre-wrap", userSelect: "all" }}>{metin}</pre>
              </div>
            )}
          </div>

          {p != null ? (
            <dl className="tercih-ozet">
              <div>
                <dt>Program</dt>
                <dd>{programlar.length}</dd>
              </div>
              {(["rahat", "sinirda", "yetmiyor"] as const).map((d) => (
                <div key={d} className={d}>
                  <dt>{durumEtiket[d]}</dt>
                  <dd>{ozet[d]}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="sonuc-sayisi">
              {programlar.length} program · karşılaştırmak için puanını gir ya da{" "}
              <Link to="/puan-hesaplama">hesapla</Link>
            </p>
          )}
          {p != null && ozet.rahat === 0 && programlar.length > 0 && (
            <p className="sonuc-sayisi">
              Listende puanının rahatça yettiği bir program yok; ÖSYM tercihlerinde garanti
              olarak birkaç rahat seçenek eklemek iyi olur.
            </p>
          )}

          <div className="tercih-tablo-sar">
            <table className="tercih-tablo">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Program</th>
                  <th>Üniversite</th>
                  <th>Tür</th>
                  <th>Taban '{String(VERI_YILI).slice(2)}</th>
                  {p != null && <th>Durum</th>}
                  <th>
                    <span className="gorunmez">İşlemler</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {programlar.map((pr, i) => (
                  <Satir
                    key={pr.kod}
                    program={pr}
                    veri={veri}
                    sira={i}
                    toplam={programlar.length}
                    puan={satirPuani(pr)}
                    durumSutunu={p != null}
                    onYukari={() => tasi(pr.kod, -1)}
                    onAsagi={() => tasi(pr.kod, 1)}
                    onCikar={() => cikar(pr.kod)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

function Satir({
  program,
  veri,
  sira,
  toplam,
  puan,
  durumSutunu,
  onYukari,
  onAsagi,
  onCikar,
}: {
  program: LisansProgram;
  veri: VeriSeti;
  sira: number;
  toplam: number;
  puan: number | null;
  durumSutunu: boolean;
  onYukari: () => void;
  onAsagi: () => void;
  onCikar: () => void;
}) {
  const u = universite(veri, program.universiteId);
  const taban = program.guncel.tabanPuan;
  const d = puanDurumu(puan, taban);
  let durum: { sinif: string; metin: string } | null = null;
  if (d && puan != null && taban != null) {
    const fark = (puan - taban).toFixed(1);
    durum = {
      sinif: d === "rahat" ? "olur" : d === "sinirda" ? "sinirda" : "olmaz",
      metin: d === "yetmiyor" ? fark : `+${fark}`,
    };
  }

  return (
    <tr>
      <td>{sira + 1}</td>
      <td>
        <strong>{program.ad}</strong>
        <br />
        <span className="alt-bilgi">
          {program.fakulte} · {program.kod}
        </span>
      </td>
      <td>
        {u?.ad ?? program.universiteId}
        <br />
        <span className="alt-bilgi">
          {u ? `${universiteSehri(u) ?? "—"} · ${u.tur}` : ""}
        </span>
      </td>
      <td>
        {program.ogretimTuru}
        <br />
        <span className="alt-bilgi">{puanTuruEtiket[program.puanTuru] ?? program.puanTuru}</span>
      </td>
      <td>{taban != null ? taban.toFixed(2) : "—"}</td>
      {durumSutunu && (
        <td>
          {durum ? (
            <span className={`rozet ${durum.sinif}`}>{durum.metin}</span>
          ) : (
            "—"
          )}
        </td>
      )}
      <td className="tercih-islem">
        <button onClick={onYukari} disabled={sira === 0} aria-label={`Yukarı taşı: ${program.ad}`}>
          ▲
        </button>
        <button onClick={onAsagi} disabled={sira === toplam - 1} aria-label={`Aşağı taşı: ${program.ad}`}>
          ▼
        </button>
        <button onClick={onCikar} aria-label={`Listeden çıkar: ${program.ad}`} className="sil">
          ✕
        </button>
      </td>
    </tr>
  );
}
