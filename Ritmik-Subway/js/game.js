/* =========================================================
   Ritmik Subway 3D — Three.js WebGL + GLTFLoader + AnimationMixer!
   Loads external `models/character.glb`, `models/train.glb`, `models/spectator.glb`
   (NO primitive characters, trains, or spectators!)
   - 3 lanes (x = -3.2, 0, +3.2)
   - Scattered single golden 3D numbers (dodge wrong ones, wait & grab target!)
   - Ramped trains (climb & run on top of `train.glb` roofs!)
   - High overhead slide barriers (`↓ / S / Swipe Down`) + Low jump barriers (`Space / ↑`)
   - Cheering `spectator.glb` crowd lining both platforms
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import * as SkeletonUtils from '../vendor/SkeletonUtils.js';

const { Turkish, Audio } = window.SubwayApp;

const canvas = document.getElementById('subway-canvas');
const fxOverlay = document.getElementById('fx-overlay');

// ==================== CONSTANTS ====================
const LANE_X = [-3.2, 0, 3.2];
const TRAIN_HEIGHT = 2.9;
const TRAIN_LENGTH = 14;
const RAMP_LENGTH = 7.5;

const cfg = {
  step: 2,
  maxVal: 20,
  dir: 1,
  speedKey: 'slow',
  maxLives: 3
};

const SPEED_PRESETS = {
  slow:   { base: 18, max: 36, waitRamp: 0.06, spacing: 26, minSpacing: 19.5 },
  normal: { base: 23, max: 44, waitRamp: 0.08, spacing: 25, minSpacing: 18.5 },
  fast:   { base: 29, max: 53, waitRamp: 0.10, spacing: 24, minSpacing: 17.5 }
};

const ENCOURAGE_MSGS = [
  'Tekrar dene, yapabilirsin!',
  'Çok yaklaştın, tekrar dene!',
  'Harika gidiyordun, bir daha dene!',
  'Tekrar dene, başarabilirsin!'
];
let encourageIdx = 0;

const TRAIN_PALETTE = [0xE63946, 0x1D6FE2, 0xF59E0B, 0x10B981, 0x8B5CF6];
const FAN_PALETTE = [0xFF595E, 0xFFCA3A, 0x8AC926, 0x1982C4, 0xA66CFF, 0xFF8FAB, 0x00BBF9];

// ==================== THREE.JS SCENE SETUP ====================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x69C0FF);
scene.fog = new THREE.Fog(0x8CD0FF, 48, 128);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 190);
let baseCamY = 5.4;
let baseCamZ = 9.6;

function updateCameraForViewport() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(1, h);
  camera.aspect = aspect;

  if (aspect < 1) {
    const portraitFactor = Math.min(1, (1 - aspect) / 0.55);
    camera.fov = 56 + portraitFactor * 18;
    baseCamY = 5.4 + portraitFactor * 1.9;
    baseCamZ = 9.6 + portraitFactor * 5.4;
  } else {
    camera.fov = 56;
    baseCamY = 5.4;
    baseCamZ = 9.6;
  }

  camera.position.set(0, baseCamY, baseCamZ);
  camera.lookAt(0, 1.8, -14);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
updateCameraForViewport();

// Sunlit Stadium/Subway Lighting
const hemiLight = new THREE.HemisphereLight(0xFFFCEB, 0x2D6A4F, 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xFFF6D6, 1.85);
sunLight.position.set(16, 28, 18);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 90;
sunLight.shadow.camera.left = -22;
sunLight.shadow.camera.right = 22;
sunLight.shadow.camera.top = 24;
sunLight.shadow.camera.bottom = -24;
scene.add(sunLight);

// ==================== STATIC & SCROLLING 3D TRACK ENVIRONMENT ====================
const envGroup = new THREE.Group();
scene.add(envGroup);

// Sunlit green embankments
const grassGeo = new THREE.PlaneGeometry(160, 220);
const grassMat = new THREE.MeshStandardMaterial({ color: 0x2F9E44, roughness: 0.92 });
const grassMesh = new THREE.Mesh(grassGeo, grassMat);
grassMesh.rotation.x = -Math.PI / 2;
grassMesh.position.set(0, -0.18, -60);
grassMesh.receiveShadow = true;
envGroup.add(grassMesh);

// Side spectator platforms (Left & Right)
const platGeo = new THREE.BoxGeometry(5.6, 0.35, 220);
const platMat = new THREE.MeshStandardMaterial({ color: 0xCBD5E1, roughness: 0.78 });
[-8.4, 8.4].forEach((px) => {
  const plat = new THREE.Mesh(platGeo, platMat);
  plat.position.set(px, 0.0, -60);
  plat.receiveShadow = true;
  envGroup.add(plat);

  // Yellow safety curb strip
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.38, 220),
    new THREE.MeshStandardMaterial({ color: 0xFFD93D, roughness: 0.5 })
  );
  curb.position.set(px > 0 ? 5.65 : -5.65, 0.02, -60);
  envGroup.add(curb);
});

// Gravel railway ballast bed
const bedMesh = new THREE.Mesh(
  new THREE.BoxGeometry(11.1, 0.16, 220),
  new THREE.MeshStandardMaterial({ color: 0x4A4E69, roughness: 0.95 })
);
bedMesh.position.set(0, -0.08, -60);
bedMesh.receiveShadow = true;
envGroup.add(bedMesh);

// Gleaming Steel Rails (2 rails per lane across all 3 lanes)
const railGeo = new THREE.BoxGeometry(0.14, 0.14, 220);
const railMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, metalness: 0.75, roughness: 0.28 });
LANE_X.forEach((lx) => {
  [-0.82, 0.82].forEach((rx) => {
    const r = new THREE.Mesh(railGeo, railMat);
    r.position.set(lx + rx, 0.06, -60);
    envGroup.add(r);
  });
});

// Scrolling wooden sleepers (ties) + overhead gantry arches
const scrollingSleepers = [];
const sleeperGeo = new THREE.BoxGeometry(2.35, 0.08, 0.38);
const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x6B4423, roughness: 0.9 });
for (let z = 12; z > -130; z -= 3.2) {
  const row = new THREE.Group();
  row.position.z = z;
  LANE_X.forEach((lx) => {
    const tie = new THREE.Mesh(sleeperGeo, sleeperMat);
    tie.position.set(lx, 0.01, 0);
    tie.receiveShadow = true;
    row.add(tie);
  });
  scene.add(row);
  scrollingSleepers.push(row);
}

// Colorful Distant City Buildings scrolling gently along outer edges
const scrollingBuildings = [];
const bldgColors = [0x355070, 0x457B9D, 0x2A9D8F, 0x5E60CE, 0xF4A261];
for (let z = 0; z > -135; z -= 18) {
  [-1, 1].forEach((side) => {
    const h = 9 + Math.random() * 14;
    const w = 6 + Math.random() * 5;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 8),
      new THREE.MeshStandardMaterial({
        color: bldgColors[Math.floor(Math.random() * bldgColors.length)],
        roughness: 0.75
      })
    );
    mesh.position.set(side * (16 + Math.random() * 6), h / 2 - 0.2, z);
    scene.add(mesh);
    scrollingBuildings.push(mesh);
  });
}

// ==================== GLTFLoader — EXTERNAL GLB ASSET MANAGER ====================
const gltfLoader = new GLTFLoader();
const loadedAssets = {
  character: null, // { scene, animations }
  train: null,     // { scene }
  spectator: null  // { scene, animations }
};

function normalizeModel(root, targetHeight, targetWidth = null) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scaleY = size.y > 0.001 ? targetHeight / size.y : 1;
  const scaleX = targetWidth && size.x > 0.001 ? targetWidth / size.x : scaleY;
  const s = targetWidth ? Math.min(scaleY, scaleX) : scaleY;
  root.scale.setScalar(s);

  root.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(root);
  const center2 = new THREE.Vector3();
  box2.getCenter(center2);

  // Center X & Z, place bottom cleanly at Y = 0
  root.position.set(-center2.x, -box2.min.y, -center2.z);

  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

function loadGLB(url) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(url, resolve, undefined, reject);
  });
}

// Player container + GLB AnimationMixer
const playerGroup = new THREE.Group();
scene.add(playerGroup);

let playerModel = null;
let playerMixer = null;
let playerActions = { run: null, jump: null, slide: null };
let currentAnimName = '';

// Glowing Hoverboard Shield Mesh (under character's feet at 5+ combo)
const hoverboardMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.95, 0.95, 0.14, 24),
  new THREE.MeshStandardMaterial({
    color: 0x00F5D4,
    emissive: 0x00BBF9,
    emissiveIntensity: 0.7,
    roughness: 0.2
  })
);
hoverboardMesh.scale.set(0.85, 1, 1.55);
hoverboardMesh.position.y = 0.08;
hoverboardMesh.visible = false;
playerGroup.add(hoverboardMesh);

// Cheering Spectators loaded from `models/spectator.glb`!
const spectatorInstances = []; // { group, mixer, action, side }

async function loadAllGLBModels() {
  const pill = document.getElementById('glb-status-pill');
  try {
    const [charGltf, trainGltf, specGltf] = await Promise.all([
      loadGLB('models/character.glb'),
      loadGLB('models/train.glb'),
      loadGLB('models/spectator.glb')
    ]);

    // 1. Setup Player from `models/character.glb`
    loadedAssets.character = charGltf;
    playerModel = charGltf.scene;
    normalizeModel(playerModel, 2.25);
    playerGroup.add(playerModel);

    if (charGltf.animations && charGltf.animations.length > 0) {
      playerMixer = new THREE.AnimationMixer(playerModel);
      const findClip = (regex) =>
        charGltf.animations.find((c) => regex.test(c.name)) || charGltf.animations[0];

      const runClip = findClip(/run|walk|sprint/i);
      const jumpClip = findClip(/jump|leap|air/i);
      const slideClip = findClip(/slide|roll|duck|crouch/i);

      if (runClip) playerActions.run = playerMixer.clipAction(runClip);
      if (jumpClip) playerActions.jump = playerMixer.clipAction(jumpClip);
      if (slideClip) playerActions.slide = playerMixer.clipAction(slideClip);
      playCharacterAnim('run');
    }

    // 2. Prepare `models/train.glb` prototype (scaled to exact lane & roof height!)
    loadedAssets.train = trainGltf;
    normalizeModel(trainGltf.scene, TRAIN_HEIGHT, 2.55);

    // 3. Populate Cheering Spectators on both platforms using `models/spectator.glb`!
    loadedAssets.spectator = specGltf;
    normalizeModel(specGltf.scene, 1.85);
    spawnSpectatorCrowd();

    if (pill) {
      pill.textContent = '3D modeller hazır';
      pill.classList.add('ready');
    }
    document.getElementById('btn-start-run').disabled = false;
  } catch (err) {
    console.error('GLTFLoader hatası:', err);
    if (pill) {
      pill.textContent = '3D modeller yüklenemedi (yerel sunucu ile açın).';
    }
  }
}

function playCharacterAnim(name) {
  if (!playerMixer || currentAnimName === name) return;
  const next = playerActions[name] || playerActions.run;
  if (!next) return;
  const prev = playerActions[currentAnimName];
  if (prev && prev !== next) prev.fadeOut(0.12);
  next.reset().fadeIn(0.12).play();
  currentAnimName = name;
}

function spawnSpectatorCrowd() {
  const proto = loadedAssets.spectator;
  if (!proto) return;
  const clip = proto.animations && proto.animations[0];

  for (let z = 6; z > -118; z -= 10.5) {
    [-1, 1].forEach((side) => {
      const wrapper = new THREE.Group();
      const clone = SkeletonUtils.clone(proto.scene);

      // Tint each spectator's shirt material uniquely for a lively stadium crowd!
      const shirtHex = FAN_PALETTE[Math.floor(Math.random() * FAN_PALETTE.length)];
      clone.traverse((child) => {
        if (child.isMesh && child.material && /shirt/i.test(child.material.name || '')) {
          child.material = child.material.clone();
          child.material.color.setHex(shirtHex);
        }
      });

      wrapper.add(clone);
      wrapper.position.set(side * (6.8 + Math.random() * 1.4), 0.18, z + Math.random() * 3);
      // Face inward toward the race tracks!
      wrapper.rotation.y = side > 0 ? -Math.PI * 0.55 : Math.PI * 0.55;
      scene.add(wrapper);

      let mixer = null;
      let action = null;
      if (clip) {
        mixer = new THREE.AnimationMixer(clone);
        action = mixer.clipAction(clip);
        action.time = Math.random() * clip.duration;
        action.play();
      }
      spectatorInstances.push({ group: wrapper, mixer, action, side });
    });
  }
}

// ==================== DYNAMIC 3D ENTITY BUILDERS ====================
// Clone `models/train.glb` onto any lane (optionally with a yellow climbable front ramp!)
function createTrainMesh(withRamp, colorHex) {
  const group = new THREE.Group();
  const trainClone = SkeletonUtils.clone(loadedAssets.train.scene);
  trainClone.traverse((child) => {
    if (child.isMesh && child.material && /body/i.test(child.material.name || '')) {
      child.material = child.material.clone();
      child.material.color.setHex(colorHex);
    }
  });
  // Train spans from z = 0 (front facing player) to z = -TRAIN_LENGTH (back)
  trainClone.position.z -= TRAIN_LENGTH / 2;
  group.add(trainClone);

  if (withRamp) {
    // Sloped yellow boarding ramp from z = +RAMP_LENGTH (y=0) up to z = 0 (y=TRAIN_HEIGHT)
    const hyp = Math.hypot(RAMP_LENGTH, TRAIN_HEIGHT);
    const angle = Math.atan2(TRAIN_HEIGHT, RAMP_LENGTH);
    const rampMat = new THREE.MeshStandardMaterial({ color: 0xFFD93D, roughness: 0.45 });
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.24, hyp), rampMat);
    ramp.position.set(0, TRAIN_HEIGHT / 2 - 0.1, RAMP_LENGTH / 2);
    ramp.rotation.x = angle;
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    group.add(ramp);

    // Side chevron rails on ramp
    const railMat2 = new THREE.MeshStandardMaterial({ color: 0xE67700, roughness: 0.5 });
    [-1.18, 1.18].forEach((rx) => {
      const sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, hyp), railMat2);
      sideBar.position.set(rx, TRAIN_HEIGHT / 2, RAMP_LENGTH / 2);
      sideBar.rotation.x = angle;
      group.add(sideBar);
    });
  }
  return group;
}

// Crisp Canvas-Textured 3D Golden Number Token (large, high contrast, non-spinning)
const numberTextureCache = new Map();
function getNumberTexture(val) {
  if (numberTextureCache.has(val)) return numberTextureCache.get(val);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');

  const grad = g.createRadialGradient(196, 176, 36, 256, 256, 240);
  grad.addColorStop(0, '#FFFDF0');
  grad.addColorStop(0.55, '#FFD43B');
  grad.addColorStop(1, '#E67700');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(256, 256, 236, 0, Math.PI * 2);
  g.fill();

  g.lineWidth = 24;
  g.strokeStyle = '#FFFFFF';
  g.stroke();

  g.font = '900 250px Fredoka, Nunito, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 24;
  g.strokeStyle = '#2B1500';
  g.strokeText(String(val), 256, 268);
  g.fillStyle = '#FFFFFF';
  g.fillText(String(val), 256, 268);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  numberTextureCache.set(val, tex);
  return tex;
}

function createNumberTokenMesh(val) {
  const group = new THREE.Group();
  const tex = getNumberTexture(val);
  const coinMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.15 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xF59E0B, metalness: 0.45, roughness: 0.3 });

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(1.32, 1.32, 0.24, 36, 1, true),
    rimMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  group.add(rim);

  const frontDisc = new THREE.Mesh(new THREE.CircleGeometry(1.32, 36), coinMat);
  frontDisc.position.z = 0.125;
  group.add(frontDisc);

  const backDisc = new THREE.Mesh(new THREE.CircleGeometry(1.32, 36), coinMat);
  backDisc.position.z = -0.125;
  backDisc.rotation.y = Math.PI;
  group.add(backDisc);

  return group;
}

function createLowBarrierMesh() {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  [-1.05, 1.05].forEach((x) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.18), postMat);
    post.position.set(x, 0.52, 0);
    post.castShadow = true;
    group.add(post);
  });
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 0.52, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xE63946, roughness: 0.45 })
  );
  bar.position.set(0, 0.88, 0);
  bar.castShadow = true;
  group.add(bar);

  [-0.65, 0, 0.65].forEach((x) => {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.54, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.4 })
    );
    stripe.position.set(x, 0.88, 0);
    group.add(stripe);
  });
  return group;
}

let highSignTex = null;
function getHighBarrierSignTex() {
  if (highSignTex) return highSignTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#FFD93D';
  g.fillRect(0, 0, 512, 160);
  g.fillStyle = '#1E293B';
  for (let i = -1; i < 8; i++) {
    g.beginPath();
    g.moveTo(i * 80, 0); g.lineTo(i * 80 + 36, 0); g.lineTo(i * 80 - 10, 160); g.lineTo(i * 80 - 46, 160);
    g.closePath();
    g.fill();
  }
  g.font = '800 66px Fredoka, Nunito, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 10;
  g.strokeStyle = '#0F172A';
  g.strokeText('EĞİL', 256, 84);
  g.fillStyle = '#FFFFFF';
  g.fillText('EĞİL', 256, 84);
  highSignTex = new THREE.CanvasTexture(c);
  highSignTex.colorSpace = THREE.SRGBColorSpace;
  return highSignTex;
}

function createHighBarrierMesh() {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.5 });
  [-1.25, 1.25].forEach((x) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.85, 0.2), postMat);
    post.position.set(x, 1.42, 0);
    post.castShadow = true;
    group.add(post);
  });
  const signMat = new THREE.MeshStandardMaterial({ map: getHighBarrierSignTex(), roughness: 0.4 });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.92, 0.26), signMat);
  beam.position.set(0, 2.02, 0); // Leaves generous 1.56 height tunnel underneath for sliding!
  beam.castShadow = true;
  group.add(beam);
  return group;
}

// 3D Sparkle Particle Bursts!
const particles3D = [];
const partGeo = new THREE.SphereGeometry(0.16, 6, 6);
function spawn3DBurst(pos, colorHex, count = 18) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(partGeo, mat);
    m.position.copy(pos);
    scene.add(m);
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const sp = 4 + Math.random() * 7;
    particles3D.push({
      mesh: m,
      vx: Math.cos(a) * sp,
      vy: 3.5 + Math.random() * 6,
      vz: Math.sin(a) * sp,
      life: 0.85
    });
  }
}

function spawnFloatPopup(text, color = '#FFD93D', yPct = 42) {
  const el = document.createElement('div');
  el.className = 'fx-float-pop';
  el.textContent = text;
  el.style.color = color;
  el.style.left = '50%';
  el.style.top = yPct + '%';
  fxOverlay.appendChild(el);
  setTimeout(() => el.remove(), 980);
}

// ==================== GAMEPLAY STATE ====================
let state = 'start';
let targetSequence = [];
let seqIdx = 0;
let collected = [];
let score = 0;
let lives = 3;
let combo = 0;
let bestCombo = 0;
let hasShield = false;
let speed = 18;
let elapsedRunSec = 0;
let shakeTime = 0;
let crowdCheerTimer = 0;
let decoysSinceTarget = 0;

const player = {
  laneIdx: 1,       // 0: left (-3.2), 1: center (0), 2: right (+3.2)
  x: 0,
  y: 0,
  vy: 0,
  groundY: 0,
  sliding: 0,
  squash: 0,
  invulnTimer: 0
};

// Active 3D Entities in scene (z < 0 is ahead of player, moves toward +z!)
let entities = [];

function clearEntities() {
  entities.forEach((e) => scene.remove(e.mesh));
  entities = [];
}

function getProgressPct() {
  return targetSequence.length ? Math.min(1, seqIdx / targetSequence.length) : 0;
}

function buildSequence() {
  const seq = [];
  for (let v = cfg.step; v <= cfg.maxVal; v += cfg.step) seq.push(v);
  if (seq.length < 4) {
    seq.length = 0;
    for (let i = 1; i <= 5; i++) seq.push(i * cfg.step);
  }
  return cfg.dir === 1 ? seq : seq.slice().reverse();
}

function pickDecoyNumber(expectedVal) {
  const offsets = getProgressPct() >= 0.6
    ? [-2, -1, 1, 2, -cfg.step, cfg.step, 3, -3]
    : [-3, -2, -1, 1, 2, 3, -cfg.step, cfg.step, 4, -4];
  const lastCol = collected.length ? collected[collected.length - 1] : null;
  for (let tries = 0; tries < 25; tries++) {
    const cand = expectedVal + offsets[Math.floor(Math.random() * offsets.length)];
    if (cand > 0 && cand !== expectedVal && cand !== lastCol) return cand;
  }
  return expectedVal + 1;
}

// Spawns 1 flowing segment at negative Z ahead of the player (NEVER an unavoidable wall!)
function spawnNextSegment(zAhead) {
  if (!loadedAssets.train) return;
  const lanes = [0, 1, 2];
  const progressPct = getProgressPct();
  const expectedVal = targetSequence[seqIdx];
  const hasTarget = entities.some((e) => e.kind === 'number' && !e.hit && e.val === expectedVal && e.z < 1);
  const shouldSpawnTarget = !hasTarget && (decoysSinceTarget >= 2 || (decoysSinceTarget >= 1 && Math.random() < 0.58));

  const numLane = lanes[Math.floor(Math.random() * 3)];
  const otherLanes = lanes.filter((l) => l !== numLane);
  const obsLane = otherLanes[Math.floor(Math.random() * otherLanes.length)];

  const roll = Math.random();
  const rampChance = 0.32 + progressPct * 0.12;

  if (roll < rampChance) {
    // RAMPED SUBWAY TRAIN (`models/train.glb` + ramp!)
    const trainLane = Math.random() < 0.52 ? numLane : obsLane;
    const colHex = TRAIN_PALETTE[Math.floor(Math.random() * TRAIN_PALETTE.length)];
    const mesh = createTrainMesh(true, colHex);
    mesh.position.set(LANE_X[trainLane], 0, zAhead);
    scene.add(mesh);

    entities.push({
      kind: 'ramp_train',
      laneIdx: trainLane,
      z: zAhead, // front of train body; ramp extends to z + RAMP_LENGTH, back to z - TRAIN_LENGTH
      mesh,
      hit: false
    });

    const onRoof = trainLane === numLane;
    const val = shouldSpawnTarget ? expectedVal : pickDecoyNumber(expectedVal);
    if (shouldSpawnTarget) decoysSinceTarget = 0; else decoysSinceTarget++;

    const tokMesh = createNumberTokenMesh(val);
    const ty = onRoof ? TRAIN_HEIGHT + 1.15 : 1.18;
    const tz = onRoof ? zAhead - TRAIN_LENGTH * 0.45 : zAhead + 2;
    tokMesh.position.set(LANE_X[numLane], ty, tz);
    scene.add(tokMesh);
    entities.push({ kind: 'number', laneIdx: numLane, z: tz, y: ty, val, mesh: tokMesh, hit: false });
    return;
  }

  const highCut = rampChance + (progressPct >= 0.70 ? 0.26 : 0.30);
  const lowCut = highCut + (progressPct >= 0.70 ? 0.18 : 0.22);

  if (roll < highCut) {
    // HIGH OVERHEAD BARRIER (SLIDE UNDER!)
    const bMesh = createHighBarrierMesh();
    bMesh.position.set(LANE_X[obsLane], 0, zAhead);
    scene.add(bMesh);
    entities.push({ kind: 'high_barrier', laneIdx: obsLane, z: zAhead, mesh: bMesh, hit: false });
  } else if (roll < lowCut) {
    // LOW JUMPABLE BARRIER
    const bMesh = createLowBarrierMesh();
    bMesh.position.set(LANE_X[obsLane], 0, zAhead);
    scene.add(bMesh);
    entities.push({ kind: 'low_barrier', laneIdx: obsLane, z: zAhead, mesh: bMesh, hit: false });
  } else {
    // ONCOMING STANDARD TRAIN (`models/train.glb`)
    const colHex = TRAIN_PALETTE[Math.floor(Math.random() * TRAIN_PALETTE.length)];
    const tMesh = createTrainMesh(false, colHex);
    tMesh.position.set(LANE_X[obsLane], 0, zAhead);
    scene.add(tMesh);
    entities.push({ kind: 'train', laneIdx: obsLane, z: zAhead, mesh: tMesh, hit: false });
  }

  // Single scattered number token (dodge wrong ones, hunt right one!)
  const val = shouldSpawnTarget ? expectedVal : pickDecoyNumber(expectedVal);
  if (shouldSpawnTarget) decoysSinceTarget = 0; else decoysSinceTarget++;

  const underHigh = roll >= rampChance && roll < highCut && Math.random() < 0.32;
  const tokLane = underHigh ? obsLane : numLane;
  const ty = underHigh ? 0.85 : 1.18;
  const tz = underHigh ? zAhead : zAhead - 2;
  const tokMesh = createNumberTokenMesh(val);
  tokMesh.position.set(LANE_X[tokLane], ty, tz);
  scene.add(tokMesh);
  entities.push({ kind: 'number', laneIdx: tokLane, z: tz, y: ty, val, mesh: tokMesh, hit: false });

  // Late-game difficulty ramp: in the final 30%, add a fair jump/slide barrier on the unused lane
  if (progressPct >= 0.70 && Math.random() < 0.45) {
    const thirdLane = lanes.find((l) => l !== obsLane && l !== tokLane);
    if (thirdLane !== undefined) {
      const useHigh = Math.random() < 0.5;
      const b2 = useHigh ? createHighBarrierMesh() : createLowBarrierMesh();
      b2.position.set(LANE_X[thirdLane], 0, zAhead);
      scene.add(b2);
      entities.push({
        kind: useHigh ? 'high_barrier' : 'low_barrier',
        laneIdx: thirdLane,
        z: zAhead,
        mesh: b2,
        hit: false
      });
    }
  }
}

// ==================== RUN LIFECYCLE ====================
function startRun() {
  if (!loadedAssets.character || !loadedAssets.train) return;
  Audio.unlock();
  clearEntities();

  targetSequence = buildSequence();
  seqIdx = 0;
  collected = [];
  score = 0;
  lives = cfg.maxLives;
  combo = 0;
  bestCombo = 0;
  hasShield = false;
  speed = SPEED_PRESETS[cfg.speedKey].base;
  elapsedRunSec = 0;
  shakeTime = 0;
  crowdCheerTimer = 0;
  decoysSinceTarget = 0;

  player.laneIdx = 1;
  player.x = 0;
  player.y = 0;
  player.vy = 0;
  player.groundY = 0;
  player.sliding = 0;
  player.squash = 0;
  player.invulnTimer = 0;

  playerGroup.position.set(0, 0, 0);
  playerGroup.rotation.set(0, 0, 0);
  hoverboardMesh.visible = false;
  playCharacterAnim('run');

  const sp = SPEED_PRESETS[cfg.speedKey].spacing;
  spawnNextSegment(-48);
  spawnNextSegment(-48 - sp);
  spawnNextSegment(-48 - sp * 2);

  state = 'playing';
  document.getElementById('overlay-start').classList.add('hidden');
  document.getElementById('overlay-gameover').classList.add('hidden');
  document.getElementById('overlay-victory').classList.add('hidden');
  document.getElementById('overlay-pause').classList.add('hidden');
  document.getElementById('game-hud').classList.remove('hidden');

  updateHUD();
}

function updateHUD() {
  const dirTxt = cfg.dir === 1 ? 'İleri' : 'Geri';
  const goalNum = targetSequence[targetSequence.length - 1];
  const pctTxt = Math.round(getProgressPct() * 100);
  document.getElementById('hud-rule-pill').textContent = `${Turkish.stepLabel(cfg.step)} ${dirTxt} · Hedef: ${goalNum} · %${pctTxt}`;
  document.getElementById('hud-lives').textContent = `Can: ${lives}/${cfg.maxLives}`;
  document.getElementById('hud-score').textContent = String(score);
  document.getElementById('hud-shield').classList.toggle('hidden', !hasShield);
  hoverboardMesh.visible = hasShield;

  const strip = document.getElementById('collected-strip');
  if (collected.length === 0) {
    strip.innerHTML = `<span class="strip-placeholder">İlk hedef: <b>${targetSequence[0]}</b> - yanlış sayılardan kaç</span>`;
  } else {
    const visible = collected.slice(-9);
    const prefix = collected.length > 9 ? '<span class="strip-num">...</span>' : '';
    const chips = visible
      .map((n, i) => `<span class="strip-num ${i === visible.length - 1 ? 'latest' : ''}">${n}</span>`)
      .join('');
    const nextQ = seqIdx < targetSequence.length ? '<span class="strip-next-q">?</span>' : '';
    strip.innerHTML = prefix + chips + nextQ;
  }
}

// ==================== CONTROLS ====================
function moveLane(delta) {
  if (state !== 'playing') return;
  const next = Math.max(0, Math.min(2, player.laneIdx + delta));
  if (next !== player.laneIdx) {
    player.laneIdx = next;
    player.squash = 0.22;
    Audio.playLaneSwitch();
  }
}

function setLaneDirect(idx) {
  if (state !== 'playing') return;
  if (idx !== player.laneIdx) {
    player.laneIdx = idx;
    player.squash = 0.22;
    Audio.playLaneSwitch();
  }
}

function jump() {
  if (state !== 'playing') return;
  if (player.y <= player.groundY + 0.14) {
    player.sliding = 0;
    player.vy = 14.2;
    player.squash = -0.32;
    playCharacterAnim('jump');
    Audio.playJump();
    spawn3DBurst(new THREE.Vector3(player.x, player.groundY + 0.2, 0), 0xFFFFFF, 8);
  }
}

function slide() {
  if (state !== 'playing') return;
  if (player.y > player.groundY + 0.2) player.vy = -22; // Pro fast-fall slam!
  player.sliding = 0.72;
  player.squash = 0.35;
  playCharacterAnim('slide');
  Audio.playSlide();
  spawn3DBurst(new THREE.Vector3(player.x, player.groundY + 0.2, 0), 0xFFD93D, 7);
}

// ==================== COLLECT / PENALTY / WIN / LOSS ====================
function onCollectRight(ent) {
  ent.hit = true;
  scene.remove(ent.mesh);

  collected.push(ent.val);
  seqIdx++;
  combo++;
  decoysSinceTarget = 0;
  crowdCheerTimer = 1.8;
  if (combo > bestCombo) bestCombo = combo;

  score += 10 + Math.min(combo, 5) * 2;
  Audio.playCollect(seqIdx - 1);
  spawn3DBurst(new THREE.Vector3(player.x, player.y + 1.2, 0), 0xFFD93D, 24);
  spawnFloatPopup(`+${ent.val}`, '#FFD93D', 38);

  if (combo >= 5 && !hasShield) {
    hasShield = true;
    Audio.playShieldUp();
    spawnFloatPopup('Kalkan Açıldı', '#00F5D4', 30);
  }

  updateHUD();

  if (seqIdx >= targetSequence.length) triggerVictory();
}

function onPenaltyHit(reason, hitVal = null) {
  if (player.invulnTimer > 0) return;

  if (hasShield) {
    hasShield = false;
    player.invulnTimer = 1.25;
    shakeTime = 0.25;
    Audio.playShieldBreak();
    spawn3DBurst(new THREE.Vector3(player.x, player.y + 1, 0), 0x00F5D4, 24);
    spawnFloatPopup('Kalkan Korudu', '#00F5D4', 38);
    updateHUD();
    return;
  }

  lives = Math.max(0, lives - 1);
  combo = 0;
  shakeTime = 0.35;
  player.invulnTimer = 1.2;

  const preset = SPEED_PRESETS[cfg.speedKey];
  elapsedRunSec = Math.max(0, elapsedRunSec - 8);
  speed = Math.max(preset.base, speed - 3);
  Audio.playCrash();
  spawn3DBurst(new THREE.Vector3(player.x, player.y + 1, 0), 0xFF595E, 26);
  updateHUD();

  if (lives <= 0) {
    triggerGameOver();
  } else {
    const msg = ENCOURAGE_MSGS[encourageIdx++ % ENCOURAGE_MSGS.length];
    spawnFloatPopup(msg, '#FFE066', 40);
  }
}

function triggerGameOver() {
  state = 'gameover';
  const headline = ENCOURAGE_MSGS[encourageIdx++ % ENCOURAGE_MSGS.length];
  document.getElementById('go-headline').textContent = headline;
  document.getElementById('go-detail').textContent = 'Hazırsan yeniden başla, yapabilirsin!';
  document.getElementById('go-score').textContent = String(score);
  document.getElementById('go-combo').textContent = 'x' + bestCombo;

  document.getElementById('go-recap').innerHTML = collected.length
    ? collected.map((n) => `<span class="recap-chip">${n}</span>`).join('')
    : '<span class="recap-chip">Hazırsan tekrar dene</span>';

  document.getElementById('overlay-gameover').classList.remove('hidden');
}

function triggerVictory() {
  state = 'victory';
  Audio.playVictory();
  const dirTxt = cfg.dir === 1 ? 'ileri' : 'geri';
  const lastGoal = targetSequence[targetSequence.length - 1];
  document.getElementById('vic-sub').textContent = `${Turkish.stepLabel(cfg.step)} ${dirTxt} (${lastGoal}) tüm sayıları topladın!`;
  document.getElementById('vic-score').textContent = String(score);
  document.getElementById('vic-combo').textContent = 'x' + bestCombo;
  document.getElementById('vic-recap').innerHTML = collected.map((n) => `<span class="recap-chip">${n}</span>`).join('');
  document.getElementById('overlay-victory').classList.remove('hidden');
}

// ==================== 60 FPS MAIN LOOP ====================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());

  const scrollSpeed = state === 'playing' ? speed : state === 'start' ? 14 : 0;

  // Scroll sleepers, buildings & cheering spectators!
  if (scrollSpeed > 0) {
    scrollingSleepers.forEach((row) => {
      row.position.z += scrollSpeed * dt;
      if (row.position.z > 14) row.position.z -= 144;
    });
    scrollingBuildings.forEach((b) => {
      b.position.z += scrollSpeed * dt * 0.7;
      if (b.position.z > 18) b.position.z -= 152;
    });
    spectatorInstances.forEach((sp) => {
      sp.group.position.z += scrollSpeed * dt;
      if (sp.group.position.z > 12) sp.group.position.z -= 126;
      if (sp.mixer) sp.mixer.update(dt * (crowdCheerTimer > 0 ? 2.4 : 1.0));
    });
  }

  if (state === 'playing') {
    elapsedRunSec += dt;
    const preset = SPEED_PRESETS[cfg.speedKey];
    const progressPct = getProgressPct();
    const pctPhase = Math.max(0, (progressPct - 0.20) / 0.80);
    const pctBoost = (preset.max - preset.base) * Math.pow(pctPhase, 1.2);
    const waitBoost = Math.min(4.5, elapsedRunSec * preset.waitRamp);
    const targetSpeed = Math.min(preset.max, preset.base + pctBoost + waitBoost);
    speed += (targetSpeed - speed) * Math.min(1, dt * 1.6);

    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.sliding > 0) {
      player.sliding = Math.max(0, player.sliding - dt);
      if (player.sliding <= 0 && player.y <= player.groundY + 0.1) playCharacterAnim('run');
    }
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (crowdCheerTimer > 0) crowdCheerTimer = Math.max(0, crowdCheerTimer - dt);
    player.squash *= Math.pow(0.01, dt);

    // Smooth lane X steering
    const targetX = LANE_X[player.laneIdx];
    player.x += (targetX - player.x) * Math.min(1, dt * 15);

    // Dynamic ground height: 0 on track, sloped up ramp, TRAIN_HEIGHT on train roofs!
    let targetGround = 0;
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (Math.abs(LANE_X[e.laneIdx] - player.x) < 1.35) {
        if (e.kind === 'ramp_train') {
          const rampFrontZ = e.z + RAMP_LENGTH; // closer to player (+z)
          const roofStartZ = e.z;
          const roofEndZ = e.z - TRAIN_LENGTH;
          if (0 <= rampFrontZ && 0 >= roofStartZ) {
            const t = Math.max(0, Math.min(1, (rampFrontZ - 0) / RAMP_LENGTH));
            targetGround = Math.max(targetGround, t * TRAIN_HEIGHT);
          } else if (0 < roofStartZ && 0 >= roofEndZ) {
            targetGround = Math.max(targetGround, TRAIN_HEIGHT);
          }
        } else if (e.kind === 'train') {
          if (0 <= e.z && 0 >= e.z - TRAIN_LENGTH && player.y >= TRAIN_HEIGHT - 0.55) {
            targetGround = Math.max(targetGround, TRAIN_HEIGHT);
          }
        }
      }
    }
    player.groundY = targetGround;

    // Vertical Jump & Gravity Physics
    const wasAir = player.y > player.groundY + 0.12;
    if (player.y > player.groundY || player.vy > 0) {
      player.y += player.vy * dt;
      player.vy -= 36 * dt;
      if (player.y <= player.groundY) {
        player.y = player.groundY;
        player.vy = 0;
        if (wasAir) {
          player.squash = 0.34;
          spawn3DBurst(new THREE.Vector3(player.x, player.groundY + 0.1, 0), 0xFFFFFF, 6);
          if (player.sliding <= 0) playCharacterAnim('run');
        }
      }
    } else {
      player.y = player.groundY;
    }

    // Update Player 3D Transform + GLB AnimationMixer (upright jump, no flip)
    playerGroup.position.set(player.x, player.y, 0);
    playerGroup.rotation.z = -(targetX - player.x) * 0.12;
    playerGroup.rotation.x = 0;
    playerGroup.scale.set(1 + player.squash * 0.32, 1 - player.squash * 0.32, 1 + player.squash * 0.18);
    playerGroup.visible = !(player.invulnTimer > 0 && Math.floor(player.invulnTimer * 14) % 2 === 0);

    if (playerMixer) playerMixer.update(dt * (speed / 22));

    // Smooth 3D Camera Follow (lifts up cleanly when climbing onto train roofs & adapts to portrait!)
    const camTargetY = baseCamY + player.groundY * 0.65;
    const camTargetX = player.x * (window.innerWidth < window.innerHeight ? 0.52 : 0.38);
    camera.position.x += (camTargetX - camera.position.x) * Math.min(1, dt * 6);
    camera.position.y += (camTargetY - camera.position.y) * Math.min(1, dt * 6);
    camera.position.z += (baseCamZ - camera.position.z) * Math.min(1, dt * 6);
    if (shakeTime > 0) {
      camera.position.x += (Math.random() - 0.5) * 0.32;
      camera.position.y += (Math.random() - 0.5) * 0.24;
    }
    camera.lookAt(player.x * 0.22, 1.8 + player.groundY * 0.5, -16);

    // Move 3D Entities & Check Collisions
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities[i];
      const dz = (e.kind === 'train' ? speed * 1.12 : speed) * dt;
      e.z += dz;
      e.mesh.position.z = e.z;

      if (e.kind === 'number') {
        const tNow = performance.now();
        e.mesh.rotation.y = 0;
        e.mesh.position.y = e.y + Math.sin(tNow * 0.005 + e.laneIdx) * 0.16;
        const pulse = 1 + Math.sin(tNow * 0.006 + e.laneIdx) * 0.05;
        e.mesh.scale.setScalar(pulse);
      }

      if (!e.hit && Math.abs(LANE_X[e.laneIdx] - player.x) < 1.32) {
        if (e.kind === 'number' && e.z >= -1.4 && e.z <= 1.6) {
          const pCenterY = player.y + (player.sliding > 0 ? 0.65 : 1.15);
          if (Math.abs(pCenterY - e.y) < 1.45) {
            if (e.val === targetSequence[seqIdx]) onCollectRight(e);
            else {
              e.hit = true;
              scene.remove(e.mesh);
              onPenaltyHit('wrong_number', e.val);
            }
          }
        } else if (e.kind === 'low_barrier' && e.z >= -1.1 && e.z <= 1.1) {
          if (player.y < 0.85) { e.hit = true; onPenaltyHit('barrier'); }
        } else if (e.kind === 'high_barrier' && e.z >= -1.1 && e.z <= 1.1) {
          if (player.sliding <= 0 && player.y < 2.2) {
            e.hit = true;
            onPenaltyHit('high_barrier');
          } else if (player.sliding > 0 && !e.bonused) {
            e.bonused = true;
            score += 5;
            updateHUD();
            spawnFloatPopup('+5 Güzel Kayış', '#00F5D4', 44);
          }
        } else if (e.kind === 'train' && e.z >= -1.0 && e.z - TRAIN_LENGTH <= 1.0) {
          if (player.y < TRAIN_HEIGHT - 0.55) { e.hit = true; onPenaltyHit('train'); }
        }
      }

      const backZ = e.z - (e.kind === 'train' || e.kind === 'ramp_train' ? TRAIN_LENGTH : 0);
      if (backZ > 16) {
        scene.remove(e.mesh);
        entities.splice(i, 1);
      }
    }

    // Continuously spawn flowing scattered segments ahead!
    if (seqIdx < targetSequence.length) {
      const presetSpawn = SPEED_PRESETS[cfg.speedKey];
      const sp = presetSpawn.spacing - (presetSpawn.spacing - presetSpawn.minSpacing) * Math.pow(getProgressPct(), 1.15);
      const furthestAheadZ = entities.reduce(
        (minZ, e) => Math.min(minZ, e.z - (e.kind === 'train' || e.kind === 'ramp_train' ? TRAIN_LENGTH : 0)),
        0
      );
      if (furthestAheadZ > -92) {
        spawnNextSegment(Math.min(-48, furthestAheadZ - sp));
      }
    }
  } else if (state === 'start' && playerMixer) {
    playerMixer.update(dt * 0.85);
    playerGroup.position.set(0, 0, 0);
  }

  // Update 3D particles
  for (let i = particles3D.length - 1; i >= 0; i--) {
    const pt = particles3D[i];
    pt.mesh.position.x += pt.vx * dt;
    pt.mesh.position.y += pt.vy * dt;
    pt.mesh.position.z += pt.vz * dt;
    pt.vy -= 18 * dt;
    pt.life -= dt * 1.4;
    pt.mesh.scale.setScalar(Math.max(0.01, pt.life));
    if (pt.life <= 0) {
      scene.remove(pt.mesh);
      particles3D.splice(i, 1);
    }
  }

  renderer.render(scene, camera);
}

// ==================== UI & INPUT BINDING ====================
function bindUI() {
  window.addEventListener('resize', updateCameraForViewport);
  window.addEventListener('orientationchange', () => setTimeout(updateCameraForViewport, 120));

  const stepSelect = document.getElementById('select-step');
  const maxSelect = document.getElementById('select-max');
  const dirSelect = document.getElementById('select-dir');
  const speedSelect = document.getElementById('select-speed');
  const livesSelect = document.getElementById('select-lives');
  const moreBtn = document.getElementById('btn-more-settings');
  const morePanel = document.getElementById('more-settings-panel');

  stepSelect.addEventListener('change', () => {
    cfg.step = Number(stepSelect.value);
    if (cfg.maxVal < cfg.step * 4) {
      cfg.maxVal = cfg.step === 3 ? 30 : cfg.step === 4 ? 40 : cfg.step === 5 ? 50 : 100;
      maxSelect.value = String(cfg.maxVal);
    }
  });

  maxSelect.addEventListener('change', () => {
    cfg.maxVal = Number(maxSelect.value);
  });

  dirSelect.addEventListener('change', () => {
    cfg.dir = Number(dirSelect.value);
  });

  speedSelect.addEventListener('change', () => {
    cfg.speedKey = speedSelect.value;
  });

  livesSelect.addEventListener('change', () => {
    cfg.maxLives = Number(livesSelect.value);
  });

  moreBtn.addEventListener('click', () => {
    const isHidden = morePanel.classList.toggle('hidden');
    moreBtn.textContent = isHidden ? 'Daha Fazla Ayar' : 'Ayarları Gizle';
  });

  const syncVol = (val) => {
    Audio.setMusicVolume(val / 100);
    document.getElementById('start-vol-slider').value = val;
    document.getElementById('pause-vol-slider').value = val;
    document.getElementById('start-vol-txt').textContent = String(val);
  };
  document.getElementById('start-vol-slider').addEventListener('input', (e) => syncVol(Number(e.target.value)));
  document.getElementById('pause-vol-slider').addEventListener('input', (e) => syncVol(Number(e.target.value)));

  document.getElementById('btn-start-run').addEventListener('click', startRun);
  document.getElementById('btn-retry').addEventListener('click', startRun);
  document.getElementById('btn-vic-next').addEventListener('click', startRun);

  const openMenu = () => {
    state = 'start';
    clearEntities();
    document.getElementById('game-hud').classList.add('hidden');
    document.getElementById('overlay-gameover').classList.add('hidden');
    document.getElementById('overlay-victory').classList.add('hidden');
    document.getElementById('overlay-pause').classList.add('hidden');
    document.getElementById('overlay-start').classList.remove('hidden');
  };

  document.getElementById('btn-back-menu').addEventListener('click', openMenu);
  document.getElementById('btn-go-menu').addEventListener('click', openMenu);
  document.getElementById('btn-vic-menu').addEventListener('click', openMenu);
  document.getElementById('btn-pause-menu').addEventListener('click', openMenu);

  document.getElementById('btn-hud-pause').addEventListener('click', () => {
    if (state === 'playing') { state = 'paused'; document.getElementById('overlay-pause').classList.remove('hidden'); }
  });
  document.getElementById('btn-resume').addEventListener('click', () => {
    state = 'playing'; clock.getDelta(); document.getElementById('overlay-pause').classList.add('hidden');
  });

  const mBtn = document.getElementById('btn-hud-music');
  mBtn.addEventListener('click', () => {
    const next = !Audio.isMusicEnabled();
    Audio.setMusicEnabled(next);
    mBtn.classList.toggle('active', next);
    mBtn.textContent = next ? 'Müzik: Açık' : 'Müzik: Kapalı';
  });

  const sBtn = document.getElementById('btn-hud-sound');
  sBtn.addEventListener('click', () => {
    const next = !Audio.isSoundEnabled();
    Audio.setSoundEnabled(next);
    sBtn.classList.toggle('active', next);
    sBtn.textContent = next ? 'Ses: Açık' : 'Ses: Kapalı';
  });

  window.addEventListener('keydown', (e) => {
    if (state !== 'playing') return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); moveLane(-1); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); moveLane(1); }
    else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') { e.preventDefault(); jump(); }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); slide(); }
    else if (e.key === 'Escape') { state = 'paused'; document.getElementById('overlay-pause').classList.remove('hidden'); }
  });

  canvas.addEventListener('touchmove', (e) => {
    if (state === 'playing') e.preventDefault();
  }, { passive: false });

  let sx = 0, sy = 0, swiping = false, swipeHandled = false;
  canvas.addEventListener('pointerdown', (e) => {
    if (state !== 'playing') return;
    e.preventDefault();
    sx = e.clientX; sy = e.clientY; swiping = true; swipeHandled = false;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!swiping || swipeHandled || state !== 'playing') return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.hypot(dx, dy) > 26) {
      swipeHandled = true;
      if (Math.abs(dx) > Math.abs(dy)) moveLane(dx > 0 ? 1 : -1);
      else if (dy < -18) jump();
      else if (dy > 18) slide();
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!swiping || state !== 'playing') return;
    swiping = false;
    if (swipeHandled) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.hypot(dx, dy) > 24) {
      if (Math.abs(dx) > Math.abs(dy)) moveLane(dx > 0 ? 1 : -1);
      else if (dy < -18) jump();
      else if (dy > 18) slide();
    } else {
      if (e.clientX < window.innerWidth * 0.35) setLaneDirect(0);
      else if (e.clientX > window.innerWidth * 0.65) setLaneDirect(2);
      else setLaneDirect(1);
    }
  });
  canvas.addEventListener('pointercancel', () => {
    swiping = false;
    swipeHandled = false;
  });
}

bindUI();
loadAllGLBModels();
animate();
