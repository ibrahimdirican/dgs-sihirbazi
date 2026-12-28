import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createBrowserRouter, matchRoutes } from "react-router-dom";
import { routes, type SayfaBilgisi } from "@/routes";
// Yazı tipleri sitenin kendi dosyalarından gelir (Google Fonts'a bağlantı yok).
// Sadece Latin + Latin Genişletilmiş (ğ, ş, ı, İ) alt kümeleri.
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-ext-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-ext-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-sans/latin-ext-600.css";
import "@fontsource/ibm-plex-sans/latin-700.css";
import "@fontsource/ibm-plex-sans/latin-ext-700.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-ext-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/ibm-plex-mono/latin-ext-500.css";
import "@fontsource/ibm-plex-mono/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-ext-600.css";
import "@/index.css";

const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";
const kok = document.getElementById("root")!;

/**
 * Sayfa hazır HTML ile gelir (scripts/sayfalari-uret.mjs). Uygulama onun yerine
 * geçmeden önce sayfanın kodu ve verisi beklenir; yoksa dolu sayfa bir an
 * "Yükleniyor…" yazısına dönerdi.
 */
async function hazirla() {
  await Promise.all(
    (matchRoutes(routes, window.location, basename) ?? []).map(async ({ route }) => {
      if (route.lazy) {
        Object.assign(route, await route.lazy(), { lazy: undefined });
      }
      if (kok.hasChildNodes()) await (route.handle as SayfaBilgisi | undefined)?.onYukle?.();
    })
  );
}

hazirla()
  // Yüklenemezse uygulama yine açılır, hatayı sayfanın kendisi gösterir.
  .catch(() => {})
  .then(() => {
    ReactDOM.createRoot(kok).render(
      <React.StrictMode>
        <RouterProvider router={createBrowserRouter(routes, { basename })} />
      </React.StrictMode>
    );
  });
