import type { ReactNode } from "react";
import { SAYFA_META, useSayfaMeta } from "@/lib/seo";

interface Props {
  /** Sayfanın adresi; sekme başlığı ve açıklaması SAYFA_META'dan alınır. */
  yol: string;
  no: string;
  etiket: string;
  baslik: string;
  children?: ReactNode;
}

/** Tüm iç sayfalarda aynı panel tarzı başlık: "02 / BÖLÜM BUL". */
export default function SayfaBaslik({ yol, no, etiket, baslik, children }: Props) {
  useSayfaMeta(SAYFA_META[yol]);
  return (
    <header className="sayfa-baslik">
      <span className="arti arti-sol" aria-hidden="true" />
      <span className="arti arti-sag" aria-hidden="true" />
      <p className="etiket-mono vurgu">
        {no} / {etiket}
      </p>
      <h1>{baslik}</h1>
      {children && <div className="aciklama">{children}</div>}
    </header>
  );
}
