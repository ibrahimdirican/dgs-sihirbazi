import { Link, useSearchParams } from "react-router-dom";
import SayfaBaslik from "@/components/SayfaBaslik";
import { tarihYaz, yazilar } from "@/lib/blog";

export default function Blog() {
  const [params, setParams] = useSearchParams();
  const secili = params.get("etiket");
  const tumEtiketler = [...new Set(yazilar.flatMap((y) => y.etiketler))].sort((a, b) =>
    a.localeCompare(b, "tr")
  );
  const liste = secili ? yazilar.filter((y) => y.etiketler.includes(secili)) : yazilar;

  return (
    <>
      <SayfaBaslik yol="/blog" no="06" etiket="Blog" baslik="Blog">
        DGS hazırlığı, puan hesaplama ve tercih dönemi üzerine yazılar.
      </SayfaBaslik>

      {tumEtiketler.length > 0 && (
        <div className="blog-etiketler" role="group" aria-label="Etikete göre süz">
          <button
            type="button"
            className={!secili ? "aktif" : undefined}
            aria-pressed={!secili}
            onClick={() => setParams({})}
          >
            Tümü
          </button>
          {tumEtiketler.map((e) => (
            <button
              key={e}
              type="button"
              className={secili === e ? "aktif" : undefined}
              aria-pressed={secili === e}
              onClick={() => setParams({ etiket: e })}
            >
              {e}
            </button>
          ))}
        </div>
      )}

      {liste.length === 0 ? (
        <div className="durum bos-sonuc">Henüz yazı yok.</div>
      ) : (
        <ol className="blog-liste">
          {liste.map((y) => (
            <li key={y.slug}>
              <article className="blog-kart">
                <p className="etiket-mono">
                  <time dateTime={y.tarih}>{tarihYaz(y.tarih)}</time> · {y.okumaDk} dk okuma
                </p>
                <h2>
                  <Link to={`/blog/${y.slug}`}>{y.baslik}</Link>
                </h2>
                {y.ozet && <p className="blog-ozet">{y.ozet}</p>}
                {y.etiketler.length > 0 && (
                  <div className="etiketler">
                    {y.etiketler.map((e) => (
                      <span key={e} className="etiket">
                        {e}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
