import { Link } from "react-router-dom";
import { useVeri } from "@/lib/useVeri";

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

  return (
    <>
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
    </>
  );
}
