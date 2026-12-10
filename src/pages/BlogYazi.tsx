import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { marked } from "marked";
import { tarihYaz, yaziBul, yazilar } from "@/lib/blog";
import { useSayfaBasligi } from "@/lib/sayfaBasligi";

export default function BlogYazi() {
  const { slug } = useParams();
  const yazi = yaziBul(slug);
  const navigate = useNavigate();
  useSayfaBasligi(yazi ? yazi.baslik : "Yazı bulunamadı");

  // Yazılar sitenin kendi deposundaki .md dosyalarıdır (dışarıdan gelen metin değil),
  // bu yüzden HTML'e çevrilmiş hâli doğrudan basılabilir.
  const html = useMemo(() => (yazi ? (marked.parse(yazi.icerik) as string) : ""), [yazi]);

  if (!yazi) {
    return (
      <div className="durum bos-sonuc">
        Bu yazı bulunamadı. <Link to="/blog">Tüm yazılara dön</Link>
      </div>
    );
  }

  const sira = yazilar.indexOf(yazi);
  const yeni = yazilar[sira - 1];
  const eski = yazilar[sira + 1];

  // Yazı içindeki site içi bağlantılar (/bolum-bul gibi) sayfayı yeniden yüklemesin.
  function tikla(e: React.MouseEvent<HTMLDivElement>) {
    const a = (e.target as HTMLElement).closest("a");
    const href = a?.getAttribute("href");
    if (!a || !href || !href.startsWith("/") || href.startsWith("//")) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(href);
  }

  return (
    <article className="blog-yazi">
      <p className="etiket-mono">
        <Link to="/blog" className="vurgu">
          ← Blog
        </Link>
      </p>
      <header className="blog-yazi-bas">
        <h1>{yazi.baslik}</h1>
        <p className="etiket-mono">
          <time dateTime={yazi.tarih}>{tarihYaz(yazi.tarih)}</time> · {yazi.okumaDk} dk okuma
        </p>
        {yazi.etiketler.length > 0 && (
          <div className="etiketler">
            {yazi.etiketler.map((e) => (
              <Link key={e} to={`/blog?etiket=${encodeURIComponent(e)}`} className="etiket">
                {e}
              </Link>
            ))}
          </div>
        )}
      </header>

      <div className="yazi-govde" onClick={tikla} dangerouslySetInnerHTML={{ __html: html }} />

      {(yeni || eski) && (
        <nav className="blog-gezinme" aria-label="Diğer yazılar">
          {eski ? (
            <Link to={`/blog/${eski.slug}`}>
              <span className="etiket-mono">← Önceki</span>
              {eski.baslik}
            </Link>
          ) : (
            <span />
          )}
          {yeni && (
            <Link to={`/blog/${yeni.slug}`} className="sag">
              <span className="etiket-mono">Sonraki →</span>
              {yeni.baslik}
            </Link>
          )}
        </nav>
      )}
    </article>
  );
}
