import * as THREE from "three";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function boundaryAt(angle, seed) {
  return 0.78
    + 0.055 * Math.sin(angle * 3 + seed)
    + 0.028 * Math.sin(angle * 7 - seed * 0.63)
    + 0.016 * Math.sin(angle * 11 + seed * 0.31);
}

function terrainHeight(x, z, config, seaLevel) {
  const nx = x / (config.width * 0.5);
  const nz = z / (config.depth * 0.5);
  const angle = Math.atan2(nz, nx);
  const boundary = boundaryAt(angle, config.seed);
  const radius = Math.sqrt(nx * nx * 0.92 + nz * nz * 1.08);

  if (radius >= boundary) return seaLevel - 3.8;

  const inland = clamp(1 - radius / boundary, 0, 1);
  let height = 0.82 + Math.pow(inland, 1.48) * 2.1;

  for (const peak of config.peaks) {
    const dx = (x - peak.x) / peak.rx;
    const dz = (z - peak.z) / peak.rz;
    const q = dx * dx * 0.92 + dz * dz * 1.12;
    if (q < 1) {
      const ridgeNoise = 0.94
        + 0.045 * Math.sin(x * 0.16 + config.seed)
        + 0.025 * Math.cos(z * 0.2 - config.seed);
      height += peak.height * Math.pow(1 - q, 1.22) * ridgeNoise;
    }
  }

  const surfaceNoise = (
    Math.sin(x * 0.13 + config.seed) * Math.cos(z * 0.17 - config.seed)
    + Math.sin((x + z) * 0.075 + config.seed * 0.7)
  ) * 0.22;

  return seaLevel + Math.max(0.45, height + surfaceNoise);
}

function terrainColor(height, seaLevel, variation) {
  const elevation = height - seaLevel;
  let color;
  if (elevation < 1.7) color = new THREE.Color("#b6a27c");
  else if (elevation < 8) color = new THREE.Color("#667e62");
  else if (elevation < 23) color = new THREE.Color("#536b5e");
  else if (elevation < 43) color = new THREE.Color("#65736f");
  else color = new THREE.Color("#87928e");
  color.multiplyScalar(0.94 + variation * 0.12);
  return color;
}

