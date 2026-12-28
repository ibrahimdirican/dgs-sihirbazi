import type { RouteObject } from "react-router-dom";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import PuanHesaplama from "@/pages/PuanHesaplama";
import BolumBul from "@/pages/BolumBul";
import Programlar from "@/pages/Programlar";
import GecisTablosu from "@/pages/GecisTablosu";
import TercihListem from "@/pages/TercihListem";
import UniversiteDetay from "@/pages/UniversiteDetay";
import Bulunamadi from "@/pages/Bulunamadi";
import Hata from "@/pages/Hata";
import { hesaplamaYukle, veriYukle } from "@/lib/data";

/** Sayfa ilk açılışta çizilmeden önce hazır olması gereken veri. */
export interface SayfaBilgisi {
  onYukle?: () => Promise<unknown>;
}
const tumVeri: SayfaBilgisi = { onYukle: veriYukle };
const katsayilar: SayfaBilgisi = { onYukle: hesaplamaYukle };

export const routes: RouteObject[] = [
  {
    path: "/",
    element: <Layout />,
    errorElement: <Hata />,
    children: [
      { index: true, element: <Home /> },
      { path: "puan-hesaplama", element: <PuanHesaplama />, handle: katsayilar },
      { path: "bolum-bul", element: <BolumBul />, handle: tumVeri },
      { path: "programlar", element: <Programlar />, handle: tumVeri },
      { path: "gecis-tablosu", element: <GecisTablosu />, handle: tumVeri },
      { path: "tercih-listem", element: <TercihListem />, handle: tumVeri },
      { path: "universite/:id", element: <UniversiteDetay />, handle: tumVeri },
      // Blog ayrı parçada yüklenir: araçları kullananın indirdiği kod büyümesin.
      { path: "blog", lazy: () => import("@/pages/Blog").then((m) => ({ Component: m.default })) },
      {
        path: "blog/:slug",
        lazy: () => import("@/pages/BlogYazi").then((m) => ({ Component: m.default })),
      },
      { path: "*", element: <Bulunamadi /> },
    ],
  },
];
