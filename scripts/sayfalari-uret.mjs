/**
 * "npm run build" sonunda çalışır: her adres için içeriği dolu bir HTML dosyası,
 * 404.html, sitemap.xml ve robots.txt üretir. Böylece arama motorları ve
 * paylaşım önizlemeleri JavaScript çalıştırmadan sayfayı görebilir.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const kok = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(kok, "dist");
const ssr = join(kok, "dist-ssr");

const { hazirla, uret, adres } = await import(pathToFileURL(join(ssr, "entry-server.js")).href);

const sablon = await readFile(join(dist, "index.html"), "utf8");
const SEO = /<!--seo-->[\s\S]*?<!--\/seo-->/;
const KOK = '<div id="root"></div>';
if (!SEO.test(sablon) || !sablon.includes(KOK)) {
  throw new Error("index.html içinde <!--seo--> bloğu ya da boş #root bulunamadı");
}

const kacis = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function yaz(yol, dosya) {
  const { govde, baslik, head } = await uret(yol);
  // Uygulama yüklenene kadar form öğeleri kapalı dursun: yazılan şey kaybolmasın.
  const kapali = govde.replace(/<(input|select|button)(?=[\s>])/g, "<$1 disabled");
  const html = sablon
    .replace(SEO, () => `<title>${kacis(baslik)}</title>\n    ${head}`)
    .replace(KOK, () => `<div id="root">${kapali}</div>`);
  const hedef = join(dist, dosya);
  await mkdir(dirname(hedef), { recursive: true });
  await writeFile(hedef, html);
}

const yollar = await hazirla(async (dosya) =>
  JSON.parse(await readFile(join(dist, "data", dosya), "utf8"))
);

for (const { yol } of yollar) {
  await yaz(yol, yol === "/" ? "index.html" : `${yol.slice(1)}.html`);
}
await yaz("/404", "404.html");

const harita = yollar.filter((y) => y.harita);
await writeFile(
  join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${harita
  .map(
    ({ yol, tarih }) =>
      `  <url><loc>${adres(yol)}</loc>${tarih ? `<lastmod>${tarih}</lastmod>` : ""}</url>`
  )
  .join("\n")}
</urlset>
`
);
await writeFile(
  join(dist, "robots.txt"),
  `User-agent: *\nAllow: /\n\nSitemap: ${adres("/sitemap.xml")}\n`
);
await rm(ssr, { recursive: true, force: true });

console.log(`✓ ${yollar.length} sayfa + 404 üretildi, site haritasında ${harita.length} adres`);