function createTerrain(config, seaLevel) {
  const segmentsX = config.width > 240 ? 64 : 42;
  const segmentsZ = config.depth > 160 ? 38 : 28;
  const positions = [];
  const colors = [];
  const indices = [];
  const color = new THREE.Color();

  for (let iz = 0; iz <= segmentsZ; iz++) {
    const z = (iz / segmentsZ - 0.5) * config.depth;
    for (let ix = 0; ix <= segmentsX; ix++) {
      const x = (ix / segmentsX - 0.5) * config.width;
      const y = terrainHeight(x, z, config, seaLevel);
      const variation = (Math.sin(ix * 12.9898 + iz * 78.233 + config.seed) * 43758.5453) % 1;
      positions.push(x, y, z);
      color.copy(terrainColor(y, seaLevel, Math.abs(variation)));
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let iz = 0; iz < segmentsZ; iz++) {
    for (let ix = 0; ix < segmentsX; ix++) {
      const a = iz * (segmentsX + 1) + ix;
      const b = a + 1;
      const c = a + segmentsX + 1;
      const d = c + 1;
      // Winding order keeps the terrain normals facing upward.
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
    flatShading: true,
    side: THREE.DoubleSide
  }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createShoreline(config, seaLevel) {
  const segments = 64;
  const cliffPositions = [];
  const cliffColors = [];
  const cliffIndices = [];
  const beachPositions = [];
  const beachColors = [];
  const beachIndices = [];
  const cliffTop = seaLevel + 0.84;
  const cliffBottom = seaLevel - 4.8;
  const topColor = new THREE.Color("#716d5d");
  const bottomColor = new THREE.Color("#394b4d");
  const sandColor = new THREE.Color("#c1ae84");

  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const edge = boundaryAt(angle, config.seed);
    const x = Math.cos(angle) * config.width * 0.5 * edge;
    const z = Math.sin(angle) * config.depth * 0.5 * edge;
    const innerX = x * 0.925;
    const innerZ = z * 0.925;

    cliffPositions.push(x, cliffTop, z, x * 1.025, cliffBottom, z * 1.025);
    cliffColors.push(topColor.r, topColor.g, topColor.b, bottomColor.r, bottomColor.g, bottomColor.b);

    beachPositions.push(x, seaLevel + 0.88, z, innerX, seaLevel + 0.92, innerZ);
    beachColors.push(
      sandColor.r, sandColor.g, sandColor.b,
      sandColor.r * 0.92, sandColor.g * 0.92, sandColor.b * 0.92
    );

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      cliffIndices.push(a, b, c, b, d, c);
      beachIndices.push(a, c, b, b, c, d);
    }
  }

  const cliffGeometry = new THREE.BufferGeometry();
  cliffGeometry.setAttribute("position", new THREE.Float32BufferAttribute(cliffPositions, 3));
  cliffGeometry.setAttribute("color", new THREE.Float32BufferAttribute(cliffColors, 3));
  cliffGeometry.setIndex(cliffIndices);
  cliffGeometry.computeVertexNormals();

  const beachGeometry = new THREE.BufferGeometry();
  beachGeometry.setAttribute("position", new THREE.Float32BufferAttribute(beachPositions, 3));
  beachGeometry.setAttribute("color", new THREE.Float32BufferAttribute(beachColors, 3));
  beachGeometry.setIndex(beachIndices);
  beachGeometry.computeVertexNormals();

  const cliff = new THREE.Mesh(cliffGeometry, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.98, metalness: 0, flatShading: true, side: THREE.DoubleSide
  }));
  const beach = new THREE.Mesh(beachGeometry, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide
  }));
  cliff.castShadow = true;
  cliff.receiveShadow = true;
  return { cliff, beach };
}

function createVegetation(config, seaLevel, mobile) {
  const random = seededRandom(config.seed * 97 + 13);
  const treePositions = [];
  const bushPositions = [];
  const treeCount = config.trees || 0;
  const maxAttempts = treeCount * 12;

  for (let attempt = 0; attempt < maxAttempts && treePositions.length < treeCount; attempt++) {
    const x = (random() - 0.5) * config.width * 0.78;
    const z = (random() - 0.5) * config.depth * 0.78;
    const y = terrainHeight(x, z, config, seaLevel);
    const elevation = y - seaLevel;
    if (elevation < 2.4 || elevation > (config.treeLimit || 20)) continue;
    treePositions.push({ x, y, z, scale: 0.68 + random() * 0.58, variant: random() > 0.5 ? 1 : 0 });
  }

  for (let attempt = 0; attempt < 42 && bushPositions.length < 14; attempt++) {
    const x = (random() - 0.5) * config.width * 0.82;
    const z = (random() - 0.5) * config.depth * 0.82;
    const y = terrainHeight(x, z, config, seaLevel);
    if (y - seaLevel < 1.5 || y - seaLevel > 15) continue;
    bushPositions.push({ x, y, z, scale: 0.55 + random() * 0.7 });
  }

  const group = new THREE.Group();
  if (!treePositions.length && !bushPositions.length) return group;

  const dummy = new THREE.Object3D();
  if (treePositions.length) {
    const trunkGeometry = new THREE.CylinderGeometry(0.12, 0.19, 1.05, 5);
    const crownGeometry = new THREE.ConeGeometry(0.78, 1.9, 5);
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: "#594b39", roughness: 1 });
    const crownMaterials = [
      new THREE.MeshStandardMaterial({ color: "#345c48", roughness: 1, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: "#476c50", roughness: 1, flatShading: true })
    ];

    const crownCounts = [
      treePositions.filter((tree) => tree.variant === 0).length,
      treePositions.filter((tree) => tree.variant === 1).length
    ];
    const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, treePositions.length);
    const crowns = crownMaterials.map((mat, index) => crownCounts[index]
      ? new THREE.InstancedMesh(crownGeometry, mat, crownCounts[index])
      : null);
    let trunkIndex = 0;
    const crownIndices = [0, 0];

    treePositions.forEach((tree) => {
      const s = tree.scale;
      dummy.position.set(tree.x, tree.y + 0.52 * s, tree.z);
      dummy.scale.set(s, s, s);
      dummy.rotation.set(0, random() * Math.PI * 2, 0);
      dummy.updateMatrix();
      trunks.setMatrixAt(trunkIndex++, dummy.matrix);

      const crown = crowns[tree.variant];
      if (crown) {
        dummy.position.set(tree.x, tree.y + 1.72 * s, tree.z);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        crown.setMatrixAt(crownIndices[tree.variant]++, dummy.matrix);
      }
    });

    trunks.instanceMatrix.needsUpdate = true;
    trunks.castShadow = !mobile;
    crowns.filter(Boolean).forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = !mobile; });
    group.add(trunks, ...crowns.filter(Boolean));
  }

  if (bushPositions.length) {
    const bushGeometry = new THREE.IcosahedronGeometry(0.62, 0);
    const bushMaterial = new THREE.MeshStandardMaterial({ color: "#547553", roughness: 1, flatShading: true });
    const bushes = new THREE.InstancedMesh(bushGeometry, bushMaterial, bushPositions.length);
    bushPositions.forEach((bush, index) => {
      dummy.position.set(bush.x, bush.y + 0.35 * bush.scale, bush.z);
      dummy.scale.set(bush.scale, bush.scale * 0.72, bush.scale);
      dummy.rotation.set(0, random() * Math.PI * 2, 0);
      dummy.updateMatrix();
      bushes.setMatrixAt(index, dummy.matrix);
    });
    bushes.instanceMatrix.needsUpdate = true;
    bushes.castShadow = !mobile;
    group.add(bushes);
  }

  return group;
}

