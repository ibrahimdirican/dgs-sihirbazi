import { NavLink, Outlet } from "react-router-dom";
import { useTercihler } from "@/lib/tercih";

const linkler = [
  { to: "/", etiket: "Ana Sayfa", end: true },
  { to: "/puan-hesaplama", etiket: "Puan Hesaplama" },
  { to: "/bolum-bul", etiket: "Bölüm Bul" },
  { to: "/programlar", etiket: "Programlar" },
  { to: "/gecis-tablosu", etiket: "Geçiş Tablosu" },
];

export default function Layout() {
  const { kodlar } = useTercihler();

  return (
    <div className="app">
      <header className="ust">
        <div className="ic">
          <NavLink to="/" className="logo">
            <span className="logo-isaret">▲</span> DGS Sihirbazı
          </NavLink>
          <nav className="menu">
            {linkler.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) => (isActive ? "aktif" : undefined)}
              >
                {l.etiket}
              </NavLink>
            ))}
            <NavLink
              to="/tercih-listem"
              className={({ isActive }) => (isActive ? "aktif" : undefined)}
            >
              Tercih Listem{kodlar.length > 0 ? ` (${kodlar.length})` : ""}
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="ic govde">
        <Outlet />
      </main>

      <footer className="alt">
        <div className="ic">
          <p>
            Bu araç <strong>resmî değildir</strong>. Veriler ÖSYM DGS
            kılavuzlarından ve 2025 yerleştirme sonuçlarından derlenir; kesin
            bilgi için{" "}
            <a href="https://www.osym.gov.tr" target="_blank" rel="noreferrer">
              osym.gov.tr
            </a>{" "}
            esas alınmalıdır.
          </p>
        </div>
      </footer>
    </div>
  );
}
