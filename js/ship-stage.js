/* ORENTARA · panggung 3D bersama (laut, langit senja, kapal, hatch, muatan)
   Dipakai header tab Detail Kapal dan cerita scroll di tab Pameran.
   Koordinat ship(x, y, z): x ke haluan, y ke kiri (port), z ke atas, dalam meter. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { Water } from "three/addons/objects/Water.js";
import { Sky } from "three/addons/objects/Sky.js";

export const ship = (x, y, z) => new THREE.Vector3(x, z, -y);
export { THREE };

const D = window.ORENTARA;

/* ---------- latar jauh: gunung, siluet pelabuhan, awan (tanpa aset gambar) ---------- */
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/* deretan gunung melingkar: profil punggung dari beberapa gelombang sinus + acak */
function mountainRing(THREE, { R, baseY, hMin, hMax, seed, colTop, colBot, bumps }) {
  const rand = rng(seed), N = 360;
  const ph = [rand() * 6.28, rand() * 6.28, rand() * 6.28];
  const ct = new THREE.Color(colTop), cb = new THREE.Color(colBot);
  const pos = [], col = [], idx = [];
  const h = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    let v = 0.45 + 0.22 * Math.sin(3 * a + ph[0]) + 0.14 * Math.sin(7 * a + ph[1]) + 0.08 * Math.sin(17 * a + ph[2]) + (rand() - 0.5) * 0.18;
    for (const b of bumps) v += b.amp * Math.exp(-(angDiff(a, b.a) ** 2) / (2 * b.w * b.w));
    h.push(hMin + (hMax - hMin) * Math.max(0.05, v));
  }
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, x = R * Math.cos(a), z = R * Math.sin(a);
    pos.push(x, baseY + h[i], z, x, baseY, z);
    col.push(ct.r, ct.g, ct.b, cb.r, cb.g, cb.b);
    if (i < N) { const t = 2 * i; idx.push(t, t + 1, t + 2, t + 1, t + 3, t + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false }));
}

/* siluet pelabuhan jauh: gudang, menara, dan crane gantry, warna biru-abu gelap */
function harbourSilhouette(THREE, { R, baseY, angle, span, seed }) {
  const rand = rng(seed);
  const mat = new THREE.MeshBasicMaterial({ color: "#2a4a63", fog: false });
  const group = new THREE.Group();
  const add = (w, hh, dd, a, d, lift = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, dd), mat);
    m.position.set(d * Math.cos(a), baseY + hh / 2 + lift, d * Math.sin(a));
    m.rotation.y = a + Math.PI / 2;
    group.add(m);
  };
  for (let k = 0; k < 60; k++) {
    const a = angle + (rand() - 0.5) * span, d = R * (0.97 + rand() * 0.02);
    const kind = rand();
    if (kind < 0.5) add(60 + rand() * 140, 18 + rand() * 40, 30 + rand() * 40, a, d);            /* gudang */
    else if (kind < 0.75) add(8 + rand() * 6, 90 + rand() * 130, 8 + rand() * 6, a, d);          /* menara */
    else { /* crane gantry: dua kaki dan lengan */
      const legH = 110 + rand() * 60;
      add(6, legH, 6, a, d);
      add(6, legH, 6, a, d + 60);
      add(6, 6, 240, a, d + 30, legH);
    }
  }
  return group;
}

/* tekstur awan lembut: beberapa gumpalan radial putih */
function cloudTexture(THREE, seed) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const g = c.getContext("2d"), rand = rng(seed);
  for (let i = 0; i < 46; i++) {
    const x = 90 + rand() * 330, y = 90 + rand() * 80, r = 26 + rand() * 62;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, "rgba(255,255,255,0.85)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return new THREE.CanvasTexture(c);
}

