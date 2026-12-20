import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { Water } from "three/addons/objects/Water.js";
import { Sky } from "three/addons/objects/Sky.js";
import { gradeShip } from "./ship-stage.js?v=27";
import { createCoastalEnvironment } from "./coastal-environment.js?v=1";

const mount = document.getElementById("gameCanvas");
const $ = (id) => document.getElementById(id);
const touchDevice = navigator.maxTouchPoints > 0 || matchMedia("(any-pointer: coarse)").matches;
document.documentElement.classList.toggle("game-touch", touchDevice);
const isMobile = touchDevice || window.matchMedia("(max-width: 700px)").matches;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const DATA = window.ORENTARA || {};
const SEA_Y = ((DATA.model3d && DATA.model3d.sarat_m) || 7.06) * 0.12;
const MODEL_SCALE = 0.12;

const CONFIG = {
  maxSpeed: 12.5,
  acceleration: 3.2,
  coastDeceleration: 1.05,
  brakeDeceleration: 6.2,
  rudderRate: 0.48,
  yawLimit: 0.48,
  worldSpeedScale: 0.78,
  missionTime: 95,
  gateHalfWidth: 9.5,
  gateTolerance: 7.2,
  shipHalfWidth: 1.46
};

const ui = {
  speed: $("speedValue"), checkpoint: $("checkpointValue"), score: $("scoreValue"),
  time: $("timeValue"), mission: $("missionStatus"), progress: $("missionProgress"),
  toast: $("gameToast"), asset: $("assetStatus"),
  start: $("startPanel"), pause: $("pausePanel"), result: $("resultPanel"),
  resultTitle: $("resultTitle"), resultCopy: $("resultCopy"), finalScore: $("finalScore"),
  bestScore: $("bestScore"), pauseBtn: $("pauseBtn"), audioBtn: $("audioBtn"),
  startBtn: $("startBtn"), resumeBtn: $("resumeBtn"), restartBtn: $("restartBtn")
};

let renderer, scene, camera, ship, sea, sky, coastalEnvironment;
let running = false, paused = false, modelReady = false, fallbackModel = false, gameResult = null;
let speed = 0, score = 0, passed = 0, missed = 0, timeRemaining = CONFIG.missionTime;
let yaw = 0, rudder = 0, elapsed = 0, lastTime = 0, lastHud = 0, toastTimer = 0, tick = 0;
let fps = 0, fpsWindow = 0, fpsFrames = 0;
const controls = { left: false, right: false, throttle: false, brake: false };
const gateData = [
  { z: 125, x: 0 }, { z: 250, x: 8 }, { z: 375, x: -8 },
  { z: 500, x: 7 }, { z: 625, x: -5 }
];
const hazardData = [
  { x: -16, z: 72 }, { x: 17, z: 195 }, { x: -18, z: 320 },
  { x: 17, z: 445 }, { x: -16, z: 565 }
];
const gates = [];
const hazards = [];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (current, target, rate, dt) => current + (target - current) * (1 - Math.exp(-rate * dt));
// GLB/camera view convention is mirrored from the control labels: invert the rudder input.
const steeringInput = (left, right) => (left ? 1 : 0) - (right ? 1 : 0);
const checkpointScore = (knots) => 100 + Math.round(knots * 6);
const missionOutcome = (count, reachedHarbor = true, timedOut = false) => count >= 4 && reachedHarbor && !timedOut ? "success" : "failure";
let bestScore = 0;
try { bestScore = Number(localStorage.getItem("orentara-captain-best") || 0) || 0; } catch (_) {}

