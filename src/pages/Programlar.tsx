import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useVeri } from "@/lib/useVeri";
import { BosSonuc, Hata, Yukleniyor } from "@/components/Durum";
import ProgramKarti from "@/components/ProgramKarti";
import type { LisansProgram, VeriSeti } from "@/types";

const LIMIT = 120;

export default function Programlar() {
  const { veri, yukleniyor, hata } = useVeri();
  const [ara, setAra] = useState("");
  const [uniId, setUniId] = useState("");
  const [gruplu, setGruplu] = useState(true);
  const [limit, setLimit] = useState(LIMIT);

  const q = ara.trim().toLocaleLowerCase("tr");
  const aktifFiltre = q.length >= 2 || uniId !== "";

  const filtreli = useMemo(() => {
    if (!veri || !aktifFiltre) return [];
    const uniById = new Map(veri.universiteler.map((u) => [u.id, u]));
    return veri.lisansProgramlari.filter((p) => {
      if (uniId && p.universiteId !== uniId) return false;
      if (!q) return true;
      const u = uniById.get(p.universiteId);
      const havuz =
        `${p.ad} ${p.fakulte} ${u?.ad ?? ""} ${u?.sehir ?? ""} ${p.kod}`.toLocaleLowerCase(
          "tr"
        );
      return havuz.includes(q);
    });
  }, [veri, q, uniId, aktifFiltre]);

  if (yukleniyor) return <Yukleniyor />;
  if (hata || !veri) return <Hata mesaj={hata ?? "Veri yok"} />;

  const gorunen = filtreli.slice(0, limit);

  return (
    <>
      <h1>Üniversite & Program Arama</h1>
      <p className="aciklama">
        DGS ile öğrenci alan{" "}
        <strong>{veri.lisansProgramlari.length.toLocaleString("tr")}</strong>{" "}
        lisans programını üniversite, bölüm adı, şehir veya program koduna göre
        ara. Taban puanlar 2025 DGS yerleştirme sonuçlarıdır.
      </p>

      <form className="filtre-form" onSubmit={(e) => e.preventDefault()}>
        <label className="genis">
          Ara
          <input
            type="search"
            placeholder="örn. bilgisayar mühendisliği, İstanbul, 102210277"
            value={ara}
            onChange={(e) => setAra(e.target.value)}
          />
        </label>
        <label>
          Üniversite
          <select value={uniId} onChange={(e) => setUniId(e.target.value)}>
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
            onChange={(e) => setGruplu(e.target.checked)}
          />
          Üniversiteye göre grupla
        </label>
      </form>

      {!aktifFiltre ? (
        <BosSonuc mesaj="Aramaya başla veya bir üniversite seç (en az 2 harf)." />
      ) : filtreli.length === 0 ? (
        <BosSonuc mesaj="Eşleşen program yok." />
      ) : (
        <>
          <p className="sonuc-sayisi">
            {filtreli.length.toLocaleString("tr")} program
            {limit < filtreli.length ? ` · ilk ${limit} gösteriliyor` : ""}
          </p>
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
            {g.uni && <span className="grup-alt"> · {g.uni.sehir} · {g.uni.tur}</span>}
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
