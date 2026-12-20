/* ORENTARA · tab Pameran
   Kamera 3D mengikuti scroll melewati 6 babak, lalu rute, angka, dan penutup.
   Teks dan angka dibaca dari data/orentara-data.js (bagian "pameran"). */
import { createStage, ship, THREE } from "./ship-stage.js?v=25";

const D = window.ORENTARA, P = D.pameran;
const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fmt = (v, d) => v.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

/* ---------- isi teks dari data ---------- */
document.querySelectorAll("[data-bind]").forEach((n) => {
  const v = n.dataset.bind.split(".").reduce((o, k) => (o == null ? o : o[k]), D); if (v != null) n.textContent = v;
});
$("#heroAtas").textContent = P.hero.atas;
$("#heroSub").textContent = P.hero.sub;
$("#heroAjak").textContent = P.hero.ajak;
$("#pTitle").innerHTML = [...D.kapal.nama].map((c) => `<span class="ch" aria-hidden="true">${esc(c)}</span>`).join("");

const chapters = $("#chapters");
P.babak.forEach((b, i) => {
  const s = document.createElement("section");
  s.className = "p-chapter " + (i % 2 ? "kanan" : "kiri");
  s.id = "babak" + (i + 1);
  s.innerHTML = `<div class="p-card"><p class="k"><span>${esc(b.kicker)}</span> ${esc(b.label)}</p><h2>${esc(b.judul)}</h2><p>${esc(b.isi)}</p></div>`;
  chapters.append(s);
});
const lines = (arr) => arr.map((t) => `<div class="p-line"><span>${esc(t)}</span></div>`).join("");
$("#briefLines").innerHTML = lines(P.brief);
$("#closeLines").innerHTML = lines(P.penutup);
$("#wordText").textContent = P.jalurKata.repeat(3);
$("#ruteDari").textContent = P.rute.dari;
$("#ruteKe").textContent = P.rute.ke;
$("#ruteJarak").textContent = P.rute.jarak;
$("#ruteWaktu").textContent = P.rute.waktu;
$("#ruteDesc").textContent = `Rute skematis ${P.rute.dari} ke ${P.rute.ke}, ${P.rute.jarak}, ${P.rute.waktu}.`;
// angka langsung tampil lengkap (tanpa animasi hitung)
$("#numbers").innerHTML = P.angka.map((a) => `<div class="p-num"><div class="v">${fmt(a.nilai, a.desimal)}<span class="u">${esc(a.satuan)}</span></div><div class="l">${esc(a.label)}</div></div>`).join("");

/* ---------- panggung 3D ---------- */
const stageEl = $("#stage");
const bar = $("#stageLoad span");
const stage = createStage(stageEl, {
  exposure: 0.5, sunPolar: 48, sunAzimuth: 215, fov: 38,
  onProgress: (e) => { if (e.total) bar.style.width = (e.loaded / e.total) * 100 + "%"; },
});
stage.ready.then(() => $("#stageLoad").classList.add("done")).catch((e) => console.error(e));
const cam = stage.camera;

// titik kamera per babak: [posisi, sasaran] dalam koordinat kapal
const KEYS = [
  [[175, -125, 20], [46, 0, 17]],   // hero: tiga perempat dari haluan kanan
  [[34, -215, 17], [16, 0, 11]],    // 01 lambung: tampak samping penuh
  [[-50, -24, 15], [-4, 0, 12]],    // 02 buritan: nama ORENTARA
  [[58, -50, 64], [58, 0, 8]],      // 03 hatch dari atas
  [[57, -21, 31], [57, 0, 7]],      // 04 muatan dekat
  [[86, -38, 34], [56, 0, 18]],     // 05 crane
  [[152, -42, 22], [98, 0, 12]],    // 06 haluan
  [[48, -270, 150], [48, 0, 4]],    // keluar: kamera naik menjauh
];
const posCurve = new THREE.CatmullRomCurve3(KEYS.map(([p]) => ship(...p)), false, "centripetal");
const tgtCurve = new THREE.CatmullRomCurve3(KEYS.map(([, t]) => ship(...t)), false, "centripetal");

// posisi scroll tempat tiap titik kamera "tiba" (tengah tiap bagian)
let anchors = [];
function measure() {
  const vh = window.innerHeight;
  const hero = $(".p-hero");
  const chs = [...document.querySelectorAll(".p-chapter")];
  const journey = $("#journey");
  anchors = [hero.offsetTop];
  chs.forEach((c) => anchors.push(c.offsetTop + c.offsetHeight / 2 - vh / 2));
  anchors.push(journey.offsetTop + journey.offsetHeight - vh * 0.2);
}
measure();
window.addEventListener("resize", measure);

