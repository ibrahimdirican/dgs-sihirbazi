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
