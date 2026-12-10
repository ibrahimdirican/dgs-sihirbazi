#!/usr/bin/env node
/**
 * ÖSYM DGS veri ayrıştırıcı — YILDA BİR çalıştırılır.
 *
 * YÖK Atlas Nisan 2026'da SPA'ya geçti ve DGS bölümünü kaldırdı; bu yüzden
 * veri doğrudan ÖSYM'nin yayımladığı resmî PDF'lerden üretilir. Kaynak
 * dosyalar scripts/kaynak/ altında (repoya eklenmez, bkz. .gitignore):
 *
 *   minmax-2025.pdf          -> 2025-DGS yerleştirme: taban/tavan puan, kont, yerleşen
 *   tablo1-2026.pdf          -> 2026 kontenjan, öğr. süresi, bakınızlar, lisans alan kodu
 *   tablo1-kosullar-2026.pdf -> koşul/açıklama metinleri (Bk. N)
 *   tablo2-2026.pdf          -> ön lisans alanı -> geçilebilecek lisans programları
 *   sayisalbilgiler-2025.pdf -> (kullanılmıyor; hesaplama.json elle tutulur)
 *
 * KULLANIM:  npm run data:parse
 * Çıktı: public/data/*.json
 *
 * İndirme notu: dokuman.osym.gov.tr, tarayıcı benzeri header ister
 * (User-Agent + Referer: https://www.osym.gov.tr/). Aksi halde 403 döner.
 */

