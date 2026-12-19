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

export function createStage(container, opts = {}) {
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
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
  sky.material.fragmentShader = skyFs.replace("gl_FragColor = vec4( retColor, 1.0 );", "gl_FragColor = vec4( retColor * vec3( 0.7, 0.85, 1.0 ), 1.0 );");
  sky.material.needsUpdate = true;
  scene.add(sky);
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(opts.sunPolar ?? 70), THREE.MathUtils.degToRad(opts.sunAzimuth ?? 200));
  su.sunPosition.value.copy(sunDir);

  /* laut */
  const normals = new THREE.TextureLoader().load("assets/textures/waternormals.jpg", (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  const water = new Water(new THREE.PlaneGeometry(10000, 10000), {
    textureWidth: mobile ? 256 : 512, textureHeight: mobile ? 256 : 512,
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

  /* cahaya + lingkungan dari langit */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const skyEnv = new Sky(); skyEnv.scale.setScalar(10000);
  Object.keys(su).forEach((k) => { skyEnv.material.uniforms[k].value = su[k].value; });
  envScene.add(skyEnv);
  scene.environment = pmrem.fromScene(envScene).texture;
  scene.environmentIntensity = 1.0;
  const sun = new THREE.DirectionalLight("#eef6ff", 2.4);
  sun.position.copy(sunDir).multiplyScalar(300);
  scene.add(sun);
  scene.add(new THREE.HemisphereLight("#bcd7ff", "#2a3b47", 0.9));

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
    scene.add(ore);
    return { idx, cx, ore, panels: [], t: 0 };
  });

  /* model kapal */
  const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/"));
  const ready = new Promise((resolve, reject) => {
    loader.load(D.model3d.src, (gltf) => {
      gltf.scene.traverse((o) => { if (o.isMesh) o.material.side = THREE.FrontSide; });
      scene.add(gltf.scene);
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

  let running = true, onFrame = null;
  const clock = new THREE.Clock();
  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!running) return;
    water.material.uniforms.time.value += dt * 0.45;
    if (onFrame) onFrame(dt, clock.elapsedTime);
    renderer.render(scene, camera);
  }
  loop();

  return {
    THREE, scene, camera, renderer, holds, ready, setHatch,
    onFrame: (fn) => { onFrame = fn; },
    setRunning: (v) => { running = v; },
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