function createIsland(config, seaLevel, mobile) {
  const group = new THREE.Group();
  const terrain = createTerrain(config, seaLevel);
  const shoreline = createShoreline(config, seaLevel);
  const vegetation = createVegetation(config, seaLevel, mobile);
  group.add(terrain, shoreline.cliff, shoreline.beach, vegetation);

  const random = seededRandom(config.seed * 211 + 7);
  const rockCount = config.rocks || 4;
  for (let i = 0; i < rockCount; i++) {
    const angle = random() * Math.PI * 2;
    const edge = boundaryAt(angle, config.seed) * 0.97;
    const x = Math.cos(angle) * config.width * 0.5 * edge;
    const z = Math.sin(angle) * config.depth * 0.5 * edge;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: i % 2 ? "#66716d" : "#77786c", roughness: 1, flatShading: true })
    );
    const scale = 0.65 + random() * 1.1;
    rock.position.set(x, seaLevel + 0.45 + scale * 0.28, z);
    rock.scale.set(scale * 1.35, scale * 0.7, scale);
    rock.rotation.set(random() * 0.3, random() * Math.PI, random() * 0.2);
    rock.castShadow = !mobile;
    group.add(rock);
  }

  group.position.set(config.x, 0, config.z);
  group.userData.parallax = {
    baseX: config.x,
    baseZ: config.z,
    depth: config.depthFactor,
    phase: config.seed * 0.73,
    sway: config.sway || 0.35
  };
  return group;
}

function createFogBank(config, seaLevel) {
  const group = new THREE.Group();
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(config.color || "#d5e2e2") },
      uOpacity: { value: config.opacity },
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float vertical = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.56, 1.0, vUv.y));
        float edges = smoothstep(0.0, 0.1, vUv.x) * (1.0 - smoothstep(0.9, 1.0, vUv.x));
        float drift = 0.9 + 0.1 * sin(vUv.x * 18.0 + uTime * 0.16);
        float softBand = 0.82 + 0.18 * sin(vUv.y * 8.0 + vUv.x * 4.0);
        float alpha = uOpacity * vertical * edges * drift * softBand;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(config.width, config.height, 1, 1), material);
  mesh.position.y = seaLevel + config.yOffset;
  mesh.renderOrder = 3;
  group.add(mesh);
  group.position.set(0, 0, config.z);
  group.userData.parallax = {
    baseX: 0,
    baseZ: config.z,
    depth: config.depthFactor,
    phase: config.seed,
    sway: config.sway || 0.15
  };
  return { group, material };
}

