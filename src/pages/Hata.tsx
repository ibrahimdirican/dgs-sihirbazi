import { Link, useRouteError } from "react-router-dom";
import { useSayfaMeta } from "@/lib/seo";

export default function Hata() {
  const error = useRouteError();
  useSayfaMeta({ baslik: "Bir sorun oluştu", aciklama: "Sayfa açılamadı.", dizin: false });
  const mesaj =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error && "statusText" in error
        ? String((error as { statusText: unknown }).statusText)
        : "Bilinmeyen hata";

  return (
    <div className="ic govde">
      <h1>Bir sorun oluştu</h1>
      <p className="durum hata-kutu">{mesaj}</p>
      <p>
        <Link to="/">Ana sayfaya dön</Link>
      </p>
    </div>
  );
}
