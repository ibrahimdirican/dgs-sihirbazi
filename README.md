# DGS Sihirbazı

Dikey Geçiş Sınavı (DGS) için "ÖSYM sihirbazı" tarzı bir web aracı:

- **Puan Hesaplama** — sözel/sayısal net sayısına göre tahmini DGS puanı (SAY / SÖZ / EA).
- **Puanına Göre Bölüm Bul** — puanını ve ön lisans alanını gir, geçebileceğin ve taban puanını aştığın lisans programlarını gör.
- **Üniversite & Program Arama** — hangi üniversitede hangi bölüm DGS ile öğrenci alıyor; taban puan, kontenjan, koşullar.
- **Ön Lisans → Lisans Geçiş Tablosu** — ÖSYM Tablo-2: ön lisans alanından geçilebilecek lisans programları (ve tersi).
- **Tercih Listem** — beğendiğin programları ekle, sırala, puanınla karşılaştır, metin olarak dışa aktar (tarayıcıda saklanır).
- **Blog** — DGS hazırlığı ve tercih dönemi üzerine yazılar (`/blog`).

## Blog'a yazı ekleme

`src/blog/yazilar/` klasörüne bir `.md` dosyası koy; dosya adı adres olur
(`dgs-calisma-plani.md` → `/blog/dgs-calisma-plani`). Dosyanın başı:

```markdown
---
baslik: Yazının başlığı
tarih: 2026-12-10
ozet: Listede görünen bir-iki cümle.
etiketler: Rehber, Tercih
---

Yazı metni Markdown ile: ## alt başlık, **kalın**, [bağlantı](/bolum-bul), - liste ...
```

Dosya adı `_` ile başlarsa (`_taslak.md`) taslaktır, siteye hiç paketlenmez.
Görsel için dosyayı `public/blog/` içine koy, yazıda `![açıklama](/blog/resim.jpg)` yaz.

## Teknoloji

React 18 + Vite + TypeScript + React Router. Backend yok — tüm veri
`public/data/*.json` içinde, tarayıcıda çalışır. Her statik host'a deploy edilir.

## Geliştirme

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/
npm run preview
```

## Veri

`public/data/` içindeki JSON'lar **gerçek ÖSYM verisidir**:

- **7.060 lisans programı** — 2026 DGS yerleştirme sonuçları (taban/tavan puan,
  kontenjan, yerleşen), 197 üniversite.
- **~795 ön lisans alanı** ve Tablo-2 geçiş haritası (ana/örgün bölüm).
- ÖSYM Tablo-1 koşul/açıklama metinleri (Bk. N).

Güncelleme yöntemi (yılda bir), kaynak PDF'ler ve neden YÖK Atlas'tan
çekilemediği: [`scripts/README.md`](scripts/README.md).

```bash
npm i -D pdf-parse pdf2json
npm run data:parse   # scripts/kaynak/*.pdf -> public/data/*.json
```

## Deploy

- **Vercel / Netlify:** framework "Vite", build `npm run build`, output `dist`.
  Derleme her adres için hazır bir HTML dosyası üretir
  (`scripts/sayfalari-uret.mjs`), ayrıca `404.html`, `sitemap.xml` ve
  `robots.txt`. Bu yüzden "her adresi ana sayfaya yönlendir" kuralı **yoktur**;
  olmayan adresler gerçek 404 döner.
- **Başlık ve açıklamalar:** `src/lib/seo.ts`. Alan adı değişirse `SITE_URL`,
  yeni yıl verisi eklenince `VERI_YILI` güncellenmeli (sayfalardaki yıl da oradan gelir).
- **GitHub Pages:** `VITE_BASE=/depo-adi/ npm run build`.

## Sorumluluk reddi

Resmî değildir. Puan hesaplama **tahminidir** — ÖSYM gerçek puanı, o yıl
sınava giren tüm adayların standart puan dağılımına göre hesaplar. Kesin bilgi
için [osym.gov.tr](https://www.osym.gov.tr).
