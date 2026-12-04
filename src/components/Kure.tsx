import { useEffect, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import type { SehirNoktasi } from "@/lib/sehirKonum";

interface Props {
  noktalar: SehirNoktasi[];
  /** 0 → uzaktan yörünge, 1 → Türkiye'ye yakın. Her karede okunur. */
  ilerleme: MutableRefObject<number>;
  /** Seçili şehir (beyaz yanar). */
  secili?: string | null;
  /** Bir şehir noktasına tıklanınca çağrılır. */
  onSehirSec?: (sehir: string) => void;
}

const VURGU = 0x5fd4ff;
const TR_ENLEM = THREE.MathUtils.degToRad(38.6);
const TR_BOYLAM = THREE.MathUtils.degToRad(33.5);

/** Enlem/boylamı birim kürede bir noktaya çevirir (boylam 0 → +z). */
function konum(enlem: number, boylam: number, r = 1) {
  const e = THREE.MathUtils.degToRad(enlem);
  const b = THREE.MathUtils.degToRad(boylam);
  return new THREE.Vector3(
    r * Math.cos(e) * Math.sin(b),
    r * Math.sin(e),
    r * Math.cos(e) * Math.cos(b)
  );
}

/** Kaba dış hatlar (enlem, boylam) — süs amaçlı, harita doğruluğunda değil. */
const HATLAR: [number, number][][] = [
  [
    [41.7, 26.3], [42.0, 27.5], [41.98, 28.0], [41.2, 29.1], [41.1, 30.3],
    [41.2, 31.4], [41.6, 32.3], [42.0, 33.4], [42.02, 35.0], [41.6, 36.0],
    [41.3, 36.6], [41.1, 37.9], [41.0, 39.7], [41.5, 41.5], [41.2, 42.8],
    [41.0, 43.4], [40.4, 43.6], [40.0, 44.4], [39.6, 44.8], [39.4, 44.3],
    [38.8, 44.3], [38.0, 44.4], [37.3, 44.8], [37.1, 44.3], [37.2, 43.0],
    [37.1, 42.3], [36.8, 41.0], [36.7, 39.8], [36.7, 38.2], [36.85, 37.0],
    [36.2, 36.7], [35.8, 36.2], [36.3, 35.8], [36.6, 36.1], [36.8, 35.5],
    [36.8, 34.6], [36.2, 33.6], [36.0, 32.8], [36.5, 32.0], [36.85, 30.7],
    [36.3, 30.5], [36.2, 29.6], [36.6, 28.6], [36.8, 27.6], [37.3, 27.3],
    [37.9, 27.2], [38.4, 26.3], [38.7, 26.9], [39.3, 26.7], [39.5, 26.1],
    [40.1, 26.2], [40.4, 26.2], [40.6, 26.0], [40.8, 26.0], [41.3, 26.3],
  ],
  [
    [40.95, 27.5], [40.95, 28.8], [40.75, 29.9], [40.4, 29.1], [40.35, 27.8],
    [40.4, 27.0],
  ],
  [
    [35.2, 32.3], [35.4, 32.9], [35.35, 33.9], [35.65, 34.55], [35.2, 33.95],
    [34.95, 34.05], [34.6, 33.0], [34.7, 32.4],
  ],
];

const yumusat =(t: number) => t * t * (3 - 2 * t);
const aralik = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));