export function createCoastalEnvironment(scene, options = {}) {
  const seaLevel = options.seaLevel ?? 0.85;
  const mobile = !!options.mobile;
  const reduceMotion = !!options.reduceMotion;
  const parallaxLayers = [];
  const fogMaterials = [];

  const islands = [
    // Foreground coast: rugged, asymmetrical islands with a visible beach and cliff edge.
    { x: -108, z: 175, width: 112, depth: 86, depthFactor: 0.98, seed: 11, trees: 22, rocks: 5, sway: 0.28,
      peaks: [{ x: -17, z: -8, height: 34, rx: 30, rz: 25 }, { x: 22, z: 7, height: 22, rx: 22, rz: 20 }] },
    { x: 116, z: 335, width: 124, depth: 94, depthFactor: 0.98, seed: 19, trees: 24, rocks: 6, sway: 0.3,
      peaks: [{ x: 18, z: -10, height: 39, rx: 34, rz: 26 }, { x: -26, z: 12, height: 18, rx: 23, rz: 19 }] },
    { x: -124, z: 570, width: 132, depth: 104, depthFactor: 0.98, seed: 27, trees: 25, rocks: 6, sway: 0.26,
      peaks: [{ x: -20, z: 2, height: 43, rx: 36, rz: 30 }, { x: 29, z: -12, height: 24, rx: 26, rz: 23 }] },
    { x: 138, z: 785, width: 126, depth: 100, depthFactor: 0.98, seed: 33, trees: 23, rocks: 5, sway: 0.28,
      peaks: [{ x: 24, z: 5, height: 36, rx: 32, rz: 27 }, { x: -25, z: -12, height: 21, rx: 24, rz: 22 }] },

    // Middle range: larger landforms, deliberately slower lateral and depth parallax.
    { x: -198, z: 250, width: 166, depth: 126, depthFactor: 0.64, seed: 42, trees: 26, rocks: 7, sway: 0.2,
      peaks: [{ x: -35, z: -12, height: 51, rx: 45, rz: 35 }, { x: 24, z: 10, height: 34, rx: 37, rz: 30 }, { x: 68, z: -18, height: 24, rx: 28, rz: 24 }] },
    { x: 210, z: 520, width: 176, depth: 136, depthFactor: 0.64, seed: 51, trees: 28, rocks: 7, sway: 0.18,
      peaks: [{ x: 36, z: -14, height: 58, rx: 48, rz: 39 }, { x: -34, z: 12, height: 37, rx: 38, rz: 31 }, { x: -84, z: -16, height: 23, rx: 30, rz: 25 }] },
    { x: -212, z: 790, width: 168, depth: 130, depthFactor: 0.64, seed: 58, trees: 24, rocks: 6, sway: 0.18,
      peaks: [{ x: -26, z: 4, height: 49, rx: 44, rz: 36 }, { x: 45, z: -12, height: 31, rx: 36, rz: 29 }] },

    // Distant ridges: broad silhouettes, paler atmosphere and the slowest parallax.
    { x: 0, z: 1320, width: 680, depth: 260, depthFactor: 0.24, seed: 71, trees: 0, rocks: 10, sway: 0.1,
      peaks: [
        { x: -235, z: -18, height: 70, rx: 100, rz: 75 },
        { x: -95, z: 18, height: 96, rx: 105, rz: 86 },
        { x: 78, z: -8, height: 82, rx: 110, rz: 82 },
        { x: 252, z: 16, height: 88, rx: 100, rz: 80 }
      ] },
    { x: 40, z: 2050, width: 760, depth: 300, depthFactor: 0.2, seed: 83, trees: 0, rocks: 12, sway: 0.08,
      peaks: [
        { x: -285, z: 10, height: 78, rx: 120, rz: 92 },
        { x: -110, z: -20, height: 112, rx: 125, rz: 98 },
        { x: 92, z: 10, height: 92, rx: 120, rz: 94 },
        { x: 300, z: -12, height: 84, rx: 118, rz: 90 }
      ] }
  ];

  islands.forEach((config) => {
    const island = createIsland(config, seaLevel, mobile);
    scene.add(island);
    parallaxLayers.push(island);
  });

  // Small rocky islets make the channel feel coastal without entering the ship's route.
  const islets = [
    { x: -66, z: 255, width: 25, depth: 20, depthFactor: 0.98, seed: 91, trees: 0, rocks: 3, sway: 0.12,
      peaks: [{ x: 0, z: 0, height: 8, rx: 8, rz: 7 }] },
    { x: 69, z: 455, width: 28, depth: 22, depthFactor: 0.98, seed: 97, trees: 0, rocks: 3, sway: 0.12,
      peaks: [{ x: 0, z: 0, height: 9, rx: 9, rz: 7 }] },
    { x: -72, z: 700, width: 30, depth: 24, depthFactor: 0.98, seed: 103, trees: 0, rocks: 4, sway: 0.1,
      peaks: [{ x: 0, z: 0, height: 10, rx: 9, rz: 8 }] },
    { x: 75, z: 880, width: 26, depth: 22, depthFactor: 0.98, seed: 109, trees: 0, rocks: 3, sway: 0.1,
      peaks: [{ x: 0, z: 0, height: 8, rx: 8, rz: 7 }] }
  ];

  islets.forEach((config) => {
    const islet = createIsland(config, seaLevel, mobile);
    scene.add(islet);
    parallaxLayers.push(islet);
  });

  const fogBanks = [
    { z: 235, width: 760, height: 28, yOffset: 7.2, opacity: 0.19, color: "#d9e5df", depthFactor: 0.96, seed: 1, sway: 0.12 },
    { z: 610, width: 900, height: 38, yOffset: 9.2, opacity: 0.16, color: "#d2e0e3", depthFactor: 0.62, seed: 2, sway: 0.08 },
    { z: 1190, width: 1100, height: 52, yOffset: 12, opacity: 0.2, color: "#c4d6df", depthFactor: 0.22, seed: 3, sway: 0.04 }
  ];

  fogBanks.forEach((config) => {
    const fog = createFogBank(config, seaLevel);
    scene.add(fog.group);
    parallaxLayers.push(fog.group);
    fogMaterials.push(fog.material);
  });

  return {
    getStats() {
      return {
        mountainRanges: islands.length,
        smallIslets: islets.length,
        fogLayers: fogBanks.length,
        parallaxLayers: parallaxLayers.length
      };
    },
    update(shipPosition, time = 0) {
      const shipX = shipPosition ? shipPosition.x : 0;
      const shipZ = shipPosition ? shipPosition.z : 0;
      parallaxLayers.forEach((layer) => {
        const p = layer.userData.parallax;
        if (!p) return;
        const sway = reduceMotion ? 0 : Math.sin(time * 0.075 + p.phase) * p.sway;
        layer.position.x = p.baseX + shipX * (1 - p.depth) + sway;
        layer.position.z = p.baseZ + shipZ * (1 - p.depth);
      });
      if (!reduceMotion) {
        fogMaterials.forEach((fogMaterial) => { fogMaterial.uniforms.uTime.value = time; });
      }
    },
    dispose() {
      parallaxLayers.forEach((layer) => {
        layer.traverse((object) => {
          if (object.geometry) object.geometry.dispose();
          if (object.material) {
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((mat) => mat.dispose());
          }
        });
        scene.remove(layer);
      });
    }
  };
}