// A ring of world-space foam particles retains the track through turns.
function buildWake() {
  const count = isMobile ? 600 : 1200;
  const xyz = new Float32Array(count * 3);
  const alpha = new Float32Array(count);
  const particles = Array.from({length: count}, () => ({life: 0}));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(xyz, 3));
  geometry.setAttribute("opacity", new THREE.BufferAttribute(alpha, 1));
  const foam = new THREE.Points(geometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      attribute float opacity;
      varying float a;
      void main(){
        a = opacity;
        vec4 p = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * p;
        gl_PointSize = clamp((150. + 180.*a)/max(1.,-p.z),1.,48.);
      }`,
    fragmentShader: `
      varying float a;
      void main(){
        float d = length(gl_PointCoord - .5);
        gl_FragColor = vec4(.83,.98,1.,a*(1.-smoothstep(.08,.5,d)));
      }`
  }));
  foam.frustumCulled = false;
  scene.add(foam);
  let cursor = 0, carry = 0, stern, length, width;
  return {
    reset() {
      const box = new THREE.Box3().setFromObject(ship);
      stern = box.min.z;
      length = box.max.z - stern;
      width = clamp((box.max.x - box.min.x)*.45, 1, 2);
      particles.forEach(p => p.life = 0);
      alpha.fill(0);
      geometry.attributes.opacity.needsUpdate = true;
      carry = 0;
    },
    step(dt, travel) {
      const power = speed / CONFIG.maxSpeed;
      carry += travel * (reduceMotion ? 6 : isMobile ? 21 : 42);
      const s = Math.sin(yaw), c = Math.cos(yaw);
      while (carry >= 1) {
        carry--;
        const i = cursor++ % count, p = particles[i];
        const side = Math.random() < .5 ? -1 : 1;
        const bow = Math.random() < .36;
        const offset = bow ? side*width : (Math.random()*2-1)*width;
        const along = stern + (bow ? length*(.69+.12*Math.random()) : -Math.random()*.6);
        xyz[i*3] = ship.position.x + along*s + offset*c;
        xyz[i*3+2] = ship.position.z + along*c - offset*s;
        p.drift = (bow ? side : Math.sign(offset))*(.5+Math.random())*power;
        p.dx = c*p.drift - s*power;
        p.dz = -s*p.drift - c*power;
        p.life = p.duration = bow ? 1.55 : 2.7;
        p.strength = (.22+.56*Math.random())*Math.sqrt(power);
        p.spray = bow && !reduceMotion ? Math.random()*.34*power : 0;
      }
      for (let i=0; i<count; i++) {
        const p = particles[i];
        if (p.life <= 0) continue;
        p.life = Math.max(0,p.life-dt);
        xyz[3*i] += p.dx*dt;
        xyz[3*i+2] += p.dz*dt;
        xyz[3*i+1] = SEA_Y+.055+p.spray*Math.max(0,Math.sin(Math.min(1,(p.duration-p.life)*3)*Math.PI));
        alpha[i] = p.strength*(p.life/p.duration)**1.5;
      }
      geometry.attributes.position.needsUpdate = geometry.attributes.opacity.needsUpdate = true;
    }
  };
}
let wake, mode = "standard", recordKey, surfFilter, musicBus, beat = 0, nextBeat = 0;
const modes = {
  practice: [0, 7.2, "Tanpa batas waktu · Capai pelabuhan"],
  standard: [95, 7.2, "95 detik · Lewati minimal 4 gerbang"],
  expert: [82, 5.5, "82 detik · Lewati semua gerbang dekat tengah"]
};
function chooseMode() {
  mode = $("voyage").value;
  [CONFIG.missionTime, CONFIG.gateTolerance, $("rules").textContent] = modes[mode];
  recordKey = "orentara-captain-best" + (mode === "standard" ? "" : "-"+mode);
  bestScore = 0;
  try { bestScore = Number(localStorage.getItem(recordKey)) || 0; } catch {}
}
function tone(hz, at, duration, volume, bus = audioMaster, type = "sine") {
  const voice = audioContext.createOscillator(), env = audioContext.createGain();
  voice.type = type;
  voice.frequency.value = hz;
  env.gain.setValueAtTime(.00001, at);
  env.gain.linearRampToValueAtTime(volume, at+.025);
  env.gain.exponentialRampToValueAtTime(.00001, at+duration);
  voice.connect(env).connect(bus);
  voice.start(at);
  voice.stop(at+duration);
}
function cue(notes, delay=.12) {
  if (!audioContext || audioMuted) return;
  notes.forEach((n,i) => tone(n,audioContext.currentTime+i*delay,.52,.065,audioMaster,"triangle"));
}
const harmony = [[146.83,220,293.66,369.99,440],[110,164.81,277.18,329.63,440],
                 [123.47,185,246.94,293.66,369.99],[98,146.83,246.94,293.66,392]];
function soundtrack(now) {
  if (!musicBus || paused || !running || audioMuted || !$("music").checked) return;
  if (nextBeat < now) nextBeat = now+.015;
  while (nextBeat < now+.12) {
    const chord = harmony[Math.floor(beat/8)%4];
    if (beat%8 === 0) {
      tone(chord[0],nextBeat,2.7,.046,musicBus,"triangle");
      tone(chord[1],nextBeat,2.2,.029,musicBus);
    }
    const note = [2,3,4,3,1,2,4,3][beat%8];
    if (beat%2 === 0 || speed>8) tone(chord[note],nextBeat,1.15,.031,musicBus);
    if (beat%16 === 6) tone(chord[4]*1.5,nextBeat,1.8,.018,musicBus);
    nextBeat += mode === "expert" ? .29 : .36;
    beat++;
  }
}
function mix() {
  if (!audioContext || !musicBus) return;
  const now = audioContext.currentTime, active = running && !paused;
  musicBus.gain.setTargetAtTime(active && $("music").checked ? 1 : 0, now,.06);
  audioAmbienceGain.gain.setTargetAtTime(active ? .055+.42*speed/CONFIG.maxSpeed : 0,now,.15);
  surfFilter.frequency.setTargetAtTime(500+speed*115,now,.12);
}

function material(color, roughness = 0.78, metalness = 0.04) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });
}

function buildOcean() {
  const normals = new THREE.TextureLoader().load("assets/textures/waternormals.jpg", (texture) => {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  });
  sea = new Water(new THREE.PlaneGeometry(5000, 5000), {
    textureWidth: 256,
    textureHeight: 256,
    waterNormals: normals,
    sunDirection: new THREE.Vector3(-0.35, 0.82, -0.44).normalize(),
    sunColor: 0xf4f8ff,
    waterColor: 0x0b4258,
    distortionScale: 2.15,
    fog: true
  });
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = SEA_Y;
  sea.material.uniforms.size.value = 5;
  scene.add(sea);
}

function buildSky() {
  sky = new Sky();
  sky.scale.setScalar(10000);
  const uniforms = sky.material.uniforms;
  uniforms.turbidity.value = 1.8;
  uniforms.rayleigh.value = 2.6;
  uniforms.mieCoefficient.value = 0.004;
  uniforms.mieDirectionalG.value = 0.82;
  const sunPosition = new THREE.Vector3().setFromSphericalCoords(
    1, THREE.MathUtils.degToRad(53), THREE.MathUtils.degToRad(205)
  );
  uniforms.sunPosition.value.copy(sunPosition);
  sky.material.depthWrite = false;
  sky.renderOrder = -1;
  scene.add(sky);
  // Distant ridges remain visible through layered atmospheric haze instead of fading out too early.
  scene.fog = new THREE.Fog(0x9bcfe0, 420, 2600);
}

function buildIslands() {
  coastalEnvironment = createCoastalEnvironment(scene, {
    seaLevel: SEA_Y,
    mobile: isMobile,
    reduceMotion
  });
}

function addBuoy(x, z, color) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.82, 1.55, 10), material(color, 0.48, 0.08));
  body.position.y = 0.78;
  group.add(body);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.52, 8), material("#f1e7d1", 0.58, 0.05));
  cap.position.y = 1.79;
  group.add(cap);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffe6a0" }));
  beacon.position.y = 2.08;
  group.add(beacon);
  group.position.set(x, SEA_Y, z);
  scene.add(group);
  return group;
}

function buildGates() {
  gateData.forEach((gate, index) => {
    const left = addBuoy(gate.x - CONFIG.gateHalfWidth, gate.z, "#d64b42");
    const right = addBuoy(gate.x + CONFIG.gateHalfWidth, gate.z, "#2ca58c");
    const lane = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(gate.x - CONFIG.gateHalfWidth, SEA_Y + 0.12, gate.z),
        new THREE.Vector3(gate.x + CONFIG.gateHalfWidth, SEA_Y + 0.12, gate.z)
      ]),
      new THREE.LineDashedMaterial({ color: "#f5d18b", dashSize: 1.2, gapSize: 0.8, transparent: true, opacity: 0.7 })
    );
    lane.computeLineDistances();
    scene.add(lane);
    gates.push({ ...gate, left, right, lane, done: false, index });
  });
}

function addHazard(x, z) {
  const group = new THREE.Group();
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), material("#52666b", 0.96, 0));
  rock.scale.set(1.25, 0.78, 1.55);
  rock.position.y = -0.12;
  group.add(rock);
  const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.15, 7), material("#e5ad52", 0.55, 0.05));
  marker.position.set(0, 0.78, 0);
  group.add(marker);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffcf73" }));
  beacon.position.y = 1.42;
  group.add(beacon);
  group.position.set(x, SEA_Y, z);
  scene.add(group);
  hazards.push({ x, z, group, hit: false });
}

function buildHarbor() {
  const dockMat = material("#6c7779", 0.86, 0.08);
  const pierMat = material("#879395", 0.82, 0.05);
  [-1, 1].forEach((side) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(7, 1.1, 74), dockMat);
    pier.position.set(side * 21, SEA_Y - 0.42, 708);
    scene.add(pier);
    for (let i = 0; i < 4; i++) {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 3.2, 8), pierMat);
      pile.position.set(side * 21, SEA_Y - 1.8, 680 + i * 19);
      scene.add(pile);
    }
    for (let i = 0; i < 3; i++) {
      const container = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 5.4), material(i % 2 ? "#b85b46" : "#b7a16e", 0.78, 0.06));
      container.position.set(side * (24 + (i % 2) * 5), SEA_Y + 1.1, 700 + i * 7);
      scene.add(container);
    }
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.55, 5.5, 8), material("#e7e1d4", 0.65, 0.05));
  beacon.position.set(0, SEA_Y + 2.75, 750);
  scene.add(beacon);
  const beaconLight = new THREE.PointLight("#ffe2a1", 1.3, 32);
  beaconLight.position.set(0, SEA_Y + 5.8, 750);
  scene.add(beaconLight);
}

function buildFallbackShip() {
  const root = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.05, 12.4), material("#123e69", 0.55, 0.12));
  hull.position.set(0, SEA_Y + 0.25, 5.8);
  root.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.8, 4), material("#123e69", 0.55, 0.12));
  bow.rotation.x = Math.PI / 2;
  bow.position.set(0, SEA_Y + 0.28, 13.5);
  root.add(bow);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.28, 8.8), material("#d6c7a1"));
  deck.position.set(0, SEA_Y + 0.95, 6.5);
  root.add(deck);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 2.8), material("#e7e7df"));
  cabin.position.set(0, SEA_Y + 2.2, 2.5);
  root.add(cabin);
  root.userData.fallback = true;
  scene.add(root);
  return root;
}

function loadShipModel() {
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_url, loaded, total) => {
    if (ui.asset && total) ui.asset.textContent = "Memuat model kapal ORENTARA · " + Math.round(loaded / total * 100) + "%";
  };
  const draco = new DRACOLoader(manager);
  draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
  const loader = new GLTFLoader(manager).setDRACOLoader(draco);
  const source = (DATA.model3d && DATA.model3d.src) || "assets/model/orentara.glb";
  loader.load(source, (gltf) => {
    ship = gltf.scene;
    ship.scale.setScalar(MODEL_SCALE);
    ship.rotation.y = -Math.PI / 2;
    ship.position.set(0, 0, 0);
    ship.traverse((object) => {
      if (!object.isMesh) return;
      const mats = Array.isArray(object.material) ? object.material : [object.material];
      mats.forEach((mat) => { if (mat) mat.side = THREE.FrontSide; });
      object.castShadow = !isMobile;
      object.receiveShadow = !isMobile;
    });
    gradeShip(ship);
    scene.add(ship);
    ship.updateMatrixWorld(true);
    modelReady = true;
    draco.dispose();
    ui.asset.textContent = "Model kapal ORENTARA siap dimainkan.";
    ui.startBtn.disabled = false;
    ui.startBtn.textContent = "MULAI MISI";
  }, undefined, (error) => {
    console.error("ORENTARA GLB failed to load:", error);
    ship = buildFallbackShip();
    modelReady = true;
    fallbackModel = true;
    ui.asset.textContent = "Model utama tidak termuat. Mode visual cadangan aktif.";
    ui.startBtn.disabled = false;
    ui.startBtn.textContent = "MULAI MISI";
    draco.dispose();
  });
}

function setupScene() {
  scene = new THREE.Scene();
  wake = buildWake();
  scene.background = new THREE.Color("#9bcfe0");
  buildSky();
  camera = new THREE.PerspectiveCamera(isMobile ? 55 : 47, 1, 0.1, 5000);
  camera.position.set(0, SEA_Y + 9.5, -24);
  camera.lookAt(0, SEA_Y + 2, 8);

  scene.add(new THREE.HemisphereLight("#e8f7ff", "#35566a", 1.7));
  const sun = new THREE.DirectionalLight("#fff0d1", 2.2);
  sun.position.set(-45, SEA_Y + 90, -55);
  sun.target.position.set(0, SEA_Y, 80);
  sun.castShadow = !isMobile;
  sun.shadow.mapSize.setScalar(isMobile ? 512 : 1024);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 80, bottom: -60, near: 1, far: 260 });
  scene.add(sun, sun.target);

  buildOcean();
  buildIslands();
  buildGates();
  hazardData.forEach((item) => addHazard(item.x, item.z));
  buildHarbor();

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !isMobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(mount.clientWidth, mount.clientHeight, false);
  renderer.domElement.setAttribute("aria-hidden", "true");
  mount.appendChild(renderer.domElement);

  resize();
  loadShipModel();
}

function resize() {
  if (!renderer || !camera) return;
  const width = Math.max(1, mount.clientWidth);
  const height = Math.max(1, mount.clientHeight);
  camera.aspect = width / height;
  camera.fov = camera.aspect < 0.9 ? 57 : 47;
  camera.updateProjectionMatrix();
  // Keep phone detail high while bounding the antialiased buffer on large tablets.
  const ratio = Math.min(window.devicePixelRatio || 1, isMobile ? 2.5 : 1.55,
    isMobile ? Math.sqrt(2600000 / (width * height)) : Infinity);
  renderer.setDrawingBufferSize(width, height, ratio);
}

function showToast(message) {
  ui.toast.textContent = message;
  ui.toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => ui.toast.classList.remove("show"), 1550);
}

function formatTime(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

function updateHud() {
  ui.speed.innerHTML = Math.round(speed) + ' <small>kn</small>';
  ui.checkpoint.textContent = passed + "/5";
  ui.score.textContent = String(score).padStart(4, "0");
  ui.time.textContent = mode === "practice" ? "∞" : formatTime(timeRemaining);
  ui.progress.textContent = Math.round((passed + missed) / gateData.length * 100) + "%";
  const next = gates.find((gate) => !gate.done);
  if (next) {
    const distance = Math.max(0, Math.round(next.z - (ship ? ship.position.z : 0)));
    ui.mission.textContent = "Gerbang " + (next.index + 1) + " · " + distance + " m";
  } else {
    const distance = Math.max(0, Math.round(710 - (ship ? ship.position.z : 0)));
    ui.mission.textContent = "Pelabuhan tujuan · " + distance + " m";
  }
}

function clearControls() {
  Object.keys(controls).forEach((key) => { controls[key] = false; });
  document.querySelectorAll("[data-control]").forEach((button) => button.classList.remove("is-active"));
}

function resetMission() {
  if (ship) {
    ship.position.set(0, 0, 0);
    ship.rotation.set(0, ship.userData.fallback ? 0 : -Math.PI / 2, 0);
  }
  wake.reset();
  nextBeat = beat = 0;
  yaw = 0;
  rudder = 0;
  gameResult = null;
  speed = 0;
  score = 0;
  passed = 0;
  missed = 0;
  timeRemaining = CONFIG.missionTime;
  elapsed = 0;
  gates.forEach((gate) => {
    gate.done = false;
    gate.left.visible = true;
    gate.right.visible = true;
    gate.lane.visible = true;
  });
  hazards.forEach((hazard) => { hazard.hit = false; hazard.group.visible = true; });
  clearControls();
  updateHud();
}

function startMission() {
  if (!modelReady || !ship) return;
  chooseMode();
  resetMission();
  running = true;
  paused = false;
  ui.start.classList.add("is-hidden");
  ui.pause.classList.add("is-hidden");
  ui.result.classList.add("is-hidden");
  ui.pauseBtn.textContent = "Ⅱ";
  ui.pauseBtn.setAttribute("aria-label", "Jeda permainan");
  initAudio();
  if (audioContext && audioContext.state === "suspended") audioContext.resume().catch(() => {});
  if (audioEngineGain && audioContext) audioEngineGain.gain.setTargetAtTime(0.012, audioContext.currentTime, 0.25);
  window.OpenDesignGameSDK?.lifecycle?.gameplayStart?.();
  showToast("Mesin siap. Selamat berlayar, Kapten!");
}

function pauseMission(force) {
  if (!running) return;
  paused = force === undefined ? !paused : !!force;
  ui.pause.classList.toggle("is-hidden", !paused);
  ui.pauseBtn.textContent = paused ? "▶" : "Ⅱ";
  ui.pauseBtn.setAttribute("aria-label", paused ? "Lanjutkan permainan" : "Jeda permainan");
  clearControls();
  if (audioEngineGain && audioContext) audioEngineGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.12);
  mix();
  if (paused) window.OpenDesignGameSDK?.lifecycle?.gameplayStop?.();
  else {
    if (audioContext && audioContext.state === "suspended") audioContext.resume().catch(() => {});
    if (audioEngineGain && audioContext) audioEngineGain.gain.setTargetAtTime(0.012, audioContext.currentTime, 0.25);
    window.OpenDesignGameSDK?.lifecycle?.gameplayStart?.();
  }
}

function finishMission(timedOut = false) {
  running = false;
  paused = false;
  clearControls();
  const reachedHarbor = !timedOut && !!ship && ship.position.z >= 700;
  const success = reachedHarbor && passed >= ({practice:0, standard:4, expert:5})[mode];
  mix();
  cue(success ? [392,494,587,784] : [330,247,196]);
  gameResult = success ? "success" : "failure";
  if (success && passed === gateData.length) score += 250;
  if (score > bestScore) {
    bestScore = score;
    try { localStorage.setItem(recordKey, String(bestScore)); } catch (_) {}
  }
  ui.resultTitle.innerHTML = success ? "MISI<br><em>BERHASIL</em>" : "MISI<br><em>GAGAL</em>";
  ui.resultCopy.textContent = success
    ? (passed === 5 ? "Lima gerbang berhasil dilewati. Kapal ORENTARA tiba di pelabuhan dengan navigasi sempurna, Kapten!" : passed + " gerbang berhasil dilewati. Kapal berhasil mencapai area pelabuhan tujuan.")
    : (timedOut ? "Waktu habis sebelum kapal mencapai pelabuhan. " : "Target navigasi belum terpenuhi. ") + passed + " dari 5 gerbang berhasil dilewati. Atur kecepatan dan haluan, lalu coba kembali.";
  ui.finalScore.textContent = String(score).padStart(4, "0");
  ui.bestScore.textContent = String(bestScore).padStart(4, "0");
  ui.result.classList.remove("is-hidden");
  ui.pause.classList.add("is-hidden");
  ui.pauseBtn.textContent = "Ⅱ";
  if (audioEngineGain && audioContext) audioEngineGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.12);
  window.OpenDesignGameSDK?.lifecycle?.gameplayStop?.();
  if (mode === "standard") window.OpenDesignGameSDK?.engagement?.submitScore?.(score);
  showToast(success ? "Misi berhasil diselesaikan!" : timedOut ? "Waktu habis. Coba lagi, Kapten." : "Jumlah gerbang belum cukup.");
}

let audioContext = null, audioMaster = null, audioAmbienceGain = null, audioEngineGain = null, audioEngineOsc = null, audioMuted = false;
function initAudio() {
  if (audioContext) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    audioContext = new AudioContextClass();
    audioMaster = audioContext.createGain();
    audioMaster.gain.value = audioMuted ? 0 : 0.7;
    audioMaster.connect(audioContext.destination);

    musicBus = audioContext.createGain();
    musicBus.connect(audioMaster);
    const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 2, audioContext.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < channel.length; i++) channel[i] = (Math.random() * 2 - 1) * 0.16;
    const noise = audioContext.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const lowPass = audioContext.createBiquadFilter();
    surfFilter = lowPass;
    lowPass.type = "lowpass";
    lowPass.frequency.value = 480;
    audioAmbienceGain = audioContext.createGain();
    audioAmbienceGain.gain.value = 0;
    noise.connect(lowPass).connect(audioAmbienceGain).connect(audioMaster);
    noise.start();

    audioEngineOsc = audioContext.createOscillator();
    audioEngineOsc.type = "triangle";
    audioEngineOsc.frequency.value = 48;
    audioEngineGain = audioContext.createGain();
    audioEngineGain.gain.value = 0.0001;
    audioEngineOsc.connect(audioEngineGain).connect(audioMaster);
    audioEngineOsc.start();
  } catch (error) {
    console.warn("Audio tidak tersedia:", error);
    audioContext = null;
  }
}

function setMuted(value) {
  audioMuted = !!value;
  if (audioMaster && audioContext) audioMaster.gain.setTargetAtTime(audioMuted ? 0 : 0.7, audioContext.currentTime, 0.04);
  ui.audioBtn.setAttribute("aria-pressed", String(audioMuted));
  ui.audioBtn.setAttribute("aria-label", audioMuted ? "Nyalakan suara" : "Matikan suara");
  ui.audioBtn.textContent = audioMuted ? "×" : "♫";
}

function playCheckpointSound() {
  if (!audioContext || audioMuted) return;
  const now = audioContext.currentTime;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(560, now);
  osc.frequency.exponentialRampToValueAtTime(920, now + 0.16);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.07, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
  osc.connect(gain).connect(audioMaster);
  osc.start(now);
  osc.stop(now + 0.34);
}

function updateAudio() {
  if (!audioContext || !audioEngineOsc || !audioEngineGain) return;
  const now = audioContext.currentTime;
  mix();
  soundtrack(now);
  audioEngineOsc.frequency.setTargetAtTime(46 + speed * 3.2, now, 0.12);
  const target = running && !paused ? 0.008 + (speed / CONFIG.maxSpeed) * 0.014 : 0.0001;
  audioEngineGain.gain.setTargetAtTime(audioMuted ? 0.0001 : target, now, 0.18);
}

function update(dt) {
  elapsed += dt;
  if (mode !== "practice") timeRemaining = Math.max(0, timeRemaining - dt);
  const steerInput = steeringInput(controls.left, controls.right);
  rudder = damp(rudder, steerInput, 4.2, dt);

  if (controls.brake) speed = Math.max(0, speed - CONFIG.brakeDeceleration * dt);
  else if (controls.throttle) speed = Math.min(CONFIG.maxSpeed, speed + CONFIG.acceleration * dt);
  else speed = Math.max(0, speed - CONFIG.coastDeceleration * dt);

  yaw = clamp(yaw + rudder * CONFIG.rudderRate * (0.18 + speed / CONFIG.maxSpeed * 0.82) * dt, -CONFIG.yawLimit, CONFIG.yawLimit);
  const travel = speed * CONFIG.worldSpeedScale * dt;
  ship.position.x = clamp(ship.position.x + Math.sin(yaw) * travel, -37, 37);
  ship.position.z += Math.cos(yaw) * travel;
  ship.position.y = Math.sin(elapsed * 1.65) * (reduceMotion ? 0.012 : 0.035);
  ship.rotation.y = (ship.userData.fallback ? 0 : -Math.PI / 2) + yaw;
  ship.rotation.z = -rudder * 0.045 + Math.sin(elapsed * 1.12) * (reduceMotion ? 0.001 : 0.006);

  wake.step(dt, travel);
  if (sea && !reduceMotion) sea.material.uniforms.time.value += dt * 0.42;

  hazards.forEach((hazard) => {
    if (hazard.hit || Math.abs(ship.position.z - hazard.z) > 4.2) return;
    if (Math.abs(ship.position.x - hazard.x) < 3.8) {
      hazard.hit = true;
      hazard.group.visible = false;
      cue([135,82,52],.06);
      speed *= 0.42;
      score = Math.max(0, score - 50);
      showToast("Rintangan laut! Kecepatan berkurang · -50 poin");
    }
  });

  for (const gate of gates) {
    if (gate.done || ship.position.z < gate.z) continue;
    gate.done = true;
    if (Math.abs(ship.position.x - gate.x) <= CONFIG.gateTolerance) {
      passed++;
      score += checkpointScore(speed);
      gate.left.visible = false;
      gate.right.visible = false;
      gate.lane.visible = false;
      playCheckpointSound();
      showToast("CHECKPOINT " + passed + "/5 · Berhasil dilewati!");
    } else {
      missed++;
      cue([330,220]);
      score = Math.max(0, score - 35);
      showToast("Gerbang terlewat. Atur kembali haluanmu.");
    }
    updateHud();
  }
  if (running && passed + missed === gateData.length && ship.position.z >= 700) finishMission(false);

  const mobileView = camera.aspect < 0.9;
  const followDistance = mobileView ? 24 : 18.5;
  const followHeight = mobileView ? 10 : 8;
  const cameraTarget = new THREE.Vector3(
    ship.position.x - Math.sin(yaw) * 4.5,
    SEA_Y + followHeight,
    ship.position.z - Math.cos(yaw) * followDistance
  );
  camera.position.lerp(cameraTarget, 1 - Math.exp(-2.6 * dt));
  const lookTarget = new THREE.Vector3(
    ship.position.x + Math.sin(yaw) * 4.5,
    SEA_Y + 2.0,
    ship.position.z + Math.cos(yaw) * 8.0
  );
  camera.lookAt(lookTarget);

  if (mode !== "practice" && timeRemaining <= 0 && running) finishMission(true);
  if (performance.now() - lastHud > 120) {
    updateHud();
    lastHud = performance.now();
  }
  updateAudio();
}

function animate(time) {
  requestAnimationFrame(animate);
  const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
  lastTime = time;
  tick++;
  fpsWindow += dt;
  fpsFrames++;
  if (fpsWindow >= 0.5) {
    fps = Math.round(fpsFrames / fpsWindow);
    fpsWindow = 0;
    fpsFrames = 0;
  }
  if (running && !paused && !document.hidden) update(dt);
  if (coastalEnvironment && !document.hidden) coastalEnvironment.update(ship ? ship.position : null, time * 0.001);
  if (renderer && scene && camera && !document.hidden) renderer.render(scene, camera);
}

function bindControls() {
  document.querySelectorAll("[data-control]").forEach((button) => {
    const name = button.dataset.control;
    const release = () => {
      controls[name] = false;
      button.classList.remove("is-active");
    };
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      if (!running || paused) return;
      controls[name] = true;
      button.classList.add("is-active");
      button.setPointerCapture?.(event.pointerId);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => button.addEventListener(type, release));
  });

  const keyMap = {
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right",
    ArrowUp: "throttle", w: "throttle", W: "throttle", " ": "throttle",
    ArrowDown: "brake", s: "brake", S: "brake"
  };
  window.addEventListener("keydown", (event) => {
    if (event.target.tagName === "SELECT") return;
    const name = keyMap[event.key];
    if (event.key === "Escape" || event.key.toLowerCase() === "p") {
      if (running) { event.preventDefault(); pauseMission(); }
      return;
    }
    if (!name || !running || paused) return;
    event.preventDefault();
    if (name === "left") controls.right = false;
    if (name === "right") controls.left = false;
    controls[name] = true;
  });
  window.addEventListener("keyup", (event) => {
    const name = keyMap[event.key];
    if (name) controls[name] = false;
  });
  window.addEventListener("blur", clearControls);
  window.addEventListener("keydown", (event) => {
    if (event.target.tagName === "SELECT") return;
    if (event.metaKey || event.altKey || event.ctrlKey) clearControls();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && running && !paused) pauseMission(true);
  });
}

function runSelfTests() {
  const scenery = coastalEnvironment?.getStats?.() || {};
  return {
    "coastal-mountain-ranges": { pass: scenery.mountainRanges >= 8, detail: "Pegunungan pesisir memiliki beberapa punggung bukit dengan bentuk tidak simetris." },
    "small-coastal-islets": { pass: scenery.smallIslets >= 4, detail: "Pulau kecil dan batu karang tersebar di sisi jalur kapal." },
    "three-layer-fog": { pass: scenery.fogLayers === 3, detail: "Tiga lapisan kabut atmosferik dibuat pada jarak berbeda." },
    "mountain-parallax": { pass: scenery.parallaxLayers >= 15, detail: "Pulau, pegunungan, dan kabut bergerak dengan faktor paralaks berbeda." },
    "left-right-steering": { pass: steeringInput(true, false) === 1 && steeringInput(false, true) === -1, detail: "Input kiri dan kanan menghasilkan arah kemudi yang berlawanan dan sesuai label kontrol." },
    "five-navigation-gates": { pass: gateData.length === 5, detail: "Misi memiliki tepat lima checkpoint." },
    "safe-gate-clearance": { pass: CONFIG.gateTolerance + CONFIG.shipHalfWidth < CONFIG.gateHalfWidth, detail: "Batas lolos memberi ruang untuk lebar kapal." },
    "speed-reward": { pass: checkpointScore(CONFIG.maxSpeed) > checkpointScore(4), detail: "Kecepatan lebih tinggi memberi skor checkpoint lebih besar." },
    "clear-win-condition": { pass: missionOutcome(4, true, false) === "success" && missionOutcome(3, true, false) === "failure", detail: "Empat checkpoint cukup jika kapal tiba di pelabuhan." },
    "harbor-required": { pass: missionOutcome(5, false, false) === "failure" && missionOutcome(5, true, false) === "success" && missionOutcome(5, true, true) === "failure", detail: "Misi belum selesai sebelum kapal tiba di pelabuhan." },
    "time-limit": { pass: CONFIG.missionTime >= 80, detail: "Batas waktu cukup untuk menyelesaikan lima checkpoint." }
  };
}

function sendAction(action) {
  if (typeof action === "string") {
    if (action === "start" || action === "restart") startMission();
    else if (action === "pause") pauseMission(true);
    else if (action === "resume") pauseMission(false);
    else if (action === "release") clearControls();
    else if (controls[action] !== undefined) controls[action] = true;
    return true;
  }
  if (action && action.control && controls[action.control] !== undefined) {
    controls[action.control] = !!action.pressed;
    return true;
  }
  return false;
}

function exposeGameHooks() {
  window.__omGame = {
    getState: () => ({
      selfId: "player-1",
      players: { "player-1": { connected: true, x: ship ? ship.position.x : 0, y: 0, z: ship ? ship.position.z : 0 } },
      phase: !modelReady ? "loading" : running ? (paused ? "paused" : "playing") : ui.result.classList.contains("is-hidden") ? "ready" : "finished",
      result: !running && !ui.result.classList.contains("is-hidden") ? gameResult : null
    }),
    getStats: () => ({
      fps,
      drawCalls: renderer ? renderer.info.render.calls : 0,
      triangles: renderer ? renderer.info.render.triangles : 0,
      entities: gates.length * 2 + hazards.length + (ship ? 1 : 0),
      tick
    }),
    sendAction,
    runSelfTests,
    tuning: {
      get: () => ({ ...CONFIG }),
      set: (id, value) => {
        if (!(id in CONFIG) || !Number.isFinite(Number(value))) return false;
        CONFIG[id] = Number(value);
        return true;
      }
    }
  };
}

function bindUi() {
  chooseMode();
  $("voyage").addEventListener("change", chooseMode);
  $("music").addEventListener("change", mix);
  $("changeMode").onclick = () => {
    ui.result.classList.add("is-hidden");
    ui.start.classList.remove("is-hidden");
    $("voyage").focus();
  };
  ui.startBtn.addEventListener("click", startMission);
  ui.pauseBtn.addEventListener("click", () => pauseMission());
  ui.resumeBtn.addEventListener("click", () => pauseMission(false));
  ui.restartBtn.addEventListener("click", startMission);
  ui.audioBtn.addEventListener("click", () => {
    initAudio();
    setMuted(!audioMuted);
    if (audioContext && audioContext.state === "suspended") audioContext.resume().catch(() => {});
  });
  bindControls();
}

async function initHostSdk() {
  const sdk = window.OpenDesignGameSDK;
  try {
    await sdk?.init?.();
    sdk?.lifecycle?.firstFrameReady?.();
    sdk?.lifecycle?.ready?.();
    sdk?.platform?.onAudioChange?.((enabled) => setMuted(!enabled));
    sdk?.platform?.onPauseChange?.((hostPaused) => {
      if (running) pauseMission(!!hostPaused);
    });
  } catch (_) {
    // The standalone website remains fully playable without a host SDK.
  }
}

try {
  setupScene();
  bindUi();
  exposeGameHooks();
  updateHud();
  initHostSdk();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(mount);
  window.addEventListener("resize", resize, { passive: true });
  requestAnimationFrame(animate);
} catch (error) {
  console.error("Captain Mission could not start:", error);
  mount.innerHTML = '<div style="padding:24px;color:#fff;text-align:center">Simulasi 3D tidak dapat dijalankan di browser ini. Coba perbarui browser atau aktifkan WebGL.</div>';
  ui.asset.textContent = "WebGL atau modul 3D tidak tersedia di browser ini.";
  ui.startBtn.disabled = true;
  ui.startBtn.textContent = "WEBGL TIDAK TERSEDIA";
}