function addBackdrop(THREE, scene, baseY, { showClouds = true } = {}) {
  scene.add(mountainRing(THREE, {
    R: 7000, baseY, hMin: 500, hMax: 1500, seed: 11,
    colTop: "#8fb3d6", colBot: "#d3e7f5",
    bumps: [{ a: 0.6, amp: 0.7, w: 0.25 }, { a: 2.4, amp: 0.5, w: 0.3 }, { a: -1.8, amp: 0.8, w: 0.2 }],
  }));
  scene.add(mountainRing(THREE, {
    R: 4200, baseY, hMin: 120, hMax: 520, seed: 29,
    colTop: "#4f7fa8", colBot: "#9cc3de",
    bumps: [{ a: -1.8, amp: 0.9, w: 0.18 }, { a: 1.1, amp: 0.4, w: 0.2 }],
  }));
  /* tiga kelompok pelabuhan jauh di sekeliling kapal, agar selalu ada di salah satu sudut pandang */
  for (const [angle, seed] of [[0.45, 7], [-1.9, 8], [2.6, 9]]) {
    scene.add(harbourSilhouette(THREE, { R: 4000, baseY, angle, span: 0.5, seed }));
  }
  /* Fallback layar kecil: hindari sprite awan transparan yang memunculkan
     speckle warna pada sebagian driver WebGL mobile. Sky shader dan gunung
     tetap aktif, jadi langit tetap bergradasi dan tidak menjadi hitam/kosong. */
  if (!showClouds) return;
  const tex = [cloudTexture(THREE, 3), cloudTexture(THREE, 91)];
  const rand = rng(42);
  for (let k = 0; k < 18; k++) {
    const a = rand() * Math.PI * 2, d = 4500 + rand() * 2000;
    const sm = new THREE.SpriteMaterial({ map: tex[k % 2], transparent: true, opacity: 0.85, depthWrite: false, fog: false, toneMapped: false });
    const s = new THREE.Sprite(sm);
    const w = 1400 + rand() * 1800;
    s.scale.set(w, w * 0.5, 1);
    s.position.set(d * Math.cos(a), baseY + 700 + rand() * 900, d * Math.sin(a));
    scene.add(s);
  }
}

/* color correction + grading untuk material kapal:
   warna bawaan model sangat jenuh (biru dan merah murni), jadi saturasi diturunkan,
   biru digeser ke navy, merah ke merah antifouling, putih sedikit hangat, dan cat dibuat lebih doff. */
export function gradeShip(root) {
  const done = new Set(), hsl = {};
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (done.has(m) || !m.color) continue;
      done.add(m);
      m.color.getHSL(hsl);
      let { h, s, l } = hsl;
      if (s > 0.35 && h > 0.55 && h < 0.75) { h = 0.62; s = Math.min(1, s * 0.95); l *= 0.55; } /* biru lambung -> biru tua pekat */
      else if (s > 0.35 && (h < 0.04 || h > 0.95)) { h = 0.0; s = Math.min(1, s * 0.95); l *= 0.85; } /* merah -> merah antifouling */
      else if (s > 0.3 && h > 0.1 && h < 0.2 && l > 0.5) { m.color.set("#e2d4a4").getHSL(hsl); ({ h, s, l } = hsl); } /* crane: broken white / kuning pudar terkena matahari */
      else if (l > 0.8) { s = Math.max(s * 0.5, 0.05); h = 0.1; l = Math.min(l, 0.88); } /* putih -> putih hangat, tidak silau */
      else { s = Math.min(1, s * 1.1); }                                                   /* warna lain sedikit dipertegas */
      m.color.setHSL(h, s, l);
      if (m.roughness !== undefined) m.roughness = Math.max(m.roughness, 0.45);
      if (m.metalness !== undefined) m.metalness = Math.min(m.metalness, 0.25);
      /* tekstur detail: pelat dek dan panel dinding akomodasi */
      if (/^M00_Soft_Cloud/.test(m.name)) { m.color.set("#e8e6e1"); m.roughness = 0.7; addTriplanar(m, deckTexture(), 1 / 12); } /* dek dan atap anjungan: putih dengan pelat */
      else if (/^\[Color_000\]|^\[0128_White\]/.test(m.name)) addTriplanar(m, wallTexture(), 1 / 11.2);
      /* Kulit luar lambung: baja bercat dengan panel dan weathering yang tetap halus. */
      if (/^I07_Midnight_Hue(?:\.\d+)?$|^A06_Ruby_Spark(?:\.\d+)?$/.test(m.name)) {
        m.roughness = Math.max(m.roughness ?? 0.5, 0.62);
        m.metalness = Math.min(m.metalness ?? 0, 0.12);
        addTriplanar(m, hullTexture(), 1 / 12);
      }
      m.needsUpdate = true;
    }
  });
}

