import { useEffect, useRef } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useTercihler } from "@/lib/tercih";
import { VERI_YILI } from "@/lib/seo";

const linkler: { to: string; etiket: string; end?: boolean }[] = [
  { to: "/puan-hesaplama", etiket: "Puan Hesaplama" },
  { to: "/bolum-bul", etiket: "Bölüm Bul" },
  { to: "/programlar", etiket: "Programlar" },
  { to: "/gecis-tablosu", etiket: "Geçiş Tablosu" },
  { to: "/blog", etiket: "Blog" },
];

export default function Layout() {
  const { kodlar } = useTercihler();
  const { pathname } = useLocation();
  const anaSayfa = pathname === "/";
  const ustRef = useRef<HTMLElement>(null);
  const anaRef = useRef<HTMLElement>(null);
  const ilkAcilis = useRef(true);

  // Sayfa değişince odağı içeriğe taşı: ekran okuyucu yeni sayfayı okusun,
  // klavye kullanan da menüden yeniden başlamak zorunda kalmasın.
  useEffect(() => {
    if (ilkAcilis.current) {
      ilkAcilis.current = false;
      return;
    }
    anaRef.current?.focus({ preventScroll: true });
  }, [pathname]);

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
      <a href="#icerik" className="icerige-atla">
        İçeriğe atla
      </a>
      <header className="ust" ref={ustRef}>
        <div className="ic">
          <NavLink to="/" className="logo">
            <span className="logo-isaret" aria-hidden="true">dg.</span>
            <span className="logo-yazi">
              DGS Sihirbazı
              <small>Dikey geçiş aracı</small>
            </span>
          </NavLink>
          <nav className="menu" aria-label="Ana menü">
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

      <main
        id="icerik"
        ref={anaRef}
        tabIndex={-1}
        className={anaSayfa ? undefined : "ic govde"}
      >
        <Outlet />
      </main>

      <footer className="alt">
        <div className="ic">
          <p>
            Bu araç <strong>resmî değildir</strong>. Veriler ÖSYM DGS
            kılavuzlarından ve {VERI_YILI} yerleştirme sonuçlarından derlenir; kesin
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
