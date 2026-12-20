import * as THREE from "three";

const mount = document.getElementById("gameCanvas");
const $ = (id) => document.getElementById(id);
const isMobile = matchMedia("(max-width: 700px)").matches;
const ui = {
  speed: $("speedValue"), checkpoint: $("checkpointValue"), score: $("scoreValue"),
  mission: $("missionStatus"), progress: $("missionProgress"), toast: $("gameToast"),
  start: $("startPanel"), pause: $("pausePanel"), result: $("resultPanel"),
  resultTitle: $("resultTitle"), resultCopy: $("resultCopy"), finalScore: $("finalScore"),
  pauseBtn: $("pauseBtn"), startBtn: $("startBtn"), resumeBtn: $("resumeBtn"), restartBtn: $("restartBtn")
};
let renderer, scene, camera, ship, oceanLines, islandGroup;
let running = false, paused = false, speed = 0, score = 0, passed = 0, missed = 0;
let yaw = 0, lastTime = 0, toastTimer = 0;
const controls = { left: false, right: false, throttle: false };
const gateData = [
  { z: 78, x: 0 }, { z: 150, x: 8 }, { z: 222, x: -8 },
  { z: 294, x: 7 }, { z: 366, x: -5 }
];
const gates = [];
const maxSpeed = 18;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function makeMaterial(color, roughness = 0.78) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.08, flatShading: true });
}

function buildShip() {
  const root = new THREE.Group();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.7, 7.1);
  hullShape.lineTo(1.7, 7.1);
  hullShape.lineTo(2.05, -5.2);
  hullShape.lineTo(1.25, -7.45);
  hullShape.lineTo(0, -8.25);
  hullShape.lineTo(-1.25, -7.45);
  hullShape.lineTo(-2.05, -5.2);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 1.35, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.1, bevelThickness: 0.08 });
  hullGeo.rotateX(-Math.PI / 2);
  hullGeo.translate(0, -0.62, 0);
  root.add(new THREE.Mesh(hullGeo, makeMaterial("#123e69", 0.48)));

  const redGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.24, bevelEnabled: false, steps: 1 });
  redGeo.rotateX(-Math.PI / 2);
  redGeo.scale(0.985, 1, 0.99);
  redGeo.translate(0, -0.66, 0);
  root.add(new THREE.Mesh(redGeo, makeMaterial("#b83e35", 0.72)));

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.18, 13.5), makeMaterial("#d6c7a1"));
  deck.position.set(0, 0.76, -0.15);
  root.add(deck);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.7, 3.5), makeMaterial("#e7e7df"));
  cabin.position.set(0, 2.1, -4.3);
  root.add(cabin);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.95, 1.25), makeMaterial("#f4f1e8"));
  bridge.position.set(0, 3.9, -4.8);
  root.add(bridge);

  const windowMat = new THREE.MeshStandardMaterial({ color: "#17354a", roughness: 0.28, metalness: 0.2 });
  for (let i = -2; i <= 2; i++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.05), windowMat);
    win.position.set(i * 0.4, 4.02, -4.14);
    root.add(win);
  }

  const hatchMat = makeMaterial("#c9b77e", 0.8);
  for (const z of [-0.6, 2.7]) {
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.58, 2.55), hatchMat);
    hatch.position.set(0, 1.12, z);
    root.add(hatch);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.035, 0.055), makeMaterial("#8e805c"));
    seam.position.set(0, 1.42, z);
    root.add(seam);
  }

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 2.2, 6), makeMaterial("#d6d8d5"));
  mast.position.set(0, 5.0, -5.0);
  root.add(mast);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 1.05, 8), makeMaterial("#1b4c78"));
  funnel.position.set(0, 3.65, -6.1);
  root.add(funnel);

  const railMat = new THREE.MeshStandardMaterial({ color: "#e5e4d9", roughness: 0.7 });
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 8.2), railMat);
    rail.position.set(side * 1.86, 1.02, 2.0);
    root.add(rail);
  }
  root.position.y = 0.1;
  return root;
}

function addBuoy(x, z, color) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.95, 1.65, 8), makeMaterial(color, 0.52));
  body.position.y = 0.7;
  group.add(body);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.28, 8), makeMaterial("#f3e7cb"));
  cap.position.y = 1.65;
  group.add(cap);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffe5a3" }));
  lamp.position.y = 1.95;
  group.add(lamp);
  group.position.set(x, 0, z);
  scene.add(group);
  return group;
}