/* tekstur prosedural dari canvas, dipetakan triplanar berdasarkan posisi dunia
   (model tidak punya UV yang rapi untuk material polos, jadi UV tidak dipakai). */
function noiseFill(g, w, h, seed, base, amp) {
  const r = rng(seed), img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = base + (r() - 0.5) * amp; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  g.putImageData(img, 0, 0);
}
let _deckTex, _wallTex;
function deckTexture() {
  if (_deckTex) return _deckTex;
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d"), r = rng(31);
  noiseFill(g, 512, 512, 7, 236, 22);
  /* noda aus dan karat tipis */
  for (let i = 0; i < 70; i++) {
    const x = r() * 512, y = r() * 512, rad = 8 + r() * 46;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${110 + r() * 40},${80 + r() * 20},${60},${0.08 + r() * 0.12})`); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  /* sambungan pelat: 3 m x 1,5 m (512 px = 12 m) */
  g.strokeStyle = "rgba(40,40,40,0.55)"; g.lineWidth = 2;
  for (let x = 0; x <= 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  for (let y = 0; y <= 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  /* garis las tipis di samping sambungan */
  g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 1;
  for (let y = 2; y <= 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  _deckTex = finishTex(c);
  return _deckTex;
}
function wallTexture() {
  if (_wallTex) return _wallTex;
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d"), r = rng(57);
  noiseFill(g, 512, 512, 11, 242, 10);
  /* tiap 128 px = 2,8 m = satu tingkat dek: garis lantai, kucuran kotor di bawahnya */
  for (let y = 0; y < 512; y += 128) {
    g.fillStyle = "rgba(60,60,60,0.45)"; g.fillRect(0, y, 512, 3);
    for (let i = 0; i < 26; i++) {
      const x = r() * 512, len = 12 + r() * 60;
      const gr = g.createLinearGradient(0, y + 3, 0, y + 3 + len);
      gr.addColorStop(0, `rgba(90,80,65,${0.12 + r() * 0.16})`); gr.addColorStop(1, "rgba(90,80,65,0)");
      g.fillStyle = gr; g.fillRect(x, y + 3, 1 + r() * 3, len);
    }
  }
  /* sambungan panel vertikal */
  g.fillStyle = "rgba(80,80,80,0.22)";
  for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 1.5, 512);
  _wallTex = finishTex(c);
  return _wallTex;
}

/* Kulit luar lambung: variasi cat, sambungan pelat, jejak las, goresan halus,
   dan aliran karat tipis. Tekstur netral dikalikan dengan warna material asal
   agar identitas navy dan merah antifouling tetap terjaga. */
let _hullTex;
function hullTexture() {
  if (_hullTex) return _hullTex;
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d"), r = rng(83);
  noiseFill(g, 512, 512, 83, 246, 14);

  /* variasi lapisan cat yang sangat halus, bukan pola berulang yang kontras */
  for (let i = 0; i < 34; i++) {
    const x = r() * 512, y = r() * 512, rad = 18 + r() * 70;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(70,90,108," + (0.025 + r() * 0.035) + ")");
    gr.addColorStop(1, "rgba(70,90,108,0)");
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  /* sambungan pelat baja: panel kira-kira 6 m x 3 m pada skala triplanar 1:12 */
  g.lineWidth = 2;
  g.strokeStyle = "rgba(17,29,42,0.32)";
  for (let y = 0; y <= 512; y += 128) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
  }
  for (let x = 0; x <= 512; x += 256) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke();
  }

  /* highlight tipis di sisi las agar sambungan tidak tampak seperti garis cetak */
  g.lineWidth = 1;
  g.strokeStyle = "rgba(229,237,242,0.24)";
  for (let y = 2; y <= 512; y += 128) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
  }
  for (let x = 2; x <= 512; x += 256) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke();
  }

  /* bekas aliran air dan karat sangat tipis di sekitar sambungan */
  g.lineCap = "round";
  for (let i = 0; i < 38; i++) {
    const x = r() * 512, y = 70 + r() * 360, len = 14 + r() * 95;
    const gr = g.createLinearGradient(x, y, x + (r() - 0.5) * 2, y + len);
    gr.addColorStop(0, "rgba(126,75,48," + (0.07 + r() * 0.07) + ")");
    gr.addColorStop(0.35, "rgba(126,75,48," + (0.035 + r() * 0.035) + ")");
    gr.addColorStop(1, "rgba(126,75,48,0)");
    g.strokeStyle = gr;
    g.lineWidth = 0.7 + r() * 1.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2, y + len); g.stroke();
  }

  /* goresan pemakaian dan titik aus yang jarang */
  for (let i = 0; i < 150; i++) {
    const x = r() * 512, y = r() * 512, len = 2 + r() * 16;
    g.strokeStyle = "rgba(225,233,238," + (0.035 + r() * 0.07) + ")";
    g.lineWidth = 0.35 + r() * 0.7;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (r() - 0.5) * 1.4); g.stroke();
  }

  _hullTex = finishTex(c);
  return _hullTex;
}

function finishTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function addTriplanar(mat, tex, scale) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tpMap = { value: tex };
    sh.uniforms.tpScale = { value: scale };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTpPos; varying vec3 vTpNrm;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTpPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvTpNrm = normalize(mat3(modelMatrix) * objectNormal);");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tpMap; uniform float tpScale; varying vec3 vTpPos; varying vec3 vTpNrm;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec3 tpW = pow(abs(normalize(vTpNrm)), vec3(4.0)); tpW /= (tpW.x + tpW.y + tpW.z);
        vec3 tpC = texture2D(tpMap, vTpPos.zy * tpScale).rgb * tpW.x
                 + texture2D(tpMap, vTpPos.xz * tpScale).rgb * tpW.y
                 + texture2D(tpMap, vTpPos.xy * tpScale).rgb * tpW.z;
        diffuseColor.rgb *= tpC;`);
  };
  mat.customProgramCacheKey = () => "triplanar" + scale;
}

