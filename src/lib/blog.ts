/**
 * Blog yazıları src/blog/yazilar/*.md dosyalarından gelir.
 * Yeni yazı = yeni .md dosyası. Dosya adı adres olur:
 *   src/blog/yazilar/dgs-calisma-plani.md  ->  /blog/dgs-calisma-plani
 *
 * Dosyanın başında şu blok olmalı:
 *   ---
 *   baslik: Yazının başlığı
 *   tarih: 2026-12-10
 *   ozet: Listede görünen bir-iki cümle.
 *   etiketler: Tercih, Puan
 *   ---
 *
 * Taslak: dosya adını "_" ile başlat (_yeni-yazi.md). Böyle dosyalar
 * siteye hiç paketlenmez; yayımlamak için "_" işaretini kaldır.
 */

export interface Yazi {
  slug: string;
  baslik: string;
  tarih: string; // YYYY-AA-GG
  ozet: string;
  etiketler: string[];
  icerik: string; // Markdown
  okumaDk: number;
}

const dosyalar = import.meta.glob(["/src/blog/yazilar/*.md", "!/src/blog/yazilar/_*.md"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

function ayristir(yol: string, ham: string): Yazi | null {
  const slug = yol.split("/").pop()!.replace(/\.md$/, "");
  const m = ham.replace(/^﻿/, "").match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) {
    console.warn(`[blog] ${slug}.md: baştaki --- bloğu bulunamadı, yazı atlandı.`);
    return null;
  }
  const alan: Record<string, string> = {};
  for (const satir of m[1].split(/\r?\n/)) {
    const i = satir.indexOf(":");
    if (i > 0) alan[satir.slice(0, i).trim()] = satir.slice(i + 1).trim();
  }
  if (!alan.baslik || !/^\d{4}-\d{2}-\d{2}$/.test(alan.tarih ?? "")) {
    console.warn(`[blog] ${slug}.md: "baslik" ve "tarih: YYYY-AA-GG" zorunlu, yazı atlandı.`);
    return null;
  }
  const icerik = m[2].trim();
  const kelime = icerik.split(/\s+/).filter(Boolean).length;
  return {
    slug,
    baslik: alan.baslik,
    tarih: alan.tarih,
    ozet: alan.ozet ?? "",
    etiketler: (alan.etiketler ?? "")
      .split(",")
      .map((e) => e.trim())
      .filter(Boolean),
    icerik,
    okumaDk: Math.max(1, Math.round(kelime / 200)),
  };
}

/** Yayımlanmış yazılar, en yeni önce. */
export const yazilar: Yazi[] = Object.entries(dosyalar)
  .map(([yol, ham]) => ayristir(yol, ham))
  .filter((y): y is Yazi => !!y)
  .sort((a, b) => b.tarih.localeCompare(a.tarih) || a.slug.localeCompare(b.slug));

export function yaziBul(slug: string | undefined): Yazi | undefined {
  return yazilar.find((y) => y.slug === slug);
}

export function tarihYaz(tarih: string): string {
  const [y, a, g] = tarih.split("-").map(Number);
  return new Date(y, a - 1, g).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
