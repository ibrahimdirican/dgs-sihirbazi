import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SAYFA_META, VERI_YILI, useSayfaMeta } from "@/lib/seo";
import { useUniversiteler, useVeri } from "@/lib/useVeri";
import { sehirNoktalari } from "@/lib/sehirKonum";
import SehirPaneli from "@/components/SehirPaneli";

// three.js ilk yükü şişirmesin diye ayrı parça olarak yüklenir.
// Yüklenemezse (ağ, eski tarayıcı) sayfa çökmez; sadece küre görünmez.
const Kure = lazy(() =>
  import("@/components/Kure").catch(() => ({
    default: (() => null) as unknown as typeof import("@/components/Kure").default,
  }))
);

const araclar = [
  {
    to: "/puan-hesaplama",
    baslik: "Puan hesaplama",
    metin: "Doğru ve yanlış sayından tahmini SAY, SÖZ ve EA puanın.",
  },
  {
    to: "/bolum-bul",
    baslik: "Puanına göre bölüm bul",
    metin: "Puanını ve ön lisans alanını gir, taban puanını geçtiğin programları gör.",
  },
  {
    to: "/programlar",
    baslik: "Üniversite ve program arama",
    metin: "Hangi üniversite hangi bölüme DGS ile öğrenci alıyor; taban puan, kontenjan, koşullar.",
  },
  {
    to: "/gecis-tablosu",
    baslik: "Ön lisans → lisans geçiş tablosu",
    metin: "ÖSYM Tablo-2: ön lisans alanından geçebileceğin lisans programları.",
  },
  {
    to: "/tercih-listem",
    baslik: "Tercih listem",
    metin: "Programları ekle, sırala, puanınla karşılaştır. Tarayıcında saklanır.",
  },
  {
    to: "/blog",
    baslik: "Blog",
    metin: "DGS hazırlığı, puanlar ve tercih dönemi üzerine yazılar.",
  },
];

const asamalar = [
  { ad: "Yörünge", metin: "Dikey geçişte nereye gidebilirsin?" },
  { ad: "Yaklaşma", metin: `Ön lisanstan lisansa: ${VERI_YILI} yerleştirme verileriyle.` },
  { ad: "Türkiye", metin: "" },
];