/* railing di tepi dek, seperti contoh: tiang tiap 1,5 m, pegangan atas dan tengah.
   Tepi dek dicari dengan raycast: sinar mendatar dari luar mencari sisi lambung,
   lalu sinar ke bawah mencari tinggi dek di sisi itu. Bagian yang tertutup bangunan atas dilewati. */
export function addRailings(scene, hull) {
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  hull.updateMatrixWorld(true);
  /* abu-abu muda, bukan putih murni, supaya tetap terbaca di atas dek putih */
  const mat = new THREE.MeshStandardMaterial({ color: "#9aa3ab", roughness: 0.5, metalness: 0.3 });
  const postGeo = new THREE.CylinderGeometry(0.07, 0.07, 1.1, 6);
  const posts = [];
  for (const s of [-1, 1]) {
    let seg = [];
    const flush = () => {
      if (seg.length > 2) for (const hgt of [1.1, 0.55]) {
        const curve = new THREE.CatmullRomCurve3(seg.map((p) => p.clone().add(new THREE.Vector3(0, hgt, 0))));
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, seg.length * 3, 0.075, 6), mat);
        tube.castShadow = true;
        scene.add(tube);
      }
      seg = [];
    };
    for (let x = -4.5; x <= 102; x += 1.5) {
      ray.set(ship(x, s * 20, 9.2), new THREE.Vector3(0, 0, s));
      const side = ray.intersectObject(hull, true)[0];
      if (!side) { flush(); continue; }
      const yEdge = Math.abs(side.point.z) - 0.25;
      ray.set(ship(x, s * yEdge, 40), down);
      const top = ray.intersectObject(hull, true)[0];
      const n = top && top.face.normal.clone().transformDirection(top.object.matrixWorld);
      const ok = top && top.point.y > 9 && top.point.y < 13 && n.y > 0.8;
      if (!ok) { flush(); continue; }
      const p = top.point.clone();
      if (seg.length && Math.abs(seg[seg.length - 1].y - p.y) > 0.4) flush(); /* beda tinggi dek: mulai ruas baru */
      seg.push(p);
      posts.push(p);
    }
    flush();
  }
  const inst = new THREE.InstancedMesh(postGeo, mat, posts.length);
  const m4 = new THREE.Matrix4();
  posts.forEach((p, i) => inst.setMatrixAt(i, m4.makeTranslation(p.x, p.y + 0.55, p.z)));
  inst.castShadow = true;
  scene.add(inst);
}

