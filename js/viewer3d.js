/* ORENTARA · viewer 3D interaktif
   Klik hatch cover  -> kamera mendekat ke hold itu
   Klik lagi         -> panel side-rolling terbuka (atau tertutup)
   Klik muatan       -> kotak info "Nickel Ore"
   Koordinat di data memakai sumbu model kapal: x ke haluan, y ke kiri (port), z ke atas. */
import { createInterior } from "./interior.js?v=2";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Water } from "three/addons/objects/Water.js";
import { gradeShip, addHawsePipes, addRailings } from "./ship-stage.js?v=27";

const D = window.ORENTARA;
const M = D.model3d;
const H = D.hatch;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ship = (x, y, z) => new THREE.Vector3(x, z, -y); // sumbu kapal -> sumbu three.js

const box = $("#viewer3d");
const hint = $("#v3dHint");
const labelsEl = $("#v3dLabels");
const pop = $("#orePop");
const list = $("#partList");
const detail = $("#partDetail");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = window.matchMedia("(max-width: 700px)").matches;

/* ---------- renderer, scene, kamera ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: !mobile, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.35 : 1.75));
renderer.toneMapping = THREE.NeutralToneMapping; /* sama dengan panggung 3D lain, supaya warna biru dan merah tidak bergeser */
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMappingExposure = 1.05;
renderer.domElement.setAttribute("role", "img");
renderer.domElement.setAttribute("aria-label", "Model 3D interaktif kapal ORENTARA. Seret untuk memutar, scroll untuk zoom, klik hatch cover untuk mendekat dan membukanya.");
box.prepend(renderer.domElement);

const scene = new THREE.Scene();
const SKY = new THREE.Color("#8cc3e4");
scene.background = SKY;
scene.fog = new THREE.Fog(SKY, 260, 900);
const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
pmremGenerator.dispose();
scene.environmentIntensity = 0.6;

scene.add(new THREE.HemisphereLight("#cfe6ff", "#0b2a3a", 0.55));
/* matahari dengan bayangan: arah sama dengan panggung lain, diarahkan ke tengah kapal */
const sunDir = new THREE.Vector3(80, 120, 60).normalize();
const shipMid = ship(48, 0, 8);
const sun = new THREE.DirectionalLight("#fff6e8", 3.4);
sun.position.copy(sunDir).multiplyScalar(300).add(shipMid);
sun.target.position.copy(shipMid);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(window.matchMedia("(max-width: 700px)").matches ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 50, far: 600 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);

const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 2000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 12;
controls.maxDistance = 320;
controls.maxPolarAngle = Math.PI * 0.49; // jangan ke bawah permukaan laut

const HOME = { pos: ship(122, -78, 44), target: ship(48, 0, 11) };
camera.position.copy(HOME.pos);
controls.target.copy(HOME.target);

/* ---------- laut ---------- */
// permukaan air bertekstur (sama dengan header & tab Pameran): peta normal bergerak + pantulan
const waterNormals = new THREE.TextureLoader().load("assets/textures/waternormals.jpg", (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
const sea = new Water(new THREE.PlaneGeometry(2400, 2400), {
  textureWidth: mobile ? 192 : 384, textureHeight: mobile ? 192 : 384,
  waterNormals, sunDirection: sunDir.clone(), sunColor: 0xf4faff,
  waterColor: 0x0b4258, distortionScale: 2.2, fog: true,
});
sea.rotation.x = -Math.PI / 2;
sea.position.y = M.sarat_m;
sea.material.uniforms.size.value = 5;
scene.add(sea);
/* bayangan kapal di permukaan air (layer 1, tidak ikut pantulan air) */
const shadowSea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.38, color: "#021529" }));
shadowSea.rotation.x = -Math.PI / 2;
shadowSea.position.set(shipMid.x, M.sarat_m + 0.03, shipMid.z);
shadowSea.receiveShadow = true;
shadowSea.layers.set(1);
camera.layers.enable(1);
scene.add(shadowSea);

/* ---------- ruang muat + tumpukan bijih nikel (visualisasi) ---------- */
const holds = []; // { idx, panels:[{obj, dir, home}], ore, open, t }
const half = H.bukaanSetengahLebar_m;
const holdBottom = M.dasarHold_m;

