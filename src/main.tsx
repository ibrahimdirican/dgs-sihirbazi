import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import PuanHesaplama from "@/pages/PuanHesaplama";
import BolumBul from "@/pages/BolumBul";
import Programlar from "@/pages/Programlar";
import GecisTablosu from "@/pages/GecisTablosu";
import TercihListem from "@/pages/TercihListem";
import UniversiteDetay from "@/pages/UniversiteDetay";
import Hata from "@/pages/Hata";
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

const router = createBrowserRouter(
  [
    {
      path: "/",
      element: <Layout />,
      errorElement: <Hata />,
      children: [
        { index: true, element: <Home /> },
        { path: "puan-hesaplama", element: <PuanHesaplama /> },
        { path: "bolum-bul", element: <BolumBul /> },
        { path: "programlar", element: <Programlar /> },
        { path: "gecis-tablosu", element: <GecisTablosu /> },
        { path: "tercih-listem", element: <TercihListem /> },
        { path: "universite/:id", element: <UniversiteDetay /> },
        // Blog ayrı parçada yüklenir: araçları kullananın indirdiği kod büyümesin.
        { path: "blog", lazy: () => import("@/pages/Blog").then((m) => ({ Component: m.default })) },
        {
          path: "blog/:slug",
          lazy: () => import("@/pages/BlogYazi").then((m) => ({ Component: m.default })),
        },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, "") || "/" }
);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
