/**
 * Derlemede her sayfanın hazır HTML'ini üretmek için (scripts/sayfalari-uret.mjs).
 * Tarayıcıya gönderilmez.
 */
import { renderToString } from "react-dom/server";
import {
  StaticRouterProvider,
  createStaticHandler,
  createStaticRouter,
} from "react-router-dom/server";
import { routes } from "@/routes";
import { okuyucuAyarla, veriYukle } from "@/lib/data";
import { yazilar } from "@/lib/blog";
import { SAYFA_META, adres, headEtiketleri, metaAl, tamBaslik } from "@/lib/seo";

const isleyici = createStaticHandler(routes);

export interface Yol {
  yol: string;
  /** Site haritasında yer alsın mı? */
  harita: boolean;
  tarih?: string;
}

/** Veriyi yükler ve üretilecek bütün adresleri döndürür. */
export async function hazirla(oku: (dosya: string) => Promise<unknown>): Promise<Yol[]> {
  okuyucuAyarla(oku);
  const veri = await veriYukle();
  return [
    ...Object.entries(SAYFA_META).map(([yol, m]) => ({ yol, harita: m.dizin !== false })),
    ...yazilar.map((y) => ({ yol: `/blog/${y.slug}`, harita: true, tarih: y.tarih })),
    ...veri.universiteler.map((u) => ({ yol: `/universite/${u.id}`, harita: true })),
  ];
}

export async function uret(yol: string) {
  const baglam = await isleyici.query(new Request(`http://yerel${yol}`));
  if (baglam instanceof Response) throw new Error(`${yol}: beklenmeyen yönlendirme`);
  if (baglam.errors) throw new Error(`${yol}: ${JSON.stringify(baglam.errors)}`);
  metaAl();
  const govde = renderToString(
    <StaticRouterProvider
      router={createStaticRouter(isleyici.dataRoutes, baglam)}
      context={baglam}
      hydrate={false}
    />
  );
  const meta = metaAl();
  if (!meta) throw new Error(`${yol}: sayfa başlık/açıklama tanımlamıyor`);
  return { govde, baslik: tamBaslik(meta.baslik), head: headEtiketleri(meta, yol) };
}

export { adres };
