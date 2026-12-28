import { Link } from "react-router-dom";
import { useSayfaMeta } from "@/lib/seo";

/** Olmayan adres, yazı ya da üniversite. Derlemede 404.html olarak da üretilir. */
export default function Bulunamadi({
  baslik = "Sayfa bulunamadı",
  mesaj = "Bu adreste bir sayfa yok. Bağlantı eskimiş ya da yanlış yazılmış olabilir.",
  geri = { yol: "/", ad: "Ana sayfaya dön" },
}: {
  baslik?: string;
  mesaj?: string;
  geri?: { yol: string; ad: string };
}) {
  useSayfaMeta({ baslik, aciklama: mesaj, dizin: false });
  return (
    <>
      <h1>{baslik}</h1>
      <p>{mesaj}</p>
      <p>
        <Link to={geri.yol}>{geri.ad}</Link>
      </p>
    </>
  );
}
