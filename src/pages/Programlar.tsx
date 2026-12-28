import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAdresFiltre } from "@/lib/useAdresFiltre";
import { useVeri } from "@/lib/useVeri";
import { BosSonuc, Hata, Yukleniyor } from "@/components/Durum";
import ProgramKarti from "@/components/ProgramKarti";
import SayfaBaslik from "@/components/SayfaBaslik";
import { universiteSehri } from "@/lib/sehirKonum";
import type { LisansProgram, VeriSeti } from "@/types";

const LIMIT = 120;
const FILTRELER = ["ara", "sehir", "uni", "grup"] as const;

/** Hızlı arama düğmeleri: veride en çok programı olan bölümler (parantezli ekler hariç). */
function enCokBolumler(programlar: LisansProgram[], adet = 10): string[] {
  const sayac = new Map<string, number>();
  for (const p of programlar) {
    const ad = p.ad.replace(/\s*\(.*$/, "").trim();
    sayac.set(ad, (sayac.get(ad) ?? 0) + 1);
  }
  return [...sayac]
    .sort((a, b) => b[1] - a[1])
    .slice(0, adet)
    .map(([ad]) => ad);
}

export default function Programlar() {
  const { veri, yukleniyor, hata } = useVeri();
  const [filtre, degistir] = useAdresFiltre(FILTRELER);
  const { ara, uni: uniId, sehir } = filtre;
  const gruplu = filtre.grup !== "yok";
  const [limit, setLimit] = useState(LIMIT);
  // Filtre değişince liste baştan başlasın.
  useEffect(() => setLimit(LIMIT), [filtre]);

  const q = ara.trim().toLocaleLowerCase("tr");
  const aktifFiltre = q.length >= 2 || uniId !== "" || sehir !== "";

  const populer = useMemo(() => (veri ? enCokBolumler(veri.lisansProgramlari) : []), [veri]);

  const sehirById = useMemo(
    () => new Map(veri?.universiteler.map((u) => [u.id, universiteSehri(u) ?? ""]) ?? []),
    [veri]
  );
  const sehirler = useMemo(
    () => [...new Set([...sehirById.values()].filter(Boolean))].sort((a, b) => a.localeCompare(b, "tr")),
    [sehirById]
  );

  const filtreli = useMemo(() => {
    if (!veri || !aktifFiltre) return [];
    const uniById = new Map(veri.universiteler.map((u) => [u.id, u]));
    const kelimeler = q.split(/\s+/);
    return veri.lisansProgramlari.filter((p) => {
      if (uniId && p.universiteId !== uniId) return false;
      if (sehir && sehirById.get(p.universiteId) !== sehir) return false;
      if (!q) return true;
      const u = uniById.get(p.universiteId);
      const havuz =
        `${p.ad} ${p.fakulte} ${u?.ad ?? ""} ${sehirById.get(p.universiteId) ?? ""} ${p.kod}`.toLocaleLowerCase(
          "tr"
        );
      return kelimeler.every((k) => havuz.includes(k));
    });
  }, [veri, q, uniId, sehir, sehirById, aktifFiltre]);

  if (yukleniyor) return <Yukleniyor />;
  if (hata || !veri) return <Hata mesaj={hata ?? "Veri yok"} />;

  const gorunen = filtreli.slice(0, limit);

  return (
    <>
      <SayfaBaslik yol="/programlar" no="03" etiket="Programlar" baslik="Üniversite ve program ara">
        DGS ile öğrenci alan{" "}
        <strong>{veri.lisansProgramlari.length.toLocaleString("tr")}</strong> lisans programını
        bölüm adı, üniversite, şehir ya da program koduna göre ara.
      </SayfaBaslik>

      <form className="filtre-form" onSubmit={(e) => e.preventDefault()}>
        <label className="genis">
          Ara
          <input
            type="search"
            placeholder="örn. bilgisayar mühendisliği, İstanbul, 106510077"
            value={ara}
            onChange={(e) => degistir({ ara: e.target.value })}
          />
        </label>
        <label>
          Şehir
          <select value={sehir} onChange={(e) => degistir({ sehir: e.target.value })}>
            <option value="">Tümü</option>
            {sehirler.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Üniversite
          <select value={uniId} onChange={(e) => degistir({ uni: e.target.value })}>
            <option value="">Tümü</option>
            {veri.universiteler.map((u) => (
              <option key={u.id} value={u.id}>
                {u.ad}
              </option>
            ))}
          </select>
        </label>
        <label className="onay">
          <input
            type="checkbox"
            checked={gruplu}
            onChange={(e) => degistir({ grup: e.target.checked ? "" : "yok" })}
          />
          Üniversiteye göre grupla
        </label>
      </form>

      <div className="hizli-ara" role="group" aria-label="En çok programı olan bölümler">
        <span className="etiket-mono">En çok program</span>
        {populer.map((b) => (
          <button
            key={b}
            type="button"
            className={ara === b ? "aktif" : undefined}
            aria-pressed={ara === b}
            onClick={() => degistir({ ara: ara === b ? "" : b })}
          >
            {b}
          </button>
        ))}
      </div>

      {!aktifFiltre ? (
        <>
          <BosSonuc mesaj="Aramaya başla, yukarıdan bir bölüm seç ya da şehir / üniversite seç." />
          <details className="ayrinti">
            <summary>Bütün üniversiteler ({veri.universiteler.length})</summary>
            <ul className="alan-liste">
              {veri.universiteler.map((u) => (
                <li key={u.id}>
                  <Link to={`/universite/${u.id}`}>{u.ad}</Link>
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : filtreli.length === 0 ? (
        <BosSonuc mesaj="Eşleşen program yok." />
      ) : (
        <>
          <p className="sonuc-sayisi" role="status">
            {filtreli.length.toLocaleString("tr")} program
            {limit < filtreli.length ? ` · ilk ${limit} gösteriliyor` : ""}
          </p>
          {!gruplu && <h2 className="gorunmez">Programlar</h2>}
          {gruplu ? (
            <GrupluListe programlar={gorunen} veri={veri} />
          ) : (
            <div className="kart-liste">
              {gorunen.map((p) => (
                <ProgramKarti key={p.kod} program={p} veri={veri} />
              ))}
            </div>
          )}
          {limit < filtreli.length && (
            <button
              className="birincil-buton"
              style={{ marginTop: 16 }}
              onClick={() => setLimit((l) => l + LIMIT)}
            >
              Daha fazla göster ({filtreli.length - limit} kaldı)
            </button>
          )}
        </>
      )}
    </>
  );
}

function GrupluListe({
  programlar,
  veri,
}: {
  programlar: LisansProgram[];
  veri: VeriSeti;
}) {
  const gruplar = useMemo(() => {
    const m = new Map<string, LisansProgram[]>();
    for (const p of programlar) {
      const arr = m.get(p.universiteId) ?? [];
      arr.push(p);
      m.set(p.universiteId, arr);
    }
    return [...m.entries()]
      .map(([id, list]) => ({
        uni: veri.universiteler.find((u) => u.id === id),
        id,
        list,
      }))
      .sort((a, b) =>
        (a.uni?.ad ?? a.id).localeCompare(b.uni?.ad ?? b.id, "tr")
      );
  }, [programlar, veri]);

  return (
    <div className="grup-liste">
      {gruplar.map((g) => (
        <section key={g.id} className="grup">
          <h2>
            {g.uni ? (
              <Link to={`/universite/${g.id}`} className="uni-link">
                {g.uni.ad}
              </Link>
            ) : (
              g.id
            )}
            {g.uni && (
              <span className="grup-alt">
                {" "}
                · {universiteSehri(g.uni) ?? "—"} · {g.uni.tur}
              </span>
            )}
          </h2>
          <div className="kart-liste">
            {g.list.map((p) => (
              <ProgramKarti key={p.kod} program={p} veri={veri} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
