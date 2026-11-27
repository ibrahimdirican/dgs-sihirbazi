import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Ana sayfanın hero'sunda duran küçük, sessiz bir 3B obje — marka rengiyle
 * uyumlu, yavaşça dönen çok yüzeyli bir "taş". Salt dekoratif: etkileşim
 * yok, veri taşımıyor, `prefers-reduced-motion` ile dönüş durur.
 * threejs-skills (CloudAI-X) + threejs-react-three-fiber referans alındı;
 * proje React 18 kullandığından @react-three/fiber 8.x / three r169 API'si.
 */
function DonenTas({ renk, dur }: { renk: string; dur: boolean }) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (dur || !ref.current) return;
    ref.current.rotation.x += delta * 0.15;
    ref.current.rotation.y += delta * 0.25;
  });

  return (
    <mesh ref={ref} rotation={[0.4, 0.6, 0]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color={renk}
        emissive={renk}
        emissiveIntensity={0.12}
        roughness={0.35}
        metalness={0.25}
        flatShading
      />
    </mesh>
  );
}

export default function HeroNesne3D() {
  const [renk, setRenk] = useState("#2563eb");
  const [azaltilmisHareket, setAzaltilmisHareket] = useState(false);

  useEffect(() => {
    // CSS'teki --marka değişkenini oku (açık/koyu tema zaten orada çözülüyor).
    const deger = getComputedStyle(document.documentElement)
      .getPropertyValue("--marka")
      .trim();
    if (deger) setRenk(deger);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setAzaltilmisHareket(mq.matches);
    const onChange = () => setAzaltilmisHareket(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [0, 0, 4], fov: 40 }}
      style={{ pointerEvents: "none" }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 3, 2]} intensity={1.1} />
      <directionalLight position={[-3, -2, -1]} intensity={0.3} />
      <DonenTas renk={renk} dur={azaltilmisHareket} />
    </Canvas>
  );
}
