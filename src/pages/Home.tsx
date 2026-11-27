import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { gsap } from "gsap";
import { useVeri } from "@/lib/useVeri";

// three.js + @react-three/fiber ağırlıklı bağımlılıklar; ilk sayfa yüküne
// girmesin diye tembel (lazy) yükleniyor, sadece bu sayfada ve sadece geniş
// ekranda talep edilir (threejs-skills: "Beyond fiber-specific tools: cap dpr…").
const HeroNesne3D = lazy(() => import("@/components/HeroNesne3D"));

const kartlar = [
  {
    to: "/puan-hesaplama",
    baslik: "DGS Puan Hesaplama",
    metin:
      "Sözel ve sayısal net sayına göre tahmini DGS puanını (SAY / SÖZ / EA) hesapla.",
  },
  {
    to: "/bolum-bul",
    baslik: "Puanına Göre Bölüm Bul",
    metin:
      "Puanını ve ön lisans alanını gir; geçebileceğin ve taban puanını aştığın lisans programlarını listele.",
  },
  {
    to: "/programlar",
    baslik: "Üniversite & Program Arama",
    metin:
      "Hangi üniversitede hangi bölüm DGS ile öğrenci alıyor? Taban puan, kontenjan ve koşullarıyla ara.",
  },
  {
    to: "/gecis-tablosu",
    baslik: "Ön Lisans → Lisans Geçiş Tablosu",
    metin:
      "ÖSYM Tablo-2: ön lisans alanını seç, dikey geçişle gidebileceğin tüm lisans programlarını gör.",
  },
  {
    to: "/tercih-listem",
    baslik: "Tercih Listem",
    metin:
      "Beğendiğin programları ekle, sırala, puanınla karşılaştır ve metin olarak dışa aktar. Tarayıcında saklanır.",
  },
];

export default function Home() {
  const { veri } = useVeri();
  const kokRef = useRef<HTMLDivElement>(null);
  const [genisEkran, setGenisEkran] = useState(false);

  // 3B obje sadece hero'nun yanına sığacak kadar geniş ekranlarda var olsun;
  // dar/mobil ekranda ne Canvas'ı kurar ne de three.js paketini indirir.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    setGenisEkran(mq.matches);
    const onChange = () => setGenisEkran(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Sayfa açılırken tek seferlik, sessiz bir giriş: hero ve kartlar hafifçe
  // yukarı kayarak belirir (emilkowalski/skill "animate": sayfa yüklenirken,
  // nadir görülen bir an — standart animasyon uygun).
  useLayoutEffect(() => {
    const azaltilmisHareket = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (azaltilmisHareket || !kokRef.current) return;

    const ctx = gsap.context(() => {
      const hedefler = gsap.utils.toArray<HTMLElement>(
        ".hero > *, .kart-izgara > *"
      );
      gsap.set(hedefler, { opacity: 0, y: 14 });
      gsap.to(hedefler, {
        opacity: 1,
        y: 0,
        duration: 0.5,
        ease: "power3.out",
        stagger: 0.06,
      });
    }, kokRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={kokRef}>
      <section className="hero">
        <h1>DGS Sihirbazı</h1>
        <p>
          Dikey Geçiş Sınavı için puan hesaplama, taban puanlarına göre bölüm
          bulma ve ön lisanstan lisansa geçiş tablosu — tek yerde.
        </p>
        {veri && (
          <p className="ozet">
            Veri setinde{" "}
            <strong>{veri.lisansProgramlari.length.toLocaleString("tr")}</strong>{" "}
            lisans programı,{" "}
            <strong>{veri.universiteler.length}</strong> üniversite ve{" "}
            <strong>{veri.onlisansAlanlari.length}</strong> ön lisans alanı var.
            Taban puanlar 2025 DGS yerleştirme sonuçlarından.
          </p>
        )}
        {genisEkran && (
          <div className="hero-3d" aria-hidden="true">
            <Suspense fallback={null}>
              <HeroNesne3D />
            </Suspense>
          </div>
        )}
      </section>

      <section className="kart-izgara">
        {kartlar.map((k) => (
          <Link key={k.to} to={k.to} className="kart nav-kart">
            <h2>{k.baslik}</h2>
            <p>{k.metin}</p>
            <span className="git">Aç →</span>
          </Link>
        ))}
      </section>

      <section className="bilgi-kutu">
        <h2>DGS nedir?</h2>
        <p>
          Dikey Geçiş Sınavı (DGS), ön lisans (2 yıllık) mezunlarının veya son
          sınıf öğrencilerinin ilgili bir lisans (4 yıllık) programına geçiş
          yapabilmesi için ÖSYM tarafından yılda bir kez yapılan genel yetenek
          sınavıdır. Sınavda sözel ve sayısal akıl yürütme soruları bulunur;
          alan bilgisi sorulmaz. Yerleştirmede DGS puanı ile ön lisans başarı
          durumu birlikte değerlendirilir.
        </p>
      </section>
    </div>
  );
}