function buildGates() {
  gateData.forEach((gate, index) => {
    const left = addBuoy(gate.x - 9, gate.z, "#d94c43");
    const right = addBuoy(gate.x + 9, gate.z, "#32a889");
    gates.push({ ...gate, left, right, done: false, index });
  });
}

function buildOcean() {
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(2000, 2000),
    new THREE.MeshPhongMaterial({ color: "#15536e", shininess: 65, specular: "#7eb9c8" })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.55;
  scene.add(sea);

  oceanLines = new THREE.Group();
  const lineMat = new THREE.LineBasicMaterial({ color: "#8bc6d2", transparent: true, opacity: 0.18 });
  for (let i = 0; i < 42; i++) {
    const pts = [];
    const z = i * 7;
    for (let j = 0; j <= 48; j++) {
      const x = -180 + j * 7.5;
      pts.push(new THREE.Vector3(x, -0.49 + Math.sin(j * 0.28 + i) * 0.035, z + Math.sin(j * 0.14 + i) * 0.8));
    }
    oceanLines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  }
  scene.add(oceanLines);
}

function buildDistantLand() {
  islandGroup = new THREE.Group();
  const landMat = new THREE.MeshStandardMaterial({ color: "#527e88", roughness: 1, flatShading: true });
  for (let i = 0; i < 5; i++) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(18 + (i % 3) * 9, 18 + (i % 2) * 12, 5), landMat);
    hill.position.set(-95 + i * 46, 6, 310 + (i % 2) * 12);
    islandGroup.add(hill);
  }
  scene.add(islandGroup);
}

function setupScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#9bcfe0");
  scene.fog = new THREE.Fog("#9bcfe0", 150, 650);
  camera = new THREE.PerspectiveCamera(48, 1, 0.1, 1000);
  camera.position.set(0, 9.2, -24);
  camera.lookAt(0, 1.1, 10);

  scene.add(new THREE.HemisphereLight("#e8f7ff", "#35566a", 2.0));
  const sun = new THREE.DirectionalLight("#fff0d1", 2.1);
  sun.position.set(-35, 70, -20);
  scene.add(sun);

  buildOcean();
  buildDistantLand();
  ship = buildShip();
  scene.add(ship);
  buildGates();

  renderer = new THREE.WebGLRenderer({ antialias: !isMobile, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setSize(mount.clientWidth, mount.clientHeight, false);
  renderer.domElement.setAttribute("aria-hidden", "true");
  mount.appendChild(renderer.domElement);
  resize();
}

function resize() {
  if (!renderer || !camera) return;
  const width = Math.max(1, mount.clientWidth), height = Math.max(1, mount.clientHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

function showToast(message) {
  ui.toast.textContent = message;
  ui.toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => ui.toast.classList.remove("show"), 1500);
}

function updateHud() {
  ui.speed.innerHTML = Math.round(speed) + ' <small>kn</small>';
  ui.checkpoint.textContent = passed + "/5";
  ui.score.textContent = String(score).padStart(4, "0");
  ui.progress.textContent = Math.round((passed + missed) / 5 * 100) + "%";
}

function resetMission() {
  ship.position.set(0, 0.1, 0);
  ship.rotation.set(0, 0, 0);
  yaw = 0;
  speed = 0;
  score = 0;
  passed = 0;
  missed = 0;
  gates.forEach((gate) => { gate.done = false; gate.left.visible = true; gate.right.visible = true; });
  controls.left = controls.right = controls.throttle = false;
  ui.mission.textContent = "Lewati 5 gerbang navigasi";
  updateHud();
}

function startMission() {
  resetMission();
  running = true;
  paused = false;
  ui.start.classList.add("is-hidden");
  ui.pause.classList.add("is-hidden");
  ui.result.classList.add("is-hidden");
  ui.pauseBtn.textContent = "Ⅱ";
  ui.pauseBtn.setAttribute("aria-label", "Jeda permainan");
  showToast("Mesin siap. Selamat berlayar, Kapten!");
}

function pauseMission() {
  if (!running) return;
  paused = !paused;
  ui.pause.classList.toggle("is-hidden", !paused);
  ui.pauseBtn.textContent = paused ? "▶" : "Ⅱ";
  ui.pauseBtn.setAttribute("aria-label", paused ? "Lanjutkan permainan" : "Jeda permainan");
  controls.left = controls.right = controls.throttle = false;
}

function finishMission() {
  running = false;
  paused = false;
  const perfect = missed === 0;
  ui.resultTitle.innerHTML = perfect ? "MISI<br><em>SEMPURNA</em>" : "MISI<br><em>SELESAI</em>";
  ui.resultCopy.textContent = perfect
    ? "Lima gerbang berhasil dilewati. Navigasi yang sangat baik, Kapten!"
    : passed + " gerbang berhasil dilewati dan " + missed + " terlewat. Coba lagi untuk menyempurnakan navigasi.";
  ui.finalScore.textContent = String(score).padStart(4, "0");
  ui.result.classList.remove("is-hidden");
  ui.pauseBtn.textContent = "Ⅱ";
}

function update(dt) {
  const steer = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
  if (controls.throttle) speed = Math.min(maxSpeed, speed + 8.5 * dt);
  else speed = Math.max(0, speed - 2.8 * dt);

  if (steer !== 0) yaw = clamp(yaw + steer * 0.58 * dt, -0.52, 0.52);
  else yaw *= Math.exp(-0.85 * dt);

  const travel = speed * 0.56 * dt;
  ship.position.x = clamp(ship.position.x + Math.sin(yaw) * travel, -27, 27);
  ship.position.z += Math.cos(yaw) * travel;
  ship.rotation.y = yaw;
  ship.position.y = 0.1 + Math.sin(performance.now() * 0.0018) * 0.045;
  ship.rotation.z = -yaw * 0.13 + Math.sin(performance.now() * 0.0012) * 0.008;

  oceanLines.position.z = ship.position.z - 130;
  islandGroup.position.z = ship.position.z - 80;

  for (const gate of gates) {
    if (gate.done || ship.position.z < gate.z) continue;
    gate.done = true;
    if (Math.abs(ship.position.x - gate.x) <= 6.8) {
      passed++;
      score += 100 + Math.round(speed * 2);
      gate.left.visible = false;
      gate.right.visible = false;
      showToast("CHECKPOINT " + passed + "/5 · Berhasil dilewati!");
    } else {
      missed++;
      showToast("Gerbang terlewat. Atur kembali haluanmu.");
    }
    updateHud();
    if (passed + missed === 5) {
      ui.mission.textContent = "Rute navigasi selesai";
      finishMission();
      break;
    }
    const next = gates.find((g) => !g.done);
    ui.mission.textContent = next ? "Arahkan kapal ke gerbang " + (next.index + 1) : "Rute navigasi selesai";
  }

  const targetPosition = new THREE.Vector3(ship.position.x * 0.48, 9.2, ship.position.z - 24);
  camera.position.lerp(targetPosition, 1 - Math.exp(-2.8 * dt));
  camera.lookAt(ship.position.x * 0.5, 1.1, ship.position.z + 10);
  updateHud();
}

function animate(time) {
  requestAnimationFrame(animate);
  const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
  lastTime = time;
  if (running && !paused) update(dt);
  if (renderer && scene && camera) renderer.render(scene, camera);
}

function bindControls() {
  document.querySelectorAll("[data-control]").forEach((button) => {
    const name = button.dataset.control;
    const release = () => { controls[name] = false; button.classList.remove("is-active"); };
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      if (!running || paused) return;
      controls[name] = true;
      button.classList.add("is-active");
      button.setPointerCapture?.(event.pointerId);
    });
    ["pointerup", "pointercancel", "lostpointercapture", "pointerleave"].forEach((type) => button.addEventListener(type, release));
  });

  const keyMap = {
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right",
    ArrowUp: "throttle", w: "throttle", W: "throttle", " ": "throttle"
  };
  window.addEventListener("keydown", (event) => {
    const name = keyMap[event.key];
    if (!name || !running || paused) return;
    event.preventDefault();
    controls[name] = true;
  });
  window.addEventListener("keyup", (event) => {
    const name = keyMap[event.key];
    if (name) controls[name] = false;
  });
  window.addEventListener("blur", () => { controls.left = controls.right = controls.throttle = false; });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && running && !paused) pauseMission();
  });
}

try {
  setupScene();
  bindControls();
  ui.startBtn.addEventListener("click", startMission);
  ui.pauseBtn.addEventListener("click", pauseMission);
  ui.resumeBtn.addEventListener("click", pauseMission);
  ui.restartBtn.addEventListener("click", startMission);
  window.addEventListener("resize", resize, { passive: true });
  updateHud();
  requestAnimationFrame(animate);
} catch (error) {
  console.error("Captain Mission could not start:", error);
  mount.innerHTML = '<div style="padding:24px;color:#fff;text-align:center">Simulasi 3D tidak dapat dijalankan di browser ini. Coba perbarui browser atau aktifkan WebGL.</div>';
  ui.start.classList.remove("is-hidden");
  ui.startBtn.disabled = true;
  ui.startBtn.textContent = "WEBGL TIDAK TERSEDIA";
}