/* lubang jangkar (hawse pipe) di kedua sisi haluan. Posisi dan arahnya diambil dari permukaan
   lambung lewat raycast, karena lebar haluan terus menyempit ke depan. */
export function addHawsePipes(scene, hull) {
  const dark = new THREE.MeshBasicMaterial({ color: "#05070a" });
  const steel = new THREE.MeshStandardMaterial({ color: "#3b4550", metalness: 0.5, roughness: 0.5 });
  const ray = new THREE.Raycaster();
  hull.updateMatrixWorld(true);
  for (const s of [-1, 1]) {
    /* tembakkan sinar dari luar lambung ke arah garis tengah kapal */
    ray.set(ship(101, s * 30, 10.6), new THREE.Vector3(0, 0, s));
    const hit = ray.intersectObject(hull, true)[0];
    if (!hit) continue;
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const hawse = new THREE.Group();
    /* lubang: oval tegak dengan bingkai tebal (bolster), sumbu lokal +Z = keluar lambung, +Y = atas */
    const pipe = new THREE.Group();
    pipe.add(new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), dark));
    pipe.add(new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.24, 12, 32), steel));
    pipe.scale.set(1, 1.4, 1);
    pipe.position.y = 0.35;
    hawse.add(pipe);
    /* kepala jangkar stockless yang ditarik masuk: batang masuk ke lubang, mahkota dan dua daun menggantung di depan lambung */
    const anchorMat = new THREE.MeshStandardMaterial({ color: "#1c2126", metalness: 0.55, roughness: 0.55 });
    const part = (geo, x, y, z, rz = 0) => { const m = new THREE.Mesh(geo, anchorMat); m.position.set(x, y, z); m.rotation.z = rz; hawse.add(m); };
    part(new THREE.CylinderGeometry(0.17, 0.21, 1.5, 14), 0, 0.15, 0.32);      /* batang */
    part(new THREE.BoxGeometry(1.0, 0.38, 0.42), 0, -0.65, 0.34);              /* mahkota */
    const fluke = new THREE.Shape();
    fluke.moveTo(-0.17, 0); fluke.lineTo(0.17, 0); fluke.lineTo(0.3, -0.95); fluke.lineTo(0, -1.25); fluke.lineTo(-0.3, -0.95); fluke.closePath();
    const flukeGeo = new THREE.ExtrudeGeometry(fluke, { depth: 0.26, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
    flukeGeo.translate(0, 0, 0.2);
    part(flukeGeo, -0.3, -0.7, 0, 0.18);                                      /* daun kiri */
    part(flukeGeo, 0.3, -0.7, 0, -0.18);                                      /* daun kanan */
    hawse.scale.setScalar(0.75);
    hawse.position.copy(hit.point).addScaledVector(n, 0.08);
    hawse.lookAt(hawse.position.clone().add(n));
    hawse.traverse((o) => { o.castShadow = true; });
    scene.add(hawse);
  }
}