import { readFile, writeFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");
const PDFParser = require("pdf2json");

const __dirname = dirname(fileURLToPath(import.meta.url));
const KOK = join(__dirname, "..");
const KAYNAK = join(__dirname, "kaynak");
const CIKTI = join(KOK, "public", "data");

const YIL_SONUC = 2025; // minmax dosyasının yılı
const YIL_KILAVUZ = 2026; // tablo-1/2 kılavuz yılı

// ---------------------------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------------------------

async function varMi(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

function slug(s) {
  return s
    .toLocaleLowerCase("tr")
    .replace(/İ/g, "i")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** pdf2json ile sayfa metinlerini (x,y) koordinatlı satırlara böler. */
function pdf2jsonSayfalar(dosya) {
  return new Promise((res, rej) => {
    const p = new PDFParser();
    p.on("pdfParser_dataError", (e) => rej(e.parserError));
    p.on("pdfParser_dataReady", (data) => {
      const sayfalar = data.Pages.map((pg) => {
        // aynı satırdaki (yakın y) metin parçalarını grupla
        const items = pg.Texts.map((t) => ({
          x: t.x,
          y: t.y,
          s: decodeURIComponent(t.R.map((r) => r.T).join("")),
        })).sort((a, b) => a.y - b.y || a.x - b.x);
        const satirlar = [];
        for (const it of items) {
          const son = satirlar[satirlar.length - 1];
          if (son && Math.abs(it.y - son.y) < 0.35) {
            son.cells.push(it);
            son.y = (son.y * son.cells.length + it.y) / (son.cells.length + 1);
          } else {
            satirlar.push({ y: it.y, cells: [it] });
          }
        }
        for (const r of satirlar) r.cells.sort((a, b) => a.x - b.x);

        // blok ayıraçları: col2 (x~3.2) ve col3 (x~17.3) hizasındaki kısa
        // yatay çizgiler (w~14, çok ince). Tam genişlik (w>30) çizgiler tablo
        // dış kenarı/başlık, ayıraç değil.
        const ayrac = [
          ...new Set(
            (pg.Fills || [])
              .filter((f) => f.w > 8 && f.w < 22 && f.h < 0.15 && f.x < 6)
              .map((f) => +f.y.toFixed(2))
          ),
        ].sort((a, b) => a - b);

        return { satirlar, ayrac };
      });
      res(sayfalar);
    });
    p.loadPDF(dosya);
  });
}

/** Sütun x-aralığına göre hücre metnini toplar. */
function kolon(cells, xMin, xMax) {
  return cells
    .filter((c) => c.x >= xMin && c.x < xMax)
    .map((c) => c.s)
    .join("")
    .trim();
}

// ---------------------------------------------------------------------------
// 1. minmax-2025.pdf  ->  program listesi (taban/tavan/kont/yerleşen)
// ---------------------------------------------------------------------------

const PUAN_TURU_RE = "SAY|SÖZ|EA|DİL";

function intBlobCoz(blobHam, ipucuKont, yerUygun = () => true) {
  // blob = kont + yerleşen + boş (bitişik). boş = kont - yerleşen.
  // Binlik ayıracı nokta olabilir ("2.000") -> kaldır.
  const blob = blobHam.replace(/\./g, "");
  const adaylar = [];
  const enUzun = Math.min(5, blob.length - 2);
  for (let a = 1; a <= enUzun; a++)
    for (let b = 1; b <= enUzun; b++) {
      if (a + b >= blob.length) continue;
      // Baştaki sıfır geçersiz: "2.0001.001999" (2000|1001|999) noktasız
      // "20001001999" olur ve "2000|1|001999" de aritmetiği tutturur.
      const parca = [blob.slice(0, a), blob.slice(a, a + b), blob.slice(a + b)];
      if (parca.some((s) => s.length > 1 && s[0] === "0")) continue;
      const kont = Number(blob.slice(0, a));
      const yer = Number(blob.slice(a, a + b));
      const bos = Number(blob.slice(a + b));
      if (Number.isNaN(kont) || Number.isNaN(yer) || Number.isNaN(bos)) continue;
      if (yer > kont) continue;
      if (kont - yer !== bos) continue;
      if (!yerUygun(yer)) continue;
      adaylar.push({ kont, yer, bos });
    }
  if (adaylar.length === 0) return null;
  if (ipucuKont != null) {
    const m = adaylar.find((c) => c.kont === ipucuKont);
    if (m) return m;
  }
  // en makul: en büyük kontenjan
  adaylar.sort((x, y) => y.kont - x.kont);
  return adaylar[0];
}

function ogretimTuru(ad) {
  if (/açıköğretim/i.test(ad)) return "Açıköğretim";
  if (/uzaktan öğretim/i.test(ad)) return "Uzaktan";
  if (/i̇kinci öğretim|ikinci öğretim/i.test(ad)) return "İkinci Öğretim";
  return "Örgün";
}

async function parseMinmax(kontIpucu) {
  const yol = join(KAYNAK, "minmax-2025.pdf");
  if (!(await varMi(yol))) return null;
  const { text } = await pdfParse(await readFile(yol));
  // satır sonu ya tek "----" (kimse yerleşmedi) ya da {enKüçük}{enBüyük}
  // (her biri 3 tam + 5 ondalık: "193,71268").
  const satirRe = new RegExp(
    `^(\\d{9})(.+?)(${PUAN_TURU_RE})([\\d.]{1,16})(?:----|(\\d{3},\\d{5})(\\d{3},\\d{5}))$`
  );
  const programlar = [];
  const uniAdlari = new Set();
  let atlanan = 0;
  for (const ham of text.split("\n")) {
    const satir = ham.trim();
    if (!/^\d{9}/.test(satir)) continue;
    const m = satirRe.exec(satir);
    if (!m) {
      atlanan++;
      if (atlanan <= 5) console.warn("  ! minmax eşleşmedi:", satir.slice(0, 80));
      continue;
    }
    const [, kod, adBlok, puanTuru, blob, kucuk, buyuk] = m;
    const parcalar = adBlok.split("/").map((s) => s.trim());
    if (parcalar.length < 2) continue;
    const uniAd = parcalar[0];
    const fakulte = parcalar[1];
    const ad = parcalar.slice(2).join(" / ") || fakulte;
    // Puanlar yerleşen sayısını sınırlar ve "11110" gibi belirsiz blokları
    // çözer (11|1|10 mu 11|11|0 mı?): puan yoksa kimse yerleşmedi, en küçük
    // = en büyükse büyük olasılıkla tek kişi, farklıysa en az iki kişi.
    const yerUygun = !kucuk ? (y) => y === 0 : kucuk !== buyuk ? (y) => y >= 2 : (y) => y >= 1;
    const bilgi = intBlobCoz(blob, kontIpucu?.get(kod)?.kont, yerUygun);
    if (!bilgi) console.warn("  ! minmax sayı bloğu çözülemedi:", kod, blob);
    if (!bilgi) continue;
    uniAdlari.add(uniAd);
    programlar.push({
      kod,
      universiteAd: uniAd,
      fakulte,
      ad,
      puanTuru,
      ogretimTuru: ogretimTuru(ad),
      guncel: {
        yil: YIL_SONUC,
        kontenjan: bilgi.kont,
        yerlesen: bilgi.yer,
        tabanPuan: kucuk ? Number(kucuk.replace(",", ".")) : null,
        tavanPuan: buyuk ? Number(buyuk.replace(",", ".")) : null,
        basariSirasi: null,
      },
      gecmis: [],
    });
  }
  if (atlanan) console.warn(`  ! minmax: ${atlanan} satır ayrıştırılamadı`);
  return { programlar, uniAdlari };
}

// ---------------------------------------------------------------------------
// 2. tablo1-2026.pdf  ->  kod başına {ogrSuresi, kont, bakınızlar, lisansAlanKodu}
//    + üniversite türü (Devlet/Vakıf/KKTC)
// ---------------------------------------------------------------------------

async function parseTablo1() {
  const yol = join(KAYNAK, "tablo1-2026.pdf");
  if (!(await varMi(yol))) return null;
  const sayfalar = await pdf2jsonSayfalar(yol);
  const kodMap = new Map();
  const uniTur = new Map(); // uniAd (parenli, tür eki atılmış) -> "Devlet"|"Vakıf"|"KKTC"
  const uniTurRe = /^(.*?)\s*\((Devlet|Vakıf|KKTC.*?)\s*Üniversitesi\)\s*$/;

  for (const sf of sayfalar) {
    for (const { cells } of sf.satirlar) {
      const kodHucre = cells.find((c) => c.x < 5 && /^\d{9}$/.test(c.s));
      const metin5 = cells.filter((c) => c.x >= 5 && c.x < 21).map((c) => c.s);

      // üniversite başlığı
      for (const seg of metin5) {
        const um = uniTurRe.exec(seg.trim());
        if (um) {
          let tur = um[2].startsWith("KKTC") ? "KKTC" : um[2];
          uniTur.set(uniAnahtar(um[1]), tur);
        }
      }

      if (!kodHucre) continue;
      const kod = kodHucre.s;
      const sure = Number(kolon(cells, 21, 23)) || 4;
      const bakBlok = kolon(cells, 27.5, 31.5); // "22,23,24" gibi
      const alanKodu = kolon(cells, 31.5, 34);
      const kont = Number(kolon(cells, 24.5, 27.5)) || null;
      kodMap.set(kod, {
        ogrSuresi: sure,
        kontenjan: kont,
        bakinizlar: bakBlok ? bakBlok.split(",").map((s) => s.trim()).filter(Boolean) : [],
        lisansAlanKodu: /^\d{3,4}$/.test(alanKodu) ? alanKodu : null,
      });
    }
  }
  return { kodMap, uniTur };
}

// ---------------------------------------------------------------------------
// 3. tablo1-kosullar-2026.pdf  ->  { "7": "açıklama", ... }
// ---------------------------------------------------------------------------

async function parseKosullar() {
  const yol = join(KAYNAK, "tablo1-kosullar-2026.pdf");
  if (!(await varMi(yol))) return null;
  const { text } = await pdfParse(await readFile(yol));
  const kosullar = [];
  // "Bk. 7\n\n<açıklama...>\n\nBk. 10\n..."
  const re = /Bk\.\s*(\d+)\s*\n([\s\S]*?)(?=\n\s*Bk\.\s*\d+\s*\n|$)/g;
  let m;
  while ((m = re.exec(text))) {
    const kod = m[1];
    const aciklama = m[2]
      .replace(/\s*\n\s*/g, " ")
      .replace(/\s{2,}/g, " ")
      .replace(/2026-DGS TERCİH KILAVUZU\s*\d*/g, "")
      .trim();
    if (aciklama.length > 5) kosullar.push({ kod, aciklama });
  }
  return kosullar;
}

// ---------------------------------------------------------------------------
// 4. tablo2-2026.pdf  ->  bloklar [{ onlisans:[{kod,ad}], lisans:[{ad,alanKodu,turu}] }]
// ---------------------------------------------------------------------------

async function parseTablo2() {
  const yol = join(KAYNAK, "tablo2-2026.pdf");
  if (!(await varMi(yol))) return null;
  const sayfalar = await pdf2jsonSayfalar(yol);
  const bloklar = [];
  let aktif = { onlisans: [], lisans: [] };

  const yeniBlok = () => {
    if (aktif.onlisans.length || aktif.lisans.length) bloklar.push(aktif);
    aktif = { onlisans: [], lisans: [] };
  };

  const atlaRe =
    /TABLO-2|TERCİH KILAVUZU|Ön Lisans Mezuniyet|Tercih Yapılabilecek|^Alan$|^Kodu$|^Puan$|^Türü$|^Lisans$/i;
  // Tablo-2'nin sonundaki "Açıköğretim programlarını tercih edebilecek ön
  // lisanslar" ek bölümü farklı yapıda (aynı lisans alan kodları, ama yalnızca
  // açıköğretim programları için). Şimdilik yalnızca ana bölümü işliyoruz.
  const acikOgretimBaslangicRe =
    /AÇIKÖĞRETİM LİSANS PROGRAMLARINI TERCİH EDEBİLECEK|FARK DERSLER/i;

  for (const sf of sayfalar) {
    if (
      sf.satirlar.some((r) =>
        acikOgretimBaslangicRe.test(r.cells.map((c) => c.s).join(" "))
      )
    ) {
      break; // ek bölüme geldik; parsing biter
    }

    // Tablo-2'de hiçbir blok sayfa sonunu aşmaz: her sayfa yeni bir ön lisans
    // alanıyla başlar ve son bloğu kapanış çizgisiyle biter. Sayfanın ilk
    // bloğunun üst sınırı tam genişlik çizgi olduğundan (ayıraç sayılmaz)
    // burada açıkça kapatılmazsa önceki sayfanın son bloğuyla birleşir.
    yeniBlok();

    const ayrac = sf.ayrac; // artan y; her ayıraç bir blok sınırı
    let ayracIdx = 0;

    for (const { y, cells } of sf.satirlar) {
      if (y < 7.55) continue; // başlık/not alanı
      const birlesik = cells.map((c) => c.s).join(" ").trim();
      if (!birlesik || atlaRe.test(birlesik)) continue;

      const alanKodu = kolon(cells, 0, 2.6);
      const onlisansAd = kolon(cells, 2.6, 16.5);
      const lisansAd = kolon(cells, 16.5, 31);
      const lisansKodu = kolon(cells, 31, 33.6);
      const puanTuru = kolon(cells, 33.6, 37);

      // Ayıraç çizgisi, yeni bloğu BAŞLATAN satırın taban çizgisinin ~0.15
      // altında durur. Bu satıra kadar tüketilmemiş ayıraç varsa blok değişir.
      let bolundu = false;
      while (ayracIdx < ayrac.length && ayrac[ayracIdx] <= y + 0.3) {
        ayracIdx++;
        bolundu = true;
      }
      if (bolundu) yeniBlok();

      if (/^\d{3,4}$/.test(alanKodu) && onlisansAd) {
        aktif.onlisans.push({ kod: alanKodu, ad: onlisansAd });
      } else if (onlisansAd && !alanKodu && !lisansAd) {
        // ön lisans adı alt satıra taşmış -> öncekine ekle
        const son = aktif.onlisans[aktif.onlisans.length - 1];
        if (son) son.ad = (son.ad + " " + onlisansAd).replace(/\s+/g, " ").trim();
      }

      if (lisansAd && /^\d{3,4}$/.test(lisansKodu)) {
        aktif.lisans.push({
          ad: lisansAd,
          alanKodu: lisansKodu,
          puanTuru: /^(SAY|SÖZ|EA|DİL)$/.test(puanTuru) ? puanTuru : null,
        });
      } else if (lisansAd && !lisansKodu && !alanKodu && !onlisansAd) {
        const son = aktif.lisans[aktif.lisans.length - 1];
        if (son) son.ad = (son.ad + " " + lisansAd).replace(/\s+/g, " ").trim();
      }
    }
  }
  yeniBlok();
  return bloklar.filter((b) => b.onlisans.length && b.lisans.length);
}

// ---------------------------------------------------------------------------
// 5. sayisalbilgiler-2025.pdf  ->  net ortalama/std (kalibrasyon, best effort)
// ---------------------------------------------------------------------------

async function parseSayisalBilgiler() {
  const yol = join(KAYNAK, "sayisalbilgiler-2025.pdf");
  if (!(await varMi(yol))) return null;
  const { text } = await pdfParse(await readFile(yol));
  const bul = (etiket) => {
    const re = new RegExp(etiket + "[^0-9-]*(-?\\d+[.,]\\d+)", "i");
    const m = re.exec(text);
    return m ? Number(m[1].replace(",", ".")) : null;
  };
  return {
    sozelOrt: bul("sözel.*?ortalama") ?? bul("sözel bölüm.*?ortalama"),
    sozelStd: bul("sözel.*?standart sapma"),
    sayisalOrt: bul("sayısal.*?ortalama"),
    sayisalStd: bul("sayısal.*?standart sapma"),
    hamText: text.slice(0, 0), // metin saklanmaz
  };
}

// ---------------------------------------------------------------------------
// Birleştirme
// ---------------------------------------------------------------------------

/**
 * Tablo-1 başlıkları ile minmax adlarını eşleştirmek için anahtar.
 * Tablo-1 bazı üniversiteleri şehir eki olmadan yazar ("ANKARA BİLİM
 * ÜNİVERSİTESİ"), minmax ise ekli ("ANKARA BİLİM ÜNİVERSİTESİ (ANKARA)");
 * sondaki parantezli eki ve fazla boşlukları atarak ikisini eşitle.
 */
function uniAnahtar(ad) {
  return ad.replace(/\s*\([^)]*\)\s*$/, "").replace(/\s+/g, " ").trim();
}

function sehirCikar(uniAd) {
  const m = /\(([^)]+)\)\s*$/.exec(uniAd);
  if (!m) return "";
  const ic = m[1].trim();
  if (/^KKTC/i.test(ic)) return ic.replace(/^KKTC-?/i, "KKTC / ");
  return ic;
}

async function mevcut(ad) {
  try {
    return JSON.parse(await readFile(join(CIKTI, ad), "utf8"));
  } catch {
    return null;
  }
}

async function yaz(ad, veri) {
  await writeFile(join(CIKTI, ad), JSON.stringify(veri) + "\n");
  const n = Array.isArray(veri)
    ? `${veri.length} kayıt`
    : `${Object.keys(veri).length} anahtar`;
  console.log(`  ✓ ${ad} (${n})`);
}

async function main() {
  console.log("ÖSYM DGS ayrıştırıcı\n");

  const t1 = await parseTablo1();
  const mm = await parseMinmax(t1?.kodMap);
  const kosullarParsed = await parseKosullar();
  const t2 = await parseTablo2();

  if (!mm) {
    console.log(
      "minmax-2025.pdf bulunamadı. scripts/README.md'deki kaynakları indir.\n" +
        "Mevcut örnek JSON'lar korunuyor."
    );
    return;
  }
  console.log(`  · minmax: ${mm.programlar.length} program`);
  console.log(`  · tablo1: ${t1 ? t1.kodMap.size + " kod" : "yok"}`);
  console.log(`  · tablo2: ${t2 ? t2.length + " blok" : "yok"}`);
  console.log(`  · koşullar: ${kosullarParsed ? kosullarParsed.length : "yok"}\n`);

  if (process.env.DEBUG_SLUG && t2) {
    const hedef = process.env.DEBUG_SLUG;
    t2.forEach((b, i) => {
      if (b.onlisans.some((o) => slug(o.ad) === hedef)) {
        console.log(
          `  blok#${i}: [${b.onlisans.map((o) => o.ad).join(" | ")}] => ` +
            `[${b.lisans.map((l) => l.ad).join(" | ")}]`
        );
      }
    });
  }

  if (process.env.DEBUG && t2) {
    const ilk = Number(process.env.DEBUG_FROM ?? 0);
    for (const b of t2.slice(ilk, ilk + 8)) {
      console.log(
        `  [blok] önlisans(${b.onlisans.length}): ${b.onlisans.slice(0, 4).map((o) => o.ad).join(" | ")}` +
          `${b.onlisans.length > 4 ? " …" : ""}`
      );
      console.log(
        `         lisans(${b.lisans.length}): ${b.lisans.slice(0, 4).map((l) => l.ad).join(" | ")}` +
          `${b.lisans.length > 4 ? " …" : ""}\n`
      );
    }
  }

  // --- üniversiteler ---
  const uniMap = new Map();
  for (const ad of mm.uniAdlari) {
    const id = slug(ad);
    let tur = t1?.uniTur.get(uniAnahtar(ad)) ?? "";
    if (!tur) tur = /KKTC/i.test(ad) ? "KKTC" : "Devlet";
    uniMap.set(ad, { id, ad, sehir: sehirCikar(ad), tur });
  }
  const universiteler = [...uniMap.values()].sort((a, b) => a.ad.localeCompare(b.ad, "tr"));

  // --- ön lisans alanları, lisans alanları, geçişler (kompakt) ---
  // gecisler:  { onlisansAlanId -> [lisansAlanKodu, ...] }
  // lisansAlanlari: [{ kod, ad, puanTuru }]   (Tablo-2'deki hedef programlar)
  const onlisansMap = new Map(); // id -> ad
  const lisansAlanMap = new Map(); // kod -> {kod, ad, puanTuru}
  const gecisMap = new Map(); // onlisansAlanId -> Set(lisansAlanKodu)
  const alanKoduHedefleri = new Map(); // lisansAlanKodu -> Set(onlisansAlanId)

  for (const blok of t2 ?? []) {
    const kodlar = blok.lisans
      .filter((l) => /^\d{3,4}$/.test(l.alanKodu))
      .map((l) => {
        if (!lisansAlanMap.has(l.alanKodu))
          lisansAlanMap.set(l.alanKodu, {
            kod: l.alanKodu,
            ad: l.ad,
            puanTuru: l.puanTuru,
          });
        return l.alanKodu;
      });
    for (const o of blok.onlisans) {
      if (!o.ad || o.ad.length < 2) continue;
      const id = slug(o.ad);
      if (!id) continue;
      if (!onlisansMap.has(id)) onlisansMap.set(id, o.ad);
      if (!gecisMap.has(id)) gecisMap.set(id, new Set());
      for (const k of kodlar) {
        gecisMap.get(id).add(k);
        if (!alanKoduHedefleri.has(k)) alanKoduHedefleri.set(k, new Set());
        alanKoduHedefleri.get(k).add(id);
      }
    }
  }

  const onlisansAlanlari = [...onlisansMap.entries()]
    .map(([id, ad]) => ({ id, ad }))
    .sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
  const lisansAlanlari = [...lisansAlanMap.values()].sort((a, b) =>
    a.ad.localeCompare(b.ad, "tr")
  );
  const gecisler = {};
  for (const [id, set] of [...gecisMap.entries()].sort())
    gecisler[id] = [...set].sort();

  // --- koşullar ---
  const kosullar =
    kosullarParsed && kosullarParsed.length
      ? kosullarParsed
      : (await mevcut("kosullar.json")) ?? [];

  // --- lisans programları ---
  const lisansProgramlari = mm.programlar.map((p) => {
    const uni = uniMap.get(p.universiteAd);
    const t1k = t1?.kodMap.get(p.kod);
    return {
      kod: p.kod,
      universiteId: uni?.id ?? slug(p.universiteAd),
      fakulte: p.fakulte,
      ad: p.ad,
      puanTuru: p.puanTuru,
      ogretimTuru: p.ogretimTuru,
      lisansAlanKodu: t1k?.lisansAlanKodu ?? null,
      guncel: p.guncel,
      gecmis: p.gecmis,
      kosulKodlari: t1k?.bakinizlar ?? [],
    };
  });

  // kaç programın geçiş bağı kurulabildi?
  const bagli = lisansProgramlari.filter(
    (p) => p.lisansAlanKodu && alanKoduHedefleri.has(p.lisansAlanKodu)
  ).length;

  // hesaplama.json burada YAZILMAZ: formül ve katsayılar DGS başvuru
  // kılavuzundan (Tablo-A) elle girilir. Ayrıntı: scripts/README.md.

  // --- yaz ---
  console.log("Yazılıyor:");
  await yaz("universiteler.json", universiteler);
  await yaz("onlisans-alanlari.json", onlisansAlanlari);
  await yaz("lisans-alanlari.json", lisansAlanlari);
  await yaz("gecisler.json", gecisler);
  await yaz("kosullar.json", kosullar);
  await yaz("lisans-programlari.json", lisansProgramlari);

  const tabanli = lisansProgramlari.filter((p) => p.guncel.tabanPuan != null).length;
  console.log(
    `\nBitti. ${lisansProgramlari.length} program ` +
      `(${tabanli} taban puanlı, ${bagli} geçiş bağlı), ` +
      `${universiteler.length} üniversite, ${onlisansAlanlari.length} ön lisans alanı, ` +
      `${lisansAlanlari.length} lisans alanı, ${Object.keys(gecisler).length} geçiş anahtarı.`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
