/* Header tab Detail Kapal: ORENTARA 3D berlayar pelan di laut senja */
import { createStage, ship } from "./ship-stage.js?v=23";

const el = document.getElementById("hero3d");
const stage = createStage(el, { exposure: 0.62, sunPolar: 50, sunAzimuth: 225 });
const { camera } = stage;
const target = ship(46, 0, 9);
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

stage.ready.then(() => el.classList.add("ready")).catch((e) => console.error(e));

// berhenti merender saat header tidak terlihat
new IntersectionObserver((en) => stage.setRunning(en[0].isIntersecting)).observe(el);

stage.onFrame((dt, t) => {
  const k = stage.fit();
  const a = reduce ? 0.9 : 0.9 + Math.sin(t * 0.05) * 0.35; // ayunan kamera pelan di sisi kanan-depan kapal
  const r = 150 * k;
  camera.position.set(target.x + Math.cos(a) * r, 17 + 6 * k + Math.sin(t * 0.3) * 0.4, target.z + Math.sin(a) * r);
  camera.lookAt(target.x - 34 * (k > 1 ? 0.15 : 1), target.y - 7, target.z + 26 * (k > 1 ? 0.15 : 1));
});