export function createStage(container, opts = {}) {
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !mobile, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.25 : 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping; /* menjaga warna biru langit tidak memudar ke abu-abu */
  renderer.toneMappingExposure = opts.exposure ?? 0.55;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.fov ?? 40, 1, 0.5, 20000);

  /* langit dan matahari pagi: biru cerah, matahari sudah agak tinggi */
  const sky = new Sky();
  sky.scale.setScalar(10000);
  const su = sky.material.uniforms;
  su.turbidity.value = 1.2;
  su.rayleigh.value = 5.5;
  su.mieCoefficient.value = 0.001;
  su.mieDirectionalG.value = 0.8;
  /* langit dekat cakrawala terlalu pucat: beri tint biru dan sedikit lebih gelap */
  const skyFs = sky.material.fragmentShader;
  sky.material.fragmentShader = skyFs.replace("gl_FragColor = vec4( retColor, 1.0 );", "gl_FragColor = vec4( retColor * vec3( 0.8, 0.92, 1.0 ), 1.0 );");
  sky.material.needsUpdate = true;
  sky.renderOrder = -1; sky.material.depthTest = false; /* langit selalu digambar paling dulu, agar gunung dan awan di depannya tampak */
  scene.add(sky);
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(opts.sunPolar ?? 40), THREE.MathUtils.degToRad(opts.sunAzimuth ?? 200));
  su.sunPosition.value.copy(sunDir);

  /* laut */
  const normals = new THREE.TextureLoader().load("assets/textures/waternormals.jpg", (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  const water = new Water(new THREE.PlaneGeometry(10000, 10000), {
    textureWidth: mobile ? 192 : 384, textureHeight: mobile ? 192 : 384,
    waterNormals: normals, sunDirection: sunDir.clone(), sunColor: 0xf2f8ff,
    waterColor: 0x0556b0, distortionScale: 2.4, fog: false,
  });
  /* kurangi pantulan langit yang pucat supaya warna air (waterColor) yang tampak */
  const fs = water.material.fragmentShader;
  water.material.fragmentShader = fs.replace("float rf0 = 0.3;", "float rf0 = 0.0;");
  water.material.needsUpdate = true;
  water.rotation.x = -Math.PI / 2;
  water.position.y = D.model3d.sarat_m;
  water.material.uniforms.size.value = 6;
  scene.add(water);
  addBackdrop(THREE, scene, D.model3d.sarat_m, { showClouds: !mobile });

  /* cahaya + lingkungan dari langit */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const skyEnv = new Sky(); skyEnv.scale.setScalar(10000);
  Object.keys(su).forEach((k) => { skyEnv.material.uniforms[k].value = su[k].value; });
  envScene.add(skyEnv);
  scene.environment = pmrem.fromScene(envScene).texture;
  pmrem.dispose();
  scene.environmentIntensity = 0.6; /* cahaya langit dikurangi, matahari dinaikkan: bayangan jadi tampak */
  const sun = new THREE.DirectionalLight("#fff6e8", 3.4);
  /* bayangan: matahari diarahkan ke tengah kapal, kamera bayangan cukup luas untuk seluruh kapal + bayangannya di air */
  const shipMid = ship(48, 0, 8);
  sun.position.copy(sunDir).multiplyScalar(300).add(shipMid);
  sun.target.position.copy(shipMid);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 50, far: 600 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  /* bayangan kapal di permukaan air: shader Water tidak menerima bayangan, jadi dipakai bidang tipis ShadowMaterial.
     Bidang ini di layer 1 supaya tidak ikut terpantul di kamera cermin Water. */
  const shadowSea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.38, color: "#021529" }));
  shadowSea.rotation.x = -Math.PI / 2;
  shadowSea.position.set(shipMid.x, D.model3d.sarat_m + 0.03, shipMid.z);
  shadowSea.receiveShadow = true;
  shadowSea.layers.set(1);
  camera.layers.enable(1);
  scene.add(shadowSea);
  scene.add(new THREE.HemisphereLight("#bcd7ff", "#2a3b47", 0.55));

  /* ruang muat + tumpukan bijih nikel (visualisasi) */
  const H = D.hatch, half = H.bukaanSetengahLebar_m, bottom = D.model3d.dasarHold_m;
  const holds = H.hold.map((h, idx) => {
    const len = h.xAkhir_m - h.xAwal_m, cx = (h.xAwal_m + h.xAkhir_m) / 2, top = 10.1;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(len - 0.1, top - bottom, half * 2 - 0.1),
      new THREE.MeshStandardMaterial({ color: "#5d4a3c", roughness: 0.85, side: THREE.BackSide }));
    walls.position.copy(ship(cx, 0, (top + bottom) / 2));
    scene.add(walls);
    const ore = makeOre(len, half * 2, 6.2, 8.9);
    ore.position.copy(ship(cx, 0, 0));
    ore.visible = false;
    ore.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    walls.receiveShadow = true;
    scene.add(ore);
    return { idx, cx, ore, panels: [], t: 0 };
  });

  /* model kapal */
  const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/"));
  const ready = new Promise((resolve, reject) => {
    loader.load(D.model3d.src, (gltf) => {
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.material.side = THREE.FrontSide;
        o.castShadow = true; o.receiveShadow = true;
      });
      gradeShip(gltf.scene);
      scene.add(gltf.scene);
      addHawsePipes(scene, gltf.scene);
      addRailings(scene, gltf.scene);
      holds.forEach((hd, i) => ["P", "S"].forEach((side) => {
        const obj = gltf.scene.getObjectByName(`HATCH_H${i + 1}_${side}`);
        if (obj) hd.panels.push({ obj, dir: side === "P" ? -1 : 1, home: obj.position.clone() });
      }));
      resolve(gltf.scene);
    }, opts.onProgress, reject);
  });

  /* panel hatch: t = 0 tertutup, 1 terbuka (0-0.2 angkat, 0.2-1 geser) */
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function setHatch(i, t) {
    const hd = holds[i]; hd.t = THREE.MathUtils.clamp(t, 0, 1);
    const lift = Math.min(hd.t / 0.2, 1) * 0.35;
    const slide = ease(Math.max(0, (hd.t - 0.2) / 0.8)) * H.geserPanel_m;
    hd.panels.forEach((p) => p.obj.position.set(p.home.x, p.home.y + lift, p.home.z + p.dir * slide));
    hd.ore.visible = hd.t > 0.02;
  }

  /* ukuran & loop */
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  let running = true, onFrame = null, rafId = null;
  const clock = new THREE.Clock();
  function loop() {
    rafId = null;
    if (!running || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!reduceMotion) water.material.uniforms.time.value += dt * 0.45;
    if (onFrame) onFrame(dt, clock.elapsedTime);
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  }
  function startLoop() {
    if (rafId === null && running && !document.hidden) rafId = requestAnimationFrame(loop);
  }
  function stopLoop() {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  }
  document.addEventListener("visibilitychange", () => document.hidden ? stopLoop() : startLoop());
  startLoop();

  return {
    THREE, scene, camera, renderer, holds, ready, setHatch,
    onFrame: (fn) => { onFrame = fn; },
    setRunning: (v) => { running = !!v; running ? startLoop() : stopLoop(); },
    // layar sempit butuh kamera lebih jauh agar kapal tetap muat
    fit: () => (camera.aspect < 1 ? 1 + (1 - camera.aspect) * 1.5 : 1),
  };
}

function makeOre(len, wid, base, peak) {
  const g = new THREE.PlaneGeometry(len - 0.6, wid - 0.6, 48, 24);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, color = new THREE.Color(), cols = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (len / 2), z = p.getZ(i) / (wid / 2);
    const mound = Math.max(0, 1 - Math.pow(Math.abs(x), 2.4)) * Math.max(0, 1 - Math.pow(Math.abs(z), 1.8));
    const n = Math.sin(i * 12.9898) * 43758.5453, r = n - Math.floor(n);
    p.setY(i, base + (peak - base) * mound + (r - 0.5) * 0.22);
    const k = 0.75 + r * 0.35;
    color.setRGB(0.5 * k, 0.25 * k, 0.15 * k, THREE.SRGBColorSpace);
    cols.push(color.r, color.g, color.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
}
