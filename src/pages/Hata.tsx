import { Link, useRouteError } from "react-router-dom";
import { useSayfaBasligi } from "@/lib/sayfaBasligi";

export default function Hata() {
  const error = useRouteError();
  useSayfaBasligi("Sayfa bulunamadı");
  const mesaj =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error && "statusText" in error
        ? String((error as { statusText: unknown }).statusText)
        : "Bilinmeyen hata";

  return (
    <div className="ic govde">
      <h1>Sayfa bulunamadı</h1>
      <p className="durum hata-kutu">{mesaj}</p>
      <p>
        <Link to="/">Ana sayfaya dön</Link>
      </p>
    </div>
  );
}