export default function Home() {
  useSayfaMeta(SAYFA_META["/"]);
  const { veri: universiteler } = useUniversiteler();
  const sahneRef = useRef<HTMLElement>(null);
  const ilerleme = useRef(0);
  const araclarRef = useRef<HTMLElement>(null);
  const [p, setP] = useState(0);
  const [secili, setSecili] = useState<string | null>(null);
  const kapat = useCallback(() => setSecili(null), []);

  const noktalar = useMemo(
    () => (universiteler ? sehirNoktalari(universiteler) : []),
    [universiteler]
  );
  const sehirler = useMemo(
    () => noktalar.map((n) => n.sehir).sort((a, b) => a.localeCompare(b, "tr")),
    [noktalar]
  );
  const uniSayisi = universiteler?.length ?? 0;

  // Sahnenin ne kadarının kaydırıldığı (0..1).
  useEffect(() => {
    let kare = 0;
    const olc = () => {
      kare = 0;
      const el = sahneRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const yol = r.height - window.innerHeight;
      const deger = yol > 0 ? Math.min(1, Math.max(0, -r.top / yol)) : 0;
      ilerleme.current = deger;
      setP(Math.round(deger * 200) / 200);
    };
    const istek = () => {
      if (!kare) kare = requestAnimationFrame(olc);
    };
    olc();
    window.addEventListener("scroll", istek, { passive: true });
    window.addEventListener("resize", istek);
    return () => {
      window.removeEventListener("scroll", istek);
      window.removeEventListener("resize", istek);
      cancelAnimationFrame(kare);
    };
  }, []);

  const asama = p < 0.33 ? 0 : p < 0.72 ? 1 : 2;

  // Büyük program verisi sadece kaydırmaya başlanınca indirilir:
  // son aşamadaki sayı ve şehir paneli için gerekir, ilk açılış için değil.
  const { veri } = useVeri(asama >= 1 || secili != null);

  // Son aşamadan geri kaydırılınca panel kapansın.
  useEffect(() => {
    if (asama < 2) setSecili(null);
  }, [asama]);
  const sayac = Math.round(uniSayisi * Math.min(1, Math.max(0, (p - 0.35) / 0.5)));

  return (
    <>
      <section className="sahne" ref={sahneRef} aria-label="Türkiye'deki DGS üniversiteleri">
        <div className="sahne-ic">
          <Suspense fallback={null}>
            <Kure
              noktalar={noktalar}
              ilerleme={ilerleme}
              secili={secili}
              onSehirSec={setSecili}
            />
          </Suspense>

          <div className="hud">
            <span className="hud-sol-ust etiket-mono">DGS Sihirbazı / {VERI_YILI} verisi</span>
            <span className="hud-orta-ust etiket-mono">
              Kaydır ↓
              <button
                type="button"
                className="atla"
                onClick={() =>
                  araclarRef.current?.scrollIntoView({
                    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                      ? "auto"
                      : "smooth",
                  })
                }
              >
                Haritayı atla
              </button>
            </span>
            <Link to="/programlar" className="hud-sag-ust etiket-mono">
              Tüm programlar ↗
            </Link>
            <span className="arti arti-sol" />
            <span className="arti arti-sag" />

            <div className="sahne-baslik" data-gorunur={asama < 2}>
              <p className="etiket-mono vurgu">
                {String(asama + 1).padStart(2, "0")} / {asamalar[asama].ad}
              </p>
              <h1>{asamalar[Math.min(asama, 1)].metin}</h1>
            </div>

            <div className="sahne-son" data-gorunur={asama === 2}>
              <p className="etiket-mono vurgu">03 / Türkiye</p>
              <h2>
                {uniSayisi} üniversite,{" "}
                {veri ? veri.lisansProgramlari.length.toLocaleString("tr") : "—"} lisans
                programı.
              </h2>
              <p>Bir şehre tıkla, oradaki üniversiteleri gör.</p>
              <div className="sahne-son-eylem">
                <select
                  aria-label="Şehir seç"
                  value={secili ?? ""}
                  onChange={(e) => setSecili(e.target.value || null)}
                >
                  <option value="">Şehir seç…</option>
                  {sehirler.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <Link to="/puan-hesaplama" className="birincil-buton">
                  Puanımı hesapla →
                </Link>
              </div>
            </div>

            {veri && secili && asama === 2 && (
              <SehirPaneli veri={veri} sehir={secili} onKapat={kapat} />
            )}

            <div className="zaman">
              <div className="zaman-ust">
                <span className="etiket-mono">Yerleştirme haritası</span>
                <span className="zaman-sayac">
                  <strong>{sayac}</strong> / {uniSayisi || "—"} üniversite
                </span>
              </div>
              <div className="zaman-cizgi">
                <span className="zaman-dolu" style={{ transform: `scaleX(${p})` }} />
                {asamalar.map((a, i) => (
                  <span
                    key={a.ad}
                    className="zaman-isaret"
                    data-aktif={asama >= i}
                    style={{ left: `${(i / (asamalar.length - 1)) * 100}%` }}
                  >
                    <em>
                      {String(i + 1).padStart(2, "0")} {a.ad}
                    </em>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="ic govde">
        <section aria-labelledby="araclar-baslik" ref={araclarRef} className="araclar">
          <div className="bolum-ust">
            <span className="etiket-mono vurgu">Araçlar</span>
            <h2 id="araclar-baslik">Neler var?</h2>
          </div>
          <ol className="arac-liste">
            {araclar.map((a, i) => (
              <li key={a.to}>
                <Link to={a.to}>
                  <span className="arac-no etiket-mono">{String(i + 1).padStart(2, "0")}</span>
                  <span className="arac-ad">{a.baslik}</span>
                  <span className="arac-metin">{a.metin}</span>
                  <span className="arac-ok" aria-hidden="true">↗</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section className="dgs-nedir" aria-labelledby="nedir-baslik">
          <div className="bolum-ust">
            <span className="etiket-mono vurgu">Bilgi</span>
            <h2 id="nedir-baslik">DGS nedir?</h2>
          </div>
          <p>
            Dikey Geçiş Sınavı, ön lisans (2 yıllık) mezunlarının ya da son sınıf
            öğrencilerinin ilgili bir lisans (4 yıllık) programına geçebilmesi için
            ÖSYM'nin yılda bir kez yaptığı sınavdır. Sözel ve sayısal akıl yürütme
            soruları sorulur, alan bilgisi sorulmaz. Yerleştirmede DGS puanı ile ön
            lisans başarı puanı (ÖBP) birlikte değerlendirilir.
          </p>
        </section>
      </div>
    </>
  );
}
