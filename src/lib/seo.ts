import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export const SITE = "DGS Sihirbazı";
/** Sitenin gerçek adresi. Alan adı değişirse burası (ya da VITE_SITE_URL) güncellenir. */
export const SITE_URL = (
  import.meta.env.VITE_SITE_URL ?? "https://dgs-sihirbazi.vercel.app"
).replace(/\/$/, "");
/** public/data içindeki yerleştirme verisinin yılı: başlık ve açıklamalarda geçer. */
export const VERI_YILI = 2026;

export interface SayfaMeta {
  baslik: string;
  aciklama: string;
  /** false: arama motorları dizine eklemesin (kişisel liste, bulunamayan sayfa). */
  dizin?: boolean;
  /** Blog yazısının yayım tarihi (YYYY-AA-GG). */
  yaziTarihi?: string;
  /** Üst sayfa: arama sonucundaki gezinme yolu için. */
  ust?: { ad: string; yol: string };
}

/** Sabit sayfaların başlık ve açıklamaları. */
export const SAYFA_META: Record<string, SayfaMeta> = {
  "/": {
    baslik: "DGS Puan Hesaplama ve Taban Puanları",
    aciklama:
      "DGS puanını hesapla, puanına ve ön lisans alanına göre geçebileceğin lisans bölümlerini bul. ÖSYM verisiyle taban puanlar, kontenjanlar ve geçiş tablosu.",
  },
  "/puan-hesaplama": {
    baslik: "DGS Puan Hesaplama (SAY, SÖZ, EA)",
    aciklama:
      "Doğru, yanlış ve not ortalamanı gir; ÖSYM kılavuzundaki formülle tahmini DGS sayısal, sözel ve eşit ağırlık puanını hemen gör.",
  },
  "/bolum-bul": {
    baslik: "DGS Puanıma Göre Bölüm Bulma",
    aciklama: `DGS puanını ve ön lisans alanını seç, puanının yettiği lisans programlarını gör. Sonuçlar ${VERI_YILI} taban puanlarına göre rahat, sınırda ve yetmiyor diye ayrılır.`,
  },
  "/programlar": {
    baslik: `DGS Taban Puanları ve Kontenjanları ${VERI_YILI}`,
    aciklama: `DGS ile öğrenci alan lisans programlarını bölüm, üniversite ya da şehre göre ara. ${VERI_YILI} taban puanları, kontenjanlar ve özel koşullar tek yerde.`,
  },
  "/gecis-tablosu": {
    baslik: "DGS Geçiş Tablosu: Hangi Bölüme Geçebilirim?",
    aciklama:
      "Ön lisans alanını yaz, DGS ile geçebileceğin lisans bölümlerini gör. ÖSYM kılavuzundaki Tablo-2'nin aranabilir hâli; lisanstan ön lisansa da bakabilirsin.",
  },
  "/tercih-listem": {
    baslik: "DGS Tercih Listem",
    aciklama: "Beğendiğin DGS programlarını sırala ve puanınla karşılaştır.",
    dizin: false,
  },
  "/blog": {
    baslik: "DGS Rehberi ve Tercih Yazıları",
    aciklama:
      "DGS'ye hazırlananlar için puan hesaplama, taban puan okuma, geçiş tablosu ve tercih listesi hazırlama üzerine yazılar.",
  },
};

/** Site adını sığıyorsa ekler; Google uzun başlıkları keser. */
export function tamBaslik(baslik: string): string {
  const uzun = `${baslik} | ${SITE}`;
  return uzun.length <= 65 ? uzun : baslik;
}

const kacis = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function adres(yol: string): string {
  return SITE_URL + (yol === "/" ? "/" : yol.replace(/\/+$/, ""));
}