function makeOre(len, wid, base, peak) {
  const g = new THREE.PlaneGeometry(len - 0.6, wid - 0.6, 48, 24);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const color = new THREE.Color();
  const cols = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (len / 2), z = p.getZ(i) / (wid / 2);
    const mound = Math.max(0, 1 - Math.pow(Math.abs(x), 2.4)) * Math.max(0, 1 - Math.pow(Math.abs(z), 1.8));
    const n = Math.sin(i * 12.9898) * 43758.5453;
    const rough = (n - Math.floor(n) - 0.5) * 0.22;
    p.setY(i, base + (peak - base) * mound + rough);
    const k = 0.75 + (n - Math.floor(n)) * 0.35;
    color.setRGB(0.5 * k, 0.25 * k, 0.15 * k, THREE.SRGBColorSpace); // merah-cokelat laterit
    cols.push(color.r, color.g, color.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true }));
}

H.hold.forEach((h, idx) => {
  const len = h.xAkhir_m - h.xAwal_m;
  const cx = (h.xAwal_m + h.xAkhir_m) / 2;
  const top = 10.1;
  // dinding dalam ruang muat (sisi dalam saja yang terlihat)
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(len - 0.1, top - holdBottom, half * 2 - 0.1),
    new THREE.MeshStandardMaterial({ color: "#5d4a3c", roughness: 0.85, side: THREE.BackSide })
  );
  walls.position.copy(ship(cx, 0, (top + holdBottom) / 2));
  scene.add(walls);
  const ore = makeOre(len, half * 2, 6.2, 8.9);
  ore.position.copy(ship(cx, 0, 0));
  ore.userData.oreHold = idx;
  ore.visible = false;
  scene.add(ore);
  holds.push({ idx, cx, panels: [], ore, open: false, t: 0, target: 0 });
});

/* ---------- muat model ---------- */
const draco = new DRACOLoader().setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
const loader = new GLTFLoader().setDRACOLoader(draco);
const hatchMeshes = [];
const bar = $("#v3dBar"), pct = $("#v3dPct"), loading = $("#v3dLoading");

loader.load(M.src, (gltf) => {
  const root = gltf.scene;
  // SketchUp mengekspor sisi depan & belakang sebagai permukaan terpisah: tampilkan sisi depan saja
  root.traverse((o) => { if (o.isMesh) { o.material.side = THREE.FrontSide; o.castShadow = true; o.receiveShadow = true; } });
  gradeShip(root); /* warna, tekstur dek & akomodasi (sama dengan panggung lain) */
  stern=root.getObjectByName("SHIP");
  interior.attach(root);
  scene.add(root);
  addHawsePipes(scene, root);
  addRailings(scene, root);
  holds.forEach((hd, i) => {
    ["P", "S"].forEach((side) => {
      const obj = root.getObjectByName(`HATCH_H${i + 1}_${side}`);
      if (!obj) return;
      obj.traverse((m) => {
        if (!m.isMesh) return;
        m.material = m.material.clone(); // supaya sorotan tidak ikut mewarnai bagian lain
        m.userData.hold = i;
        hatchMeshes.push(m);
      });
      // port (kiri) bergerak ke -z di three.js, starboard ke +z
      hd.panels.push({ obj, dir: side === "P" ? -1 : 1, home: obj.position.clone() });
    });
  });
  loading.classList.add("done");
  setTimeout(() => loading.remove(), 600);
}, (e) => {
  if (e.total) { const v = Math.round((e.loaded / e.total) * 100); bar.style.width = v + "%"; pct.textContent = v + "%"; }
}, (err) => {
  console.error(err);
  loading.innerHTML = '<span class="v3d-load-title">Model 3D gagal dimuat</span><span class="v3d-pct">Buka website lewat server atau internet (bukan langsung dari file), lalu muat ulang.</span>';
});

