# Veri kaynağı ve güncelleme

## Neden YÖK Atlas değil?

YÖK Atlas Nisan 2026'da tamamen React tabanlı bir SPA'ya geçti. Eski `dgs-*.php`
sayfaları ve scrape edilebilir tablolar kapandı; yeni JSON API'si (`/api/tercih-kilavuz/...`)
yalnızca normal YKS tercih kılavuzunu sunuyor, DGS verisi yok. Dolayısıyla DGS
verisini otomatik "çekmek" mümkün değil — tek güvenilir kaynak ÖSYM'nin
yayımladığı resmî PDF'ler.

## Resmî kaynaklar (her yıl)

`scripts/kaynak/` klasörüne şu adlarla indir (repoya eklenmez, `.gitignore`):

| Dosya | Kaynak | İçerik |
|---|---|---|
| `minmax-2026.pdf` | osym.gov.tr → "2026-DGS Yerleştirme Sonuçlarına İlişkin En Küçük ve En Büyük Puanlar" | Program bazında taban/tavan puan, kontenjan, yerleşen |
| `tablo1-2026.pdf` | "2026-DGS Tercih Bilgileri ve Tablolar" → TABLO-1 | Kontenjan, öğr. süresi, bakınızlar, **lisans alan kodu** |
| `tablo1-kosullar-2026.pdf` | Aynı sayfa → "TABLO-1 Koşul ve Açıklamaları" | Bk. N açıklama metinleri |
| `tablo2-2026.pdf` | Aynı sayfa → TABLO-2 | Ön lisans alanı → geçilebilecek lisans programları |
| `sayisalbilgiler-2026.pdf` | "2026-DGS Yerleştirme Sonuçlarına İlişkin Sayısal Bilgiler" | Resmî toplamlar: sonucu bununla karşılaştır |

**İndirme notu:** `dokuman.osym.gov.tr` tarayıcı benzeri header ister. Yoksa
403 döner:

```
Invoke-WebRequest $url -OutFile $dosya -Headers @{
  "User-Agent" = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ..."
  "Referer"    = "https://www.osym.gov.tr/"
}
```

## Güncelleme

```bash
npm i -D pdf-parse pdf2json      # bir kez
npm run data:parse              # public/data/*.json yeniden üretilir
```

`scripts/osym-parser.mjs`:

- **minmax** → `pdf2json` (sütun koordinatları). 2026'da PDF'in düzeni değişti:
  üniversite, fakülte ve bölüm tek metin, "/" ayracı yok. Fakülte ve bölüm adı
  Tablo-1'den alınır; ikisi aynı yılın dosyası olmalı. Kontenjan, puan türü ve
  ad iki belgede uyuşmazsa "uyuşmazlık" uyarısı basılır; uyarı varken yayımlama.
  Yıl değişince `YIL_SONUC` / `YIL_KILAVUZ` ve `src/lib/seo.ts` → `VERI_YILI`.
- **tablo1** → `pdf2json` (x/y koordinat; "Bakınızlar" ayrı sütun olduğu için
  düz metindeki kont/bakınız belirsizliği çözülür).
- **tablo2** → `pdf2json` + `Fills` içindeki ince yatay çizgiler (blok
  ayıraçları). Ana (örgün) bölüm işlenir; sondaki açıköğretim ek bölümü
  şimdilik atlanır. Hiçbir blok sayfa sonunu aşmadığı için her sayfa yeni
  blokla başlar (önceden sayfanın ilk bloğu bir öncekiyle birleşiyor,
  ~1.750 yanlış geçiş üretiyordu).
- **hesaplama.json** → parser'a dokunmaz, elle güncellenir. Her yıl yeni DGS
  başvuru kılavuzundan kontrol et: soru sayısı (3.1), yanlış kuralı (4.1),
  ÖBP (4.2) ve Tablo-A katsayıları. `standart` (ham puan ortalaması ve
  standart sapması) kılavuzda yoktur; şu an 2020-DGS Değerlendirme
  Raporu'ndaki resmî değerler 50 soruya oranlanarak kullanılıyor. ÖSYM daha
  yeni bir rapor yayımlarsa onunla değiştir.
- **minmax kontenjan/yerleşen** → toplamları `sayisalbilgiler-2026.pdf` ile
  karşılaştır (2026: 7.060 program, 72.693 kontenjan, 56.820 yerleşen; birebir).
  Ekim'deki ek yerleştirme sonuçları dahil değildir.

## Çıktı şeması

`src/types.ts` tek kaynaktır:

- `universiteler.json` → `Universite[]`
- `onlisans-alanlari.json` → `OnlisansAlan[]` (`{id, ad}`)
- `lisans-alanlari.json` → `LisansAlan[]` (`{kod, ad, puanTuru}`)
- `gecisler.json` → `Record<onlisansAlanId, lisansAlanKodu[]>`
- `kosullar.json` → `Kosul[]`
- `lisans-programlari.json` → `LisansProgram[]` (~2.6 MB)
- `hesaplama.json` → `HesaplamaKatsayilari`

## Bilinen sınırlar

- Bazı üniversitelerin `sehir` alanı boş (isimde "(ŞEHİR)" eki yoksa).
- Taban puanlar 2026 ana yerleştirmesinden; ek yerleştirme dahil değil.
- Geçmiş yıl taban puan serisi yok (`gecmis: []`).
- Açıköğretim DGS geçiş listesi (Tablo-2 ek bölümü) dahil değil.

## Hukuki not

ÖSYM belgeleri kamuya açık resmî yayınlardır. Bu araç bilgilendirme amaçlıdır,
resmî değildir; yerleştirme kararları için yalnızca ÖSYM'nin güncel kılavuzu
esastır. Kaynak PDF'ler repoya eklenmez.