export default function Kure({ noktalar, ilerleme, secili = null, onSehirSec }: Props) {
  const kapRef = useRef<HTMLDivElement>(null);
  // Sahneyi baştan kurmamak için seçim ve geri çağırma ref'te tutulur.
  const seciliRef = useRef(secili);
  const secRef = useRef(onSehirSec);
  seciliRef.current = secili;
  secRef.current = onSehirSec;

  useEffect(() => {
    const kap = kapRef.current;
    if (!kap) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return; // WebGL yoksa sahne sessizce boş kalır; HUD yine çalışır.
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    kap.appendChild(renderer.domElement);

    const sahne = new THREE.Scene();
    const kamera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

    // Dış grup enlemi, iç grup boylamı çevirir → kuzey hep yukarıda kalır.
    const egim = new THREE.Group();
    const donus = new THREE.Group();
    egim.add(donus);
    sahne.add(egim);

    // Gövde: arkadaki çizgileri örten mat siyah küre.
    donus.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.995, 64, 64),
        new THREE.MeshBasicMaterial({ color: 0x050505 })
      )
    );

    // Enlem / boylam ızgarası.
    const izgara: number[] = [];
    for (let en = -75; en <= 75; en += 15) {
      for (let bo = 0; bo < 360; bo += 3) {
        izgara.push(...konum(en, bo).toArray(), ...konum(en, bo + 3).toArray());
      }
    }
    for (let bo = 0; bo < 360; bo += 15) {
      for (let en = -90; en < 90; en += 3) {
        izgara.push(...konum(en, bo).toArray(), ...konum(en + 3, bo).toArray());
      }
    }
    const izgaraGeo = new THREE.BufferGeometry();
    izgaraGeo.setAttribute("position", new THREE.Float32BufferAttribute(izgara, 3));
    const izgaraMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.11,
    });
    donus.add(new THREE.LineSegments(izgaraGeo, izgaraMat));

    // Türkiye, Marmara ve Kıbrıs'ın sadeleştirilmiş kıyı/sınır hattı.
    const inceMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
    });
    for (const hat of HATLAR) {
      const geo = new THREE.BufferGeometry().setFromPoints(
        hat.map(([en, bo]) => konum(en, bo, 1.001))
      );
      donus.add(new THREE.LineLoop(geo, inceMat));
    }

    // Atmosfer: kenarlarda parlayan ince bir hale.
    const hale = new THREE.Mesh(
      new THREE.SphereGeometry(1.06, 64, 64),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        uniforms: { renk: { value: new THREE.Color(0x6f8fbf) } },
        vertexShader: `
          varying vec3 vN;
          void main() {
            vN = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 renk;
          varying vec3 vN;
          void main() {
            float k = pow(0.62 - dot(vN, vec3(0.0, 0.0, 1.0)), 3.0);
            gl_FragColor = vec4(renk, clamp(k, 0.0, 1.0) * 0.9);
          }`,
      })
    );
    sahne.add(hale);

    // Üniversite şehirleri: nokta + yüzeyden yükselen ince çubuk.
    const noktaMat = new THREE.MeshBasicMaterial({
      color: VURGU,
      transparent: true,
      opacity: 0,
    });
    const cubukMat = new THREE.LineBasicMaterial({
      color: VURGU,
      transparent: true,
      opacity: 0,
    });
    const seciliMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true });
    const noktaGeo = new THREE.SphereGeometry(1, 12, 12);
    const vurusMat = new THREE.MeshBasicMaterial({ visible: false });
    const noktaMeshleri = new Map<string, THREE.Mesh>();
    const vuruslar: THREE.Mesh[] = [];
    const cubuk: number[] = [];
    for (const n of noktalar) {
      const p = konum(n.enlem, n.boylam, 1.002);
      const m = new THREE.Mesh(noktaGeo, noktaMat);
      m.position.copy(p);
      m.scale.setScalar(0.0022 + 0.0008 * Math.sqrt(n.sayi));
      donus.add(m);
      noktaMeshleri.set(n.sehir, m);
      // Görünmez, daha büyük tıklama alanı: küçük noktayı tutturmak kolay olsun.
      const v = new THREE.Mesh(noktaGeo, vurusMat);
      v.position.copy(p);
      v.scale.setScalar(0.009);
      v.userData.sehir = n.sehir;
      donus.add(v);
      vuruslar.push(v);
      const boy = 1.004 + 0.012 * Math.sqrt(n.sayi);
      cubuk.push(...p.toArray(), ...konum(n.enlem, n.boylam, boy).toArray());
    }
    const cubukGeo = new THREE.BufferGeometry();
    cubukGeo.setAttribute("position", new THREE.Float32BufferAttribute(cubuk, 3));
    donus.add(new THREE.LineSegments(cubukGeo, cubukMat));

    // Yörünge halkası: küreyle dönmez, yaklaştıkça kaybolur.
    const yorungeEgri = new THREE.EllipseCurve(0, 0, 1.75, 1.75, 0, Math.PI * 2);
    const yorungeGeo = new THREE.BufferGeometry().setFromPoints(
      yorungeEgri.getPoints(200).map((v) => new THREE.Vector3(v.x, 0, v.y))
    );
    const yorungeMat = new THREE.LineBasicMaterial({
      color: VURGU,
      transparent: true,
      opacity: 0.55,
    });
    const yorunge = new THREE.LineLoop(yorungeGeo, yorungeMat);
    yorunge.rotation.set(0.32, 0, -0.42);
    sahne.add(yorunge);

    // Yörüngede dolaşan küçük uydu.
    const uydu = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 12, 12),
      new THREE.MeshBasicMaterial({ color: VURGU, transparent: true })
    );
    yorunge.add(uydu);

    // Yıldızlar.
    const yildiz: number[] = [];
    for (let i = 0; i < 900; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(30 + Math.random() * 20);
      yildiz.push(v.x, v.y, v.z);
    }
    const yildizGeo = new THREE.BufferGeometry();
    yildizGeo.setAttribute("position", new THREE.Float32BufferAttribute(yildiz, 3));
    sahne.add(
      new THREE.Points(
        yildizGeo,
        new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.06,
          transparent: true,
          opacity: 0.55,
          sizeAttenuation: true,
        })
      )
    );

    // Boyut.
    const boyutla = () => {
      const { clientWidth: g, clientHeight: y } = kap;
      if (!g || !y) return;
      renderer.setSize(g, y, false);
      kamera.aspect = g / y;
      kamera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(boyutla);
    ro.observe(kap);
    boyutla();

    const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let serbest = -TR_BOYLAM - 2.2; // ilerleme 0'dayken kendi kendine dönen açı
    let uyduAci = 0;
    let gorunur = true;
    let kare = 0;
    let onceki = performance.now();

    const io = new IntersectionObserver(([g]) => {
      gorunur = g.isIntersecting;
    });
    io.observe(kap);

    // Tıklama: noktalar yeterince göründüğünde ışın atıp şehri bul.
    let tiklanabilir = false;
    const isin = new THREE.Raycaster();
    const fare = new THREE.Vector2();
    const sehirBul = (e: MouseEvent): string | null => {
      if (!tiklanabilir) return null;
      const r = renderer.domElement.getBoundingClientRect();
      fare.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      isin.setFromCamera(fare, kamera);
      const vurus = isin.intersectObjects(vuruslar, false)[0];
      return (vurus?.object.userData.sehir as string | undefined) ?? null;
    };
    const tikla = (e: MouseEvent) => {
      const s = sehirBul(e);
      if (s) secRef.current?.(s);
    };
    const gezin = (e: PointerEvent) => {
      renderer.domElement.style.cursor = sehirBul(e) ? "pointer" : "";
    };
    renderer.domElement.addEventListener("click", tikla);
    renderer.domElement.addEventListener("pointermove", gezin);

    const ciz = (simdi: number) => {
      kare = requestAnimationFrame(ciz);
      const dt = Math.min(0.05, (simdi - onceki) / 1000);
      onceki = simdi;
      if (!gorunur) return;

      const p = ilerleme.current;
      const yaklas = yumusat(aralik(p, 0.05, 0.85));

      if (!azHareket) {
        serbest += dt * 0.12 * (1 - yaklas);
        uyduAci += dt * 0.5;
      }
      // Serbest açıdan Türkiye'ye en kısa yoldan dön.
      const hedef = -TR_BOYLAM;
      let fark = (hedef - serbest) % (Math.PI * 2);
      if (fark > Math.PI) fark -= Math.PI * 2;
      if (fark < -Math.PI) fark += Math.PI * 2;
      donus.rotation.y = serbest + fark * yaklas;
      egim.rotation.x = THREE.MathUtils.lerp(0.28, TR_ENLEM, yaklas);

      // Dar (dikey) ekranda yatay görüş azalır: küre ve Türkiye taşmasın diye
      // kamerayı en-boy oranına göre geri çek.
      const a = kamera.aspect;
      const tanY = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2));
      const uzak = Math.max(5.2, 1.45 / (a * tanY));
      const yakin = 1 + 0.7 * Math.max(1, 0.75 / a);
      kamera.position.set(0, THREE.MathUtils.lerp(0, -0.04, yaklas), THREE.MathUtils.lerp(uzak, yakin, yaklas));
      // Dikey ekranda Türkiye'yi biraz yukarı al: alttaki panel/metin örtmesin.
      const asagiBak = a < 0.8 ? -0.16 : 0.02;
      kamera.lookAt(0, THREE.MathUtils.lerp(0, asagiBak, yaklas), 0);

      const yorungeGor = 1 - aralik(p, 0.15, 0.45);
      yorungeMat.opacity = 0.55 * yorungeGor;
      (uydu.material as THREE.MeshBasicMaterial).opacity = yorungeGor;
      uydu.position.set(Math.cos(uyduAci) * 1.75, 0, Math.sin(uyduAci) * 1.75);
      yorunge.visible = yorungeGor > 0.01;

      const noktaGor = aralik(p, 0.35, 0.7);
      noktaMat.opacity = noktaGor;
      seciliMat.opacity = noktaGor;
      tiklanabilir = noktaGor > 0.6;
      for (const [sehir, m] of noktaMeshleri) {
        m.material = sehir === seciliRef.current ? seciliMat : noktaMat;
      }
      cubukMat.opacity = 0.8 * noktaGor;
      inceMat.opacity = 0.55 * aralik(p, 0.4, 0.85);

      renderer.render(sahne, kamera);
    };
    kare = requestAnimationFrame(ciz);

    return () => {
      cancelAnimationFrame(kare);
      renderer.domElement.removeEventListener("click", tikla);
      renderer.domElement.removeEventListener("pointermove", gezin);
      seciliMat.dispose();
      ro.disconnect();
      io.disconnect();
      sahne.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [noktalar, ilerleme]);

  return <div ref={kapRef} className="kure" aria-hidden="true" />;
}