/* ---------- animasi kamera ---------- */
let camTween = null;
controls.addEventListener("start", () => { camTween = null; });
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function flyTo(pos, target, dur = 1.4) {
  if (reduceMotion) dur = 0.01;
  camTween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target, t: 0, dur };
}
// layar sempit (ponsel tegak) butuh kamera lebih jauh agar kapal muat
const fit = () => (camera.aspect < 1 ? 1 + (1 - camera.aspect) * 1.6 : 1);
function homeView() {
  const k = fit();
  return { pos: HOME.target.clone().add(HOME.pos.clone().sub(HOME.target).multiplyScalar(k)), target: HOME.target.clone() };
}
function holdView(i) {
  const cx = holds[i].cx;
  const k = fit();
  return { pos: ship(cx - 5 * k, -33 * k, 8 + 34 * k), target: ship(cx, 0, 8) };
}

/* ---------- status & info ---------- */
let focused = -1;
const titik = M.titik;
function showDetail(t, extra = "") {
  detail.innerHTML = `<span class="no">Bagian ${esc(t.no)}</span><h3>${esc(t.nama)}</h3><p>${esc(t.isi)}</p>${extra}`;
  list.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.id === t.id));
}
function holdDetail(i) {
  const t = titik.find((x) => x.hold === i);
  const hd = holds[i];
  const state = hd.open
    ? '<p class="state">Hatch terbuka. Klik muatan untuk melihat info, atau klik panel lagi untuk menutup.</p><button type="button" class="chip on" data-act="ore">Lihat muatan</button>'
    : '<p class="state">Klik hatch cover sekali lagi untuk membukanya.</p><button type="button" class="chip on" data-act="toggle">Buka hatch</button>';
  showDetail(t, state);
}
detail.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]"); if (!b || focused < 0) return;
  if (b.dataset.act === "toggle") toggleHatch(focused);
  if (b.dataset.act === "ore") openOre(focused);
});
function setHint(text) { hint.textContent = text; }

function focusHold(i) {
  leaveRoom();
  focused = i;
  const v = holdView(i); flyTo(v.pos, v.target);
  closeOre();
  holdDetail(i);
  setHint(holds[i].open ? "Klik muatan untuk melihat info" : `Hold ${i + 1}: klik hatch cover lagi untuk membuka`);
}
function toggleHatch(i, force) {
  const hd = holds[i];
  hd.open = force === undefined ? !hd.open : force;
  hd.target = hd.open ? 1 : 0;
  if (hd.open) hd.ore.visible = true;
  if (!hd.open && oreHold === i) closeOre();
  if (focused === i) { holdDetail(i); setHint(hd.open ? "Klik muatan untuk melihat info" : `Hold ${i + 1}: klik hatch cover lagi untuk membuka`); }
  updateAllBtn();
}
function goHome() {
  leaveRoom();
  focused = -1; const v = homeView(); flyTo(v.pos, v.target); closeOre();
  setHint("Klik hatch cover untuk mendekat");
  showDetail(titik[0]);
}

/* ---------- pop-up muatan ---------- */
let oreHold = -1;
const oreAnchor = new THREE.Vector3();
$("#oreSub").textContent = M.muatan.subjudul;
$("#oreTitle").textContent = M.muatan.judul;
$("#oreText").textContent = M.muatan.isi;
$("#oreFacts").innerHTML = M.muatan.fakta.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
$("#oreNote").textContent = M.muatan.catatan;
function openOre(i, point) {
  leaveRoom();
  oreHold = i;
  oreAnchor.copy(point || ship(holds[i].cx, 0, 9));
  $("#oreSub").textContent = `${M.muatan.subjudul} · Hold ${i + 1}`;
  pop.hidden = false;
  requestAnimationFrame(() => pop.classList.add("show"));
  $("#oreClose").focus({ preventScroll: true });
}
function closeOre() { oreHold = -1; pop.classList.remove("show"); pop.hidden = true; }
$("#oreClose").addEventListener("click", closeOre);
box.addEventListener("keydown", (e) => { if (e.key === "Escape") interior.active ? goHome() : closeOre(); });