const smooth = (x) => x * x * (3 - 2 * x);
function frac(y) {
  if (y <= anchors[0]) return 0;
  for (let i = 0; i < anchors.length - 1; i++) {
    if (y < anchors[i + 1]) {
      const f = (y - anchors[i]) / (anchors[i + 1] - anchors[i]);
      return i + smooth(Math.min(Math.max(f, 0), 1));
    }
  }
  return anchors.length - 1;
}

const tmpP = new THREE.Vector3(), tmpT = new THREE.Vector3();
let f = 0, fShown = 0;
stage.onFrame((dt, t) => {
  f = frac(window.scrollY);
  // Pada reduced-motion, kamera langsung mengikuti posisi scroll tanpa goyangan.
  fShown += (f - fShown) * (reduce ? 1 : Math.min(1, dt * 4));
  const u = fShown / (KEYS.length - 1);
  posCurve.getPoint(u, tmpP);
  tgtCurve.getPoint(u, tmpT);
  // layar tegak: mundurkan kamera sepanjang arah pandang
  const k = stage.fit();
  if (k > 1) tmpP.sub(tmpT).multiplyScalar(k).add(tmpT);
  if (!reduce) {
    tmpP.y += Math.sin(t * 0.6) * 0.25;
    tmpP.x += Math.sin(t * 0.13) * (fShown < 0.6 ? 6 : 0.6);
  }
  cam.position.copy(tmpP);
  cam.lookAt(tmpT);
  // hatch dibuka bertahap saat tiba di babak 03, dan tetap terbuka sesudahnya
  stage.holds.forEach((h, i) => stage.setHatch(i, (fShown - 2.55 - i * 0.14) / 0.45));
});

/* ---------- animasi teks & scroll ---------- */
ScrollTrigger.create({
  trigger: "#brief", start: "top+=40% top", end: "max",
  onToggle: (s) => { stage.setRunning(!s.isActive); stageEl.style.visibility = s.isActive ? "hidden" : ""; },
});

gsap.to("#progressBar", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

if (!reduce) {
  // judul muncul huruf per huruf
  gsap.from(".p-title .ch", { yPercent: 115, duration: 1.4, ease: "expo.out", stagger: 0.07, delay: 0.2 });
  gsap.from([".p-kicker", ".p-sub", ".p-cue"], { opacity: 0, y: 16, duration: 1, ease: "power2.out", stagger: 0.12, delay: 0.7 });

  // hero memudar saat mulai scroll
  gsap.to(".p-hero > *:not(.p-cue)", {
    opacity: 0, ease: "none",
    scrollTrigger: { trigger: ".p-hero", start: "top top", end: "bottom 60%", scrub: true },
  });

  // teks babak hanya memudar masuk, tanpa gerak terbang
  document.querySelectorAll(".p-card").forEach((card) => {
    gsap.fromTo(card, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power1.out",
      scrollTrigger: { trigger: card, start: "top 85%", end: "top 55%", scrub: 0.5 } });
  });

  // baris besar muncul dari bawah
  document.querySelectorAll(".p-line span").forEach((s) => {
    gsap.fromTo(s, { yPercent: 110 }, { yPercent: 0, ease: "power3.out", scrollTrigger: { trigger: s.parentElement, start: "top 95%", end: "top 65%", scrub: 0.6 } });
  });
}

// rute: garis tergambar, titik kapal berjalan, kata bergeser di jalur lengkung
const line = $("#routeLine"), shipDot = $("#routeShip"), word = $("#wordText");
const L = line.getTotalLength();
line.style.strokeDasharray = L; line.style.strokeDashoffset = L;
ScrollTrigger.create({
  trigger: "#rute", start: "top top", end: "bottom bottom", scrub: 0.5,
  onUpdate: (s) => {
    const p = s.progress;
    line.style.strokeDashoffset = L * (1 - p);
    const pt = line.getPointAtLength(L * p);
    shipDot.setAttribute("cx", pt.x); shipDot.setAttribute("cy", pt.y);
    word.setAttribute("startOffset", (-p * 55) + "%");
  },
});

window.addEventListener("load", () => { measure(); ScrollTrigger.refresh(); });
document.addEventListener("kiosk:loop", () => { fShown = 0; });
