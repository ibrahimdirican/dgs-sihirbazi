/** Kontenjan/yerleşen oranını gösteren minimal doluluk çubuğu. */
export default function DolulukCubugu({
  kontenjan,
  yerlesen,
}: {
  kontenjan: number;
  yerlesen: number | null;
}) {
  if (yerlesen == null || kontenjan <= 0) return null;

  const oran = yerlesen / kontenjan;
  const yuzde = Math.round(oran * 100);
  const genislik = Math.max(0, Math.min(100, oran * 100));

  return (
    <div className="doluluk" title={`${yerlesen} / ${kontenjan} kontenjan doldu`}>
      <div className="doluluk-ust">
        <span>Doluluk</span>
        <span>
          {yerlesen}/{kontenjan} · %{yuzde}
        </span>
      </div>
      <div
        className="doluluk-iz"
        role="meter"
        aria-valuenow={yuzde}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Kontenjan doluluk oranı"
      >
        <div className="doluluk-dolu" style={{ width: `${genislik}%` }} />
      </div>
    </div>
  );
}