/* ---------- label 3D + daftar bagian ---------- */
const labels = titik.map((t) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "v3d-label"; b.dataset.id = t.id;
  b.innerHTML = `<b>${esc(t.no)}</b><span>${esc(t.nama)}</span>`;
  b.addEventListener("click", () => select(t));
  labelsEl.append(b);
  const li = document.createElement("li");
  const lb = document.createElement("button");
  lb.type = "button"; lb.dataset.id = t.id;
  lb.innerHTML = `<b>${esc(t.no)}</b>${esc(t.nama)}`;
  lb.addEventListener("click", () => select(t));
  li.append(lb); list.append(li);
  const pos = t.hold !== undefined ? ship(holds[t.hold].cx, -half - 1.5, 12.5) : ship(...t.pos);
  return { t, el: b, pos };
});
let stern;
const interior = createInterior(scene, box, goHome);
const originalLabel = renderer.domElement.getAttribute("aria-label");
function visitRoom(key) {
  closeOre();
  focused = -1;
  camTween = null;
  controls.minDistance = 5;
  labelsEl.style.display = "none";
  $("#v3dAll").disabled = $("#v3dLabelBtn").disabled = true;
  const [title, info] = interior.open(key);
  const view = interior.view(camera.aspect);
  flyTo(view.pos, view.target, 1.15);
  renderer.domElement.setAttribute("aria-label", title + " · ilustrasi 3D, seret untuk memutar dan gulir untuk zoom");
  setHint(title + " · Ilustrasi 3D");
  const t = titik.find(t => t.id === (key === "engine" ? "mesin" : "akomodasi"));
  showDetail({...t,nama:title,isi:info}, '<p class="state">Potongan konseptual. Tata letak dan ukuran bersifat ilustratif.</p>');
}
function leaveRoom() {
  if (!interior.active) return;
  interior.close();
  controls.minDistance = 12;
  labelsEl.style.display = "";
  $("#v3dAll").disabled = $("#v3dLabelBtn").disabled = false;
  renderer.domElement.setAttribute("aria-label", originalLabel);
}
box.addEventListener("visitroom", e => visitRoom(e.detail));
$("#insideCrew").onclick = () => visitRoom("cabin");
$("#insideEngine").onclick = () => visitRoom("engine");
function select(t) {
  if (t.id === "akomodasi") return visitRoom("cabin");
  if (t.id === "mesin") return visitRoom("engine");
  leaveRoom();
  if (t.hold !== undefined) {
    if (focused === t.hold) toggleHatch(t.hold); else focusHold(t.hold);
    return;
  }
  focused = -1; closeOre();
  const p = ship(...t.pos);
  const dir = camera.position.clone().sub(controls.target).normalize();
  flyTo(p.clone().add(dir.multiplyScalar(55)), p);
  showDetail(t);
  setHint("Klik hatch cover untuk mendekat");
}
showDetail(titik[0]);

const labelBtn = $("#v3dLabelBtn");
labelBtn.addEventListener("click", () => {
  const on = labelBtn.getAttribute("aria-pressed") !== "true";
  labelBtn.setAttribute("aria-pressed", on); labelsEl.classList.toggle("hide", !on);
});
$("#v3dReset").addEventListener("click", goHome);
const allBtn = $("#v3dAll");
function updateAllBtn() {
  const allOpen = holds.every((h) => h.open);
  allBtn.setAttribute("aria-pressed", allOpen);
  allBtn.textContent = allOpen ? "Tutup semua hatch" : "Buka semua hatch";
}
allBtn.addEventListener("click", () => {
  const open = !holds.every((h) => h.open);
  holds.forEach((h) => toggleHatch(h.idx, open));
});

