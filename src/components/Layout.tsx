import { useEffect, useRef } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useTercihler } from "@/lib/tercih";

const linkler: { to: string; etiket: string; end?: boolean }[] = [
  { to: "/puan-hesaplama", etiket: "Puan Hesaplama" },
  { to: "/bolum-bul", etiket: "Bölüm Bul" },
  { to: "/programlar", etiket: "Programlar" },
  { to: "/gecis-tablosu", etiket: "Geçiş Tablosu" },
];

export default function Layout() {
  const { kodlar } = useTercihler();
  const anaSayfa = useLocation().pathname === "/";
  const ustRef = useRef<HTMLElement>(null);

  // Menü yüksekliği ekrana göre değişir (telefonda iki satır); yapışkan
  // öğeler doğru yerden başlasın diye --ust-h değişkenine yazılır.
  useEffect(() => {
    const el = ustRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      document.documentElement.style.setProperty("--ust-h", `${el.offsetHeight}px`)
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="app">
      <header className="ust" ref={ustRef}>
        <div className="ic">
          <NavLink to="/" className="logo">
            <span className="logo-isaret" aria-hidden="true">dg.</span>
            <span className="logo-yazi">
              DGS Sihirbazı
              <small>Dikey geçiş aracı</small>
            </span>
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

      <main className={anaSayfa ? undefined : "ic govde"}>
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
