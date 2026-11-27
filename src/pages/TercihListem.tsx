import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useVeri } from "@/lib/useVeri";
import { useTercihler } from "@/lib/tercih";
import { universite } from "@/lib/data";
import { Hata, Yukleniyor } from "@/components/Durum";
import type { LisansProgram, VeriSeti } from "@/types";

const puanTuruEtiket: Record<string, string> = {
  SAY: "Sayısal",
  "SÖZ": "Sözel",
  EA: "Eşit Ağırlık",
  "DİL": "Dil",
};

export default function TercihListem() {
  const { veri, yukleniyor, hata } = useVeri();
  const { kodlar, cikar, tasi, temizle } = useTercihler();
  const [kopyalandi, setKopyalandi] = useState(false);
  const [puan, setPuan] = useState("");
  const [temizleOnay, setTemizleOnay] = useState(false);

  const programlar = useMemo(() => {
    if (!veri) return [];
    const m = new Map(veri.lisansProgramlari.map((p) => [p.kod, p]));
    return kodlar.map((k) => m.get(k)).filter((p): p is LisansProgram => Boolean(p));
  }, [veri, kodlar]);

  if (yukleniyor) return <Yukleniyor />;
  if (hata || !veri) return <Hata mesaj={hata ?? "Veri yok"} />;

  const p = puan === "" ? null : Number(puan);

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
      setKopyalandi(true);
      setTimeout(() => setKopyalandi(false), 2000);
    } catch {
      /* pano izni yok */
    }
  }

  return (
    <>
      <h1>Tercih Listem</h1>
      <p className="aciklama">
        Beğendiğin programları buraya ekle, sırala ve karşılaştır. Liste
        tarayıcında saklanır (sunucuya gönderilmez). Bu <strong>resmî tercih
        değildir</strong>; tercihleri ÖSYM'nin sistemine kendin girmelisin.
      </p>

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
                step="0.01"
                placeholder="örn. 280"
                value={puan}
                onChange={(e) => setPuan(e.target.value)}
              />
            </label>
            <button className="baglanti-buton" onClick={kopyala}>
              {kopyalandi ? "Kopyalandı ✓" : "Listeyi metin olarak kopyala"}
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

          <p className="sonuc-sayisi">{programlar.length} program</p>

          <div className="tercih-tablo-sar">
            <table className="tercih-tablo">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Program</th>
                  <th>Üniversite</th>
                  <th>Tür</th>
                  <th>Taban '25</th>
                  {p != null && <th>Durum</th>}
                  <th></th>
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
                    puan={p}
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
  onYukari,
  onAsagi,
  onCikar,
}: {
  program: LisansProgram;
  veri: VeriSeti;
  sira: number;
  toplam: number;
  puan: number | null;
  onYukari: () => void;
  onAsagi: () => void;
  onCikar: () => void;
}) {
  const u = universite(veri, program.universiteId);
  const taban = program.guncel.tabanPuan;
  let durum: { sinif: string; metin: string } | null = null;
  if (puan != null && taban != null) {
    durum =
      puan >= taban
        ? { sinif: "olur", metin: `+${(puan - taban).toFixed(1)}` }
        : { sinif: "olmaz", metin: `${(puan - taban).toFixed(1)}` };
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
          {u ? `${u.sehir || "—"} · ${u.tur}` : ""}
        </span>
      </td>
      <td>
        {program.ogretimTuru}
        <br />
        <span className="alt-bilgi">{puanTuruEtiket[program.puanTuru] ?? program.puanTuru}</span>
      </td>
      <td>{taban != null ? taban.toFixed(2) : "—"}</td>
      {puan != null && (
        <td>
          {durum ? (
            <span className={`rozet ${durum.sinif}`}>{durum.metin}</span>
          ) : (
            "—"
          )}
        </td>
      )}
      <td className="tercih-islem">
        <button onClick={onYukari} disabled={sira === 0} aria-label="Yukarı">
          ▲
        </button>
        <button onClick={onAsagi} disabled={sira === toplam - 1} aria-label="Aşağı">
          ▼
        </button>
        <button onClick={onCikar} aria-label="Çıkar" className="sil">
          ✕
        </button>
      </td>
    </tr>
  );
}