/* ---------- klik & hover di kanvas ---------- */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let down = null;
function pick(ev) {
  if (interior.active) return null;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const ores = holds.filter((h) => h.ore.visible && h.t > 0.6).map((h) => h.ore);
  const hits = ray.intersectObjects([...hatchMeshes, ...ores], false);
  return hits[0] || null;
}
let hovered = null;
function setHover(h) {
  const hold = h && h.object.userData.hold !== undefined ? h.object.userData.hold : -1;
  hatchMeshes.forEach((m) => { m.material.emissive?.set(m.userData.hold === hold ? "#1b6f7c" : "#000000"); });
  renderer.domElement.style.cursor = h ? "pointer" : "grab";
  hovered = h;
}
renderer.domElement.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && !e.buttons) setHover(pick(e)); });
renderer.domElement.addEventListener("pointerup", (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }
  down = null;
  const h = pick(e);
  if (!h) {
    closeOre();
    if (!interior.active && stern) {
      const hit=ray.intersectObject(stern,true)[0];
      if(hit && hit.point.x<21.25 && hit.point.y>=M.sarat_m)
        visitRoom(hit.point.y>11.7?"cabin":"engine");
    }
    return;
  }
  if (h.object.userData.oreHold !== undefined) { openOre(h.object.userData.oreHold, h.point.clone()); return; }
  const i = h.object.userData.hold;
  if (focused !== i) focusHold(i); else toggleHatch(i);
});

/* ---------- ukuran & loop ---------- */
let started = false;
function resize() {
  const w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);

  camera.aspect = w / h; camera.updateProjectionMatrix();
  if(interior.active){
    const view=interior.view(camera.aspect);
    flyTo(view.pos,view.target,.35);
  }
  if (!started) { camera.position.copy(homeView().pos); started = true; }
}
new ResizeObserver(resize).observe(box);
resize();

let visible = true, frameId = null;
const clock = new THREE.Clock();
const tmp = new THREE.Vector3();
const LIFT = 0.35; // naik sedikit sebelum menggelinding (animasi)
function frame() {
  frameId = null;
  if (!visible || document.hidden) return;
  const dt = Math.min(clock.getDelta(), 0.05);

  interior.update(dt,reduceMotion);
  if (camTween) {
    camTween.t += dt / camTween.dur;
    const k = ease(Math.min(camTween.t, 1));
    camera.position.lerpVectors(camTween.p0, camTween.p1, k);
    controls.target.lerpVectors(camTween.t0, camTween.t1, k);
    if (camTween.t >= 1) camTween = null;
  }
  controls.update();

  // panel hatch: 0-0.2 angkat, 0.2-1 geser ke samping
  holds.forEach((hd) => {
    const speed = reduceMotion ? 10 : 0.55;
    hd.t += Math.sign(hd.target - hd.t) * Math.min(Math.abs(hd.target - hd.t), dt * speed);
    const lift = Math.min(hd.t / 0.2, 1) * LIFT;
    const slide = ease(Math.max(0, (hd.t - 0.2) / 0.8)) * H.geserPanel_m;
    hd.panels.forEach((p) => { p.obj.position.set(p.home.x, p.home.y + lift, p.home.z + p.dir * slide); });
    if (hd.t === 0 && !hd.open) hd.ore.visible = false;
  });

  // label HTML mengikuti posisi 3D
  const w = box.clientWidth, h = box.clientHeight;
  if (!interior.active) labels.forEach((l) => {
    tmp.copy(l.pos).project(camera);
    const show = tmp.z > -1 && tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
    l.el.style.display = show ? "" : "none";
    if (show) l.el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px)`;
  });
  if (oreHold >= 0) {
    tmp.copy(oreAnchor).project(camera);
    const x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    pop.style.left = Math.max(8, Math.min(w - pw - 8, x - pw / 2)) + "px";
    pop.style.top = Math.max(8, Math.min(h - ph - 8, y - ph - 18)) + "px";
  }

  if (!reduceMotion) sea.material.uniforms.time.value += dt * 0.45;
  renderer.render(scene, camera);
  frameId = requestAnimationFrame(frame);
}
function startFrame() {
  if (frameId === null && visible && !document.hidden) frameId = requestAnimationFrame(frame);
}
function stopFrame() {
  if (frameId !== null) { cancelAnimationFrame(frameId); frameId = null; }
}
new IntersectionObserver((entries) => {
  visible = entries[0].isIntersecting;
  visible ? startFrame() : stopFrame();
}, { rootMargin: "100px" }).observe(box);
document.addEventListener("visibilitychange", () => document.hidden ? stopFrame() : startFrame());
startFrame();

// untuk mode pameran: buka-tutup otomatis bisa dipanggil dari luar
window.orentara3D = { focusHold, toggleHatch, goHome, openOre, flyTo, ship };