function yapisalVeri(m: SayfaMeta, yol: string): object[] {
  const out: object[] = [];
  const kurum = { "@type": "Organization", name: SITE, url: adres("/") };
  if (yol === "/") {
    out.push({ "@type": "WebSite", name: SITE, url: adres("/"), inLanguage: "tr" });
  }
  if (m.yaziTarihi) {
    out.push({
      "@type": "BlogPosting",
      headline: m.baslik,
      description: m.aciklama,
      datePublished: m.yaziTarihi,
      inLanguage: "tr",
      mainEntityOfPage: adres(yol),
      image: adres("/og.png"),
      author: kurum,
      publisher: kurum,
    });
  }
  if (m.ust) {
    out.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: m.ust.ad, item: adres(m.ust.yol) },
        { "@type": "ListItem", position: 2, name: m.baslik, item: adres(yol) },
      ],
    });
  }
  return out;
}

/**
 * <head> etiketleri (title hariç). Hem derlemede sayfa üretilirken hem de
 * tarayıcıda sayfa değişince aynı fonksiyon kullanılır.
 */
export function headEtiketleri(m: SayfaMeta, yol: string): string {
  const baslik = kacis(tamBaslik(m.baslik));
  const aciklama = kacis(m.aciklama);
  const etiketler = [`<meta data-seo name="description" content="${aciklama}" />`];
  if (m.dizin === false) {
    etiketler.push(`<meta data-seo name="robots" content="noindex" />`);
  } else {
    etiketler.push(`<link data-seo rel="canonical" href="${kacis(adres(yol))}" />`);
  }
  etiketler.push(
    `<meta data-seo property="og:type" content="${m.yaziTarihi ? "article" : "website"}" />`,
    `<meta data-seo property="og:site_name" content="${SITE}" />`,
    `<meta data-seo property="og:locale" content="tr_TR" />`,
    `<meta data-seo property="og:title" content="${baslik}" />`,
    `<meta data-seo property="og:description" content="${aciklama}" />`,
    `<meta data-seo property="og:url" content="${kacis(adres(yol))}" />`,
    `<meta data-seo property="og:image" content="${adres("/og.png")}" />`,
    `<meta data-seo property="og:image:width" content="1200" />`,
    `<meta data-seo property="og:image:height" content="630" />`,
    `<meta data-seo name="twitter:card" content="summary_large_image" />`
  );
  const veri = yapisalVeri(m, yol);
  if (veri.length > 0) {
    const json = JSON.stringify({ "@context": "https://schema.org", "@graph": veri });
    etiketler.push(
      `<script data-seo type="application/ld+json">${json.replace(/</g, "\\u003c")}</script>`
    );
  }
  return etiketler.join("\n    ");
}

/** Sayfa üretilirken (sunucu tarafı) en son çizilen sayfanın bilgisi. */
let sonMeta: SayfaMeta | null = null;
export function metaAl(): SayfaMeta | null {
  const m = sonMeta;
  sonMeta = null;
  return m;
}

/**
 * Sayfanın başlığını ve arama/paylaşım etiketlerini ayarlar.
 * Ekran okuyucular sayfa değiştiğini bu başlıktan anlar.
 */
export function useSayfaMeta(meta: SayfaMeta) {
  const { pathname } = useLocation();
  if (import.meta.env.SSR) sonMeta = meta;
  const baslik = tamBaslik(meta.baslik);
  const etiketler = headEtiketleri(meta, pathname);
  useEffect(() => {
    document.title = baslik;
    document.head.querySelectorAll("[data-seo]").forEach((e) => e.remove());
    document.head.insertAdjacentHTML("beforeend", etiketler);
  }, [baslik, etiketler]);
}

/** "KTO KARATAY ÜNİVERSİTESİ (KONYA)" -> "KTO Karatay Üniversitesi" */
export function uniKisaAd(ad: string): string {
  return ad
    .replace(/\s*\(.*\)\s*$/, "")
    .replace(/\p{L}+/gu, (k) => {
      if (k === "KTO" || k === "SANKO") return k;
      if (k === "VE") return "ve";
      return k.charAt(0) + k.slice(1).toLocaleLowerCase("tr");
    });
}
