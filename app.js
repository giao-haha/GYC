import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const cfg = window.STAR_CONFIG || {};

const THEMES = {
  crimson: ["#b81d38", "#e14b64", "#ff758f", "#ffd166", "#fff1e6"],
  gold: ["#c9971c", "#f5c542", "#ffe082", "#fff5d6", "#ff9f43"],
  mint: ["#159972", "#3dd9a4", "#7bed9f", "#d2fff0", "#ffd166"],
  lavender: ["#6d3fc0", "#b77dff", "#e0aaff", "#fff0ff", "#ffd166"]
};

const state = {
  mode: "assemble", // "assemble" | "scatter"
  shape: cfg.defaultShape || "heart",
  theme: cfg.themeColor || "crimson",
  headline: cfg.headline || "2026 Happy New Year",
  subtitle: cfg.subtitle || "送给亲爱的你",
  bloomStrength: 0.85,
  photoScale: 1.0,
  spinSpeed: 0.4,
  distance: 34,
  photos: Array.isArray(cfg.photos) ? cfg.photos.map((p) => ({ ...p })) : [],
  focusIndex: 0,
  zen: false,
  musicPlaying: false,
  musicVolume: 0.5,
  musicUrl: cfg.musicUrl || "",
  musicLabel: cfg.musicLabel || "Built-in Ambient Music Box",
  gestureActive: false,
  lastGestureActionAt: 0,
  cleanView: false
};

const GH_BASE_STORAGE_KEY = "star-memories-gh-base-url";

function encodeSharePayload(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeSharePayload(token) {
  const padded = token.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((token.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

function applySharedStateFromUrl() {
  try {
    const hashMatch = window.location.hash.match(/s=([A-Za-z0-9\-_]+)/);
    const searchParams = new URLSearchParams(window.location.search);
    const token = hashMatch?.[1] || searchParams.get("s");
    if (!token) return;

    const data = decodeSharePayload(token);
    if (!data || typeof data !== "object") return;

    if (typeof data.h === "string") state.headline = data.h;
    if (typeof data.sub === "string") state.subtitle = data.sub;
    if (["heart", "tree", "galaxy"].includes(data.sh)) state.shape = data.sh;
    if (THEMES[data.th]) state.theme = data.th;
    if (["assemble", "scatter"].includes(data.m)) state.mode = data.m;
    if (typeof data.bl === "number") state.bloomStrength = data.bl;
    if (typeof data.ps === "number") state.photoScale = data.ps;
    if (typeof data.sp === "number") state.spinSpeed = data.sp;
    if (typeof data.d === "number") state.distance = data.d;
    if (typeof data.mu === "string") {
      state.musicUrl = data.mu;
      state.musicLabel = data.ml || (data.mu ? data.mu : "Built-in Ambient Music Box");
    }
    if (Array.isArray(data.p)) {
      state.photos = data.p.filter((item) => item && typeof item.src === "string");
    }
    if (data.c === 1) state.cleanView = true;
  } catch {
    // Ignore malformed share tokens and fall back to config.js defaults
  }
}

applySharedStateFromUrl();

const els = {
  loadingOverlay: document.getElementById("loadingOverlay"),
  loadingStages: Array.from(document.querySelectorAll("#loadingStages .stage")),
  canvasHost: document.getElementById("canvasHost"),
  hudLayer: document.getElementById("hudLayer"),
  headlineText: document.getElementById("headlineText"),
  subtitleText: document.getElementById("subtitleText"),
  musicToggleBtn: document.getElementById("musicToggleBtn"),
  zenToggleBtn: document.getElementById("zenToggleBtn"),
  exitZenBtn: document.getElementById("exitZenBtn"),
  gestureHintCard: document.getElementById("gestureHintCard"),
  closeGestureHintBtn: document.getElementById("closeGestureHintBtn"),
  gestureCamCard: document.getElementById("gestureCamCard"),
  closeCamCardBtn: document.getElementById("closeCamCardBtn"),
  gestureStatusBadge: document.getElementById("gestureStatusBadge"),
  webcamVideo: document.getElementById("webcamVideo"),
  handOverlayCanvas: document.getElementById("handOverlayCanvas"),
  distanceSlider: document.getElementById("distanceSlider"),
  quickAddPhotoBtn: document.getElementById("quickAddPhotoBtn"),
  gestureToggleBtn: document.getElementById("gestureToggleBtn"),
  settingsToggleBtn: document.getElementById("settingsToggleBtn"),
  scatterModeBtn: document.getElementById("scatterModeBtn"),
  assembleModeBtn: document.getElementById("assembleModeBtn"),
  settingsDrawer: document.getElementById("settingsDrawer"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  shareLinkBtn: document.getElementById("shareLinkBtn"),
  exportConfigBtn: document.getElementById("exportConfigBtn"),
  resetSettingsBtn: document.getElementById("resetSettingsBtn"),
  shareModal: document.getElementById("shareModal"),
  closeShareModalBtn: document.getElementById("closeShareModalBtn"),
  shareBaseUrlInput: document.getElementById("shareBaseUrlInput"),
  shareCleanModeCheck: document.getElementById("shareCleanModeCheck"),
  shareLocalPhotoWarn: document.getElementById("shareLocalPhotoWarn"),
  shareUrlOutput: document.getElementById("shareUrlOutput"),
  copyShareUrlBtn: document.getElementById("copyShareUrlBtn"),
  inputHeadline: document.getElementById("inputHeadline"),
  inputSubtitle: document.getElementById("inputSubtitle"),
  shapeSelector: document.getElementById("shapeSelector"),
  themeSwatches: document.getElementById("themeSwatches"),
  photoCountLabel: document.getElementById("photoCountLabel"),
  addPhotoUrlBtn: document.getElementById("addPhotoUrlBtn"),
  drawerAddPhotoBtn: document.getElementById("drawerAddPhotoBtn"),
  photoGalleryList: document.getElementById("photoGalleryList"),
  musicNameLabel: document.getElementById("musicNameLabel"),
  drawerMusicBtn: document.getElementById("drawerMusicBtn"),
  uploadMusicBtn: document.getElementById("uploadMusicBtn"),
  setMusicUrlBtn: document.getElementById("setMusicUrlBtn"),
  volumeSlider: document.getElementById("volumeSlider"),
  volumeValue: document.getElementById("volumeValue"),
  bloomSlider: document.getElementById("bloomSlider"),
  bloomValue: document.getElementById("bloomValue"),
  photoScaleSlider: document.getElementById("photoScaleSlider"),
  photoScaleValue: document.getElementById("photoScaleValue"),
  spinSlider: document.getElementById("spinSlider"),
  spinValue: document.getElementById("spinValue"),
  photoFocusModal: document.getElementById("photoFocusModal"),
  closePhotoFocusBtn: document.getElementById("closePhotoFocusBtn"),
  focusPhotoImg: document.getElementById("focusPhotoImg"),
  focusPhotoDate: document.getElementById("focusPhotoDate"),
  focusPhotoTitle: document.getElementById("focusPhotoTitle"),
  focusPhotoCaption: document.getElementById("focusPhotoCaption"),
  prevFocusPhotoBtn: document.getElementById("prevFocusPhotoBtn"),
  nextFocusPhotoBtn: document.getElementById("nextFocusPhotoBtn"),
  hiddenPhotoInput: document.getElementById("hiddenPhotoInput"),
  hiddenMusicInput: document.getElementById("hiddenMusicInput")
};

// ----------------------------------------------------------------------------
// Three.js Scene Setup
// ----------------------------------------------------------------------------
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x030403, 0.011);

const camera = new THREE.PerspectiveCamera(
  52,
  window.innerWidth / window.innerHeight,
  0.1,
  400
);
camera.position.set(0, 1.5, state.distance);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
els.canvasHost.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 12;
controls.maxDistance = 80;
controls.enablePan = false;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  state.bloomStrength,
  0.52,
  0.78
);
composer.addPass(bloomPass);

// Lighting
scene.add(new THREE.AmbientLight(0xffe6cc, 0.7));
const keyLight = new THREE.PointLight(0xffd28a, 3.2, 90);
keyLight.position.set(14, 18, 22);
scene.add(keyLight);

const rimLight = new THREE.PointLight(0xff5e7e, 2.4, 90);
rimLight.position.set(-16, -10, -14);
scene.add(rimLight);

const centerGlow = new THREE.PointLight(0xffb74d, 2.2, 42);
scene.add(centerGlow);

// Background Twinkling Starfield (5,000 stars)
const STAR_COUNT = 5000;
const starPositions = new Float32Array(STAR_COUNT * 3);
const starColors = new Float32Array(STAR_COUNT * 3);
for (let i = 0; i < STAR_COUNT; i++) {
  const r = 45 + Math.random() * 140;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
  starPositions[i * 3 + 2] = r * Math.cos(phi);

  const shade = 0.45 + Math.random() * 0.55;
  starColors[i * 3] = shade;
  starColors[i * 3 + 1] = shade * (0.9 + Math.random() * 0.1);
  starColors[i * 3 + 2] = shade * (0.85 + Math.random() * 0.15);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
const starMat = new THREE.PointsMaterial({
  size: 0.35,
  vertexColors: true,
  transparent: true,
  opacity: 0.85,
  depthWrite: false
});
const starField = new THREE.Points(starGeo, starMat);
scene.add(starField);

// ----------------------------------------------------------------------------
// 3D Particle Centerpiece (Instanced Cubes + Glowing Spheres)
// ----------------------------------------------------------------------------
const mainGroup = new THREE.Group();
scene.add(mainGroup);

const CUBE_COUNT = 2600;
const SPHERE_COUNT = 1200;
const TOTAL_PARTICLES = CUBE_COUNT + SPHERE_COUNT;

const cubeGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
const cubeMat = new THREE.MeshStandardMaterial({
  roughness: 0.25,
  metalness: 0.45
});
const cubeMesh = new THREE.InstancedMesh(cubeGeo, cubeMat, CUBE_COUNT);

const sphereGeo = new THREE.SphereGeometry(0.18, 10, 10);
const sphereMat = new THREE.MeshStandardMaterial({
  roughness: 0.1,
  metalness: 0.2,
  emissive: new THREE.Color(0xffb86b),
  emissiveIntensity: 1.85
});
const sphereMesh = new THREE.InstancedMesh(sphereGeo, sphereMat, SPHERE_COUNT);

mainGroup.add(cubeMesh, sphereMesh);

const currentPositions = new Float32Array(TOTAL_PARTICLES * 3);
const assembleTargets = new Float32Array(TOTAL_PARTICLES * 3);
const scatterTargets = new Float32Array(TOTAL_PARTICLES * 3);
const particleSeeds = new Float32Array(TOTAL_PARTICLES * 4); // rotX, rotY, scale, phase

for (let i = 0; i < TOTAL_PARTICLES; i++) {
  const sr = 12 + Math.random() * 24;
  const st = Math.random() * Math.PI * 2;
  const sp = Math.acos(2 * Math.random() - 1);
  scatterTargets[i * 3] = sr * Math.sin(sp) * Math.cos(st);
  scatterTargets[i * 3 + 1] = sr * Math.sin(sp) * Math.sin(st);
  scatterTargets[i * 3 + 2] = sr * Math.cos(sp);

  currentPositions[i * 3] = scatterTargets[i * 3];
  currentPositions[i * 3 + 1] = scatterTargets[i * 3 + 1];
  currentPositions[i * 3 + 2] = scatterTargets[i * 3 + 2];

  particleSeeds[i * 4] = Math.random() * Math.PI;
  particleSeeds[i * 4 + 1] = Math.random() * Math.PI;
  particleSeeds[i * 4 + 2] = 0.55 + Math.random() * 0.95;
  particleSeeds[i * 4 + 3] = Math.random() * Math.PI * 2;
}

function sampleHeartPoint(i, total) {
  const t = Math.random() * Math.PI * 2;
  // Bias toward outer contour so the heart cleft and silhouette stay sharp
  const shell = Math.pow(Math.random(), 0.2);
  const hx = 16 * Math.pow(Math.sin(t), 3);
  const hy =
    13 * Math.cos(t) -
    5 * Math.cos(2 * t) -
    2 * Math.cos(3 * t) -
    Math.cos(4 * t);
  const zThickness = (1 - Math.abs(hy - 2) / 24) * 3.8;
  const hz = (Math.random() * 2 - 1) * Math.max(1.0, zThickness);

  const scale = 0.44 * shell;
  return [
    hx * scale,
    hy * scale + 0.5,
    hz * (0.55 + 0.45 * shell)
  ];
}

function sampleTreePoint(i, total) {
  // Top star crown for the first 4% of particles
  if (i < total * 0.04) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 1.1;
    return [Math.cos(a) * r, 9.2 + (Math.random() - 0.5) * 1.3, Math.sin(a) * r];
  }
  const hNorm = Math.random();
  const y = -8.5 + hNorm * 16.5;
  const maxRadius = (1 - hNorm) * 7.2 + 0.35;
  const radius = maxRadius * Math.pow(Math.random(), 0.42);
  const angle = hNorm * 22 + Math.random() * Math.PI * 2;
  return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
}

function sampleGalaxyPoint(i, total) {
  const arms = 3;
  const armIndex = i % arms;
  const dist = Math.pow(Math.random(), 0.72) * 12.5;
  const spinAngle = dist * 0.55 + (armIndex * Math.PI * 2) / arms;
  const spread = (Math.random() - 0.5) * (0.9 + dist * 0.2);
  const height = (Math.random() - 0.5) * (2.6 * Math.exp(-dist * 0.16) + 0.6);
  return [
    Math.cos(spinAngle) * dist + spread,
    height,
    Math.sin(spinAngle) * dist + spread
  ];
}

function computeShapeTargets(shape) {
  for (let i = 0; i < TOTAL_PARTICLES; i++) {
    let pt;
    if (shape === "tree") pt = sampleTreePoint(i, TOTAL_PARTICLES);
    else if (shape === "galaxy") pt = sampleGalaxyPoint(i, TOTAL_PARTICLES);
    else pt = sampleHeartPoint(i, TOTAL_PARTICLES);

    assembleTargets[i * 3] = pt[0];
    assembleTargets[i * 3 + 1] = pt[1];
    assembleTargets[i * 3 + 2] = pt[2];
  }
}

function applyThemePalette(themeKey) {
  const palette = (THEMES[themeKey] || THEMES.crimson).map((hex) => new THREE.Color(hex));
  const color = new THREE.Color();

  for (let i = 0; i < CUBE_COUNT; i++) {
    const base = palette[i % (palette.length - 1)];
    color.copy(base).offsetHSL((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.08);
    cubeMesh.setColorAt(i, color);
  }
  cubeMesh.instanceColor.needsUpdate = true;

  for (let i = 0; i < SPHERE_COUNT; i++) {
    const base = palette[(i + 2) % palette.length];
    color.copy(base);
    sphereMesh.setColorAt(i, color);
  }
  sphereMesh.instanceColor.needsUpdate = true;
}

computeShapeTargets(state.shape);
applyThemePalette(state.theme);

// ----------------------------------------------------------------------------
// 3D Floating Polaroid Photo Cards
// ----------------------------------------------------------------------------
const photoGroup = new THREE.Group();
mainGroup.add(photoGroup);
const photoMeshes = [];

function createPolaroidTexture(photo) {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 560;
  const ctx = canvas.getContext("2d");

  const drawFrame = (img) => {
    ctx.fillStyle = "#fcfaf4";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ebe4d6";
    ctx.fillRect(28, 28, 424, 392);

    if (img) {
      const targetW = 424;
      const targetH = 392;
      const ratio = Math.max(targetW / img.width, targetH / img.height);
      const drawW = img.width * ratio;
      const drawH = img.height * ratio;
      const offsetX = 28 + (targetW - drawW) / 2;
      const offsetY = 28 + (targetH - drawH) / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(28, 28, targetW, targetH);
      ctx.clip();
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      ctx.restore();
    }

    ctx.fillStyle = "#241f1c";
    ctx.font = '600 24px Georgia, "Noto Serif SC", serif';
    ctx.textAlign = "center";
    ctx.fillText((photo.title || "Memory").slice(0, 26), 240, 474);

    ctx.fillStyle = "#8a7055";
    ctx.font = "500 18px sans-serif";
    ctx.fillText(photo.date || "", 240, 512);
  };

  drawFrame(null);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    drawFrame(img);
    texture.needsUpdate = true;
  };
  img.src = photo.src;

  return texture;
}

function rebuildPhotoCards() {
  while (photoGroup.children.length > 0) {
    const child = photoGroup.children.pop();
    child.geometry.dispose();
    child.material.map?.dispose();
    child.material.dispose();
  }
  photoMeshes.length = 0;

  const total = state.photos.length;
  state.photos.forEach((photo, idx) => {
    const geo = new THREE.PlaneGeometry(3.2, 3.73);
    const mat = new THREE.MeshBasicMaterial({
      map: createPolaroidTexture(photo),
      color: 0xb0a99f, // Keeps Polaroid whites crisp below the bloom threshold
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat);

    const angle = (idx / Math.max(1, total)) * Math.PI * 2;
    const yOffset = ((idx % 3) - 1) * 3.4;
    mesh.userData = {
      index: idx,
      angle,
      assembleRadius: 11.2,
      scatterRadius: 14.5 + (idx % 2) * 3.2,
      yOffset,
      phase: idx * 1.3
    };

    photoGroup.add(mesh);
    photoMeshes.push(mesh);
  });

  renderGalleryList();
}

// Raycaster for clicking 3D Polaroid Cards
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

renderer.domElement.addEventListener("pointerdown", (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener("pointerup", (e) => {
  const dx = e.clientX - pointerDownPos.x;
  const dy = e.clientY - pointerDownPos.y;
  if (Math.hypot(dx, dy) > 6 || photoMeshes.length === 0) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(photoMeshes);
  if (hits.length > 0) {
    const idx = hits[0].object.userData.index;
    openPhotoFocus(idx);
  }
});

// ----------------------------------------------------------------------------
// Animation Loop
// ----------------------------------------------------------------------------
const dummy = new THREE.Object3D();
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // Camera distance smoothing
  const currentDist = camera.position.length();
  const nextDist = THREE.MathUtils.lerp(currentDist, state.distance, 0.08);
  camera.position.setLength(nextDist);

  mainGroup.rotation.y += dt * state.spinSpeed * 0.45;
  starField.rotation.y -= dt * 0.02;

  const isAssemble = state.mode === "assemble";
  const targets = isAssemble ? assembleTargets : scatterTargets;
  const lerpAlpha = isAssemble ? 0.075 : 0.055;

  for (let i = 0; i < TOTAL_PARTICLES; i++) {
    const ix = i * 3;
    const phase = particleSeeds[i * 4 + 3];
    const wobble = isAssemble ? Math.sin(elapsed * 1.4 + phase) * 0.06 : Math.sin(elapsed * 0.7 + phase) * 0.25;

    currentPositions[ix] = THREE.MathUtils.lerp(currentPositions[ix], targets[ix] + wobble, lerpAlpha);
    currentPositions[ix + 1] = THREE.MathUtils.lerp(currentPositions[ix + 1], targets[ix + 1] + wobble, lerpAlpha);
    currentPositions[ix + 2] = THREE.MathUtils.lerp(currentPositions[ix + 2], targets[ix + 2], lerpAlpha);

    dummy.position.set(currentPositions[ix], currentPositions[ix + 1], currentPositions[ix + 2]);
    dummy.rotation.set(
      particleSeeds[i * 4] + elapsed * 0.35,
      particleSeeds[i * 4 + 1] + elapsed * 0.28,
      0
    );
    const s = particleSeeds[i * 4 + 2] * (isAssemble ? 1.0 : 0.78);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();

    if (i < CUBE_COUNT) {
      cubeMesh.setMatrixAt(i, dummy.matrix);
    } else {
      sphereMesh.setMatrixAt(i - CUBE_COUNT, dummy.matrix);
    }
  }

  cubeMesh.instanceMatrix.needsUpdate = true;
  sphereMesh.instanceMatrix.needsUpdate = true;

  // Float Polaroid photo cards
  photoMeshes.forEach((mesh) => {
    const d = mesh.userData;
    const radius = isAssemble ? d.assembleRadius : d.scatterRadius;
    const orbitAngle = d.angle + elapsed * (isAssemble ? 0.08 : 0.14);
    const targetX = Math.cos(orbitAngle) * radius;
    const targetZ = Math.sin(orbitAngle) * radius;
    const targetY = d.yOffset + Math.sin(elapsed * 1.2 + d.phase) * 0.65;

    mesh.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.06);
    const targetScale = state.photoScale * (isAssemble ? 0.48 : 1.08);
    mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.08);
    mesh.lookAt(camera.position);
  });

  controls.update();
  composer.render();
}

// ----------------------------------------------------------------------------
// Music Player (Custom MP3 / URL + Built-in Web Audio Music Box)
// ----------------------------------------------------------------------------
let audioEl = null;
let audioCtx = null;
let musicBoxTimer = null;

function stopMusicBox() {
  if (musicBoxTimer) {
    clearInterval(musicBoxTimer);
    musicBoxTimer = null;
  }
}

function startMusicBox() {
  stopMusicBox();
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();

  // Gentle romantic C-major / A-minor music-box arpeggio
  const notes = [523.25, 659.25, 783.99, 987.77, 880.0, 659.25, 587.33, 783.99];
  let step = 0;

  const playNote = () => {
    if (!state.musicPlaying) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = notes[step % notes.length];
    step += 1;

    const now = audioCtx.currentTime;
    const peak = Math.max(0.01, state.musicVolume * 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 1.5);
  };

  playNote();
  musicBoxTimer = setInterval(playNote, 650);
}

function toggleMusic(forcePlay) {
  const next = typeof forcePlay === "boolean" ? forcePlay : !state.musicPlaying;
  state.musicPlaying = next;

  if (state.musicUrl) {
    stopMusicBox();
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.loop = true;
    }
    if (audioEl.src !== state.musicUrl) {
      audioEl.src = state.musicUrl;
    }
    audioEl.volume = state.musicVolume;
    if (next) {
      audioEl.play().catch(() => {
        state.musicPlaying = false;
        els.musicToggleBtn.classList.remove("playing");
      });
    } else {
      audioEl.pause();
    }
  } else {
    if (audioEl) audioEl.pause();
    if (next) startMusicBox();
    else stopMusicBox();
  }

  els.musicToggleBtn.classList.toggle("playing", state.musicPlaying);
  els.drawerMusicBtn.textContent = state.musicPlaying ? "暂停音乐" : "播放音乐";
}

// ----------------------------------------------------------------------------
// Webcam Hand-Gesture Control (MediaPipe HandLandmarker loaded on demand)
// ----------------------------------------------------------------------------
let handLandmarker = null;
let webcamStream = null;
let gestureRafId = null;

async function startGestureMode() {
  try {
    els.gestureToggleBtn.classList.add("active");
    els.gestureCamCard.hidden = false;
    els.gestureStatusBadge.textContent = "加载模型中...";

    webcamStream = await navigator.mediaDevices.getUserMedia({
      video: { width: 320, height: 240, facingMode: "user" },
      audio: false
    });
    els.webcamVideo.srcObject = webcamStream;
    await els.webcamVideo.play();

    if (!handLandmarker) {
      const vision = await import(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/+esm"
      );
      const fileset = await vision.FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm"
      );
      handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
        },
        runningMode: "VIDEO",
        numHands: 1
      });
    }

    state.gestureActive = true;
    els.gestureStatusBadge.textContent = "等待手势";
    detectGesturesLoop();
  } catch (err) {
    els.gestureStatusBadge.textContent = "摄像头不可用";
    state.gestureActive = false;
    els.gestureToggleBtn.classList.remove("active");
  }
}

function stopGestureMode() {
  state.gestureActive = false;
  els.gestureToggleBtn.classList.remove("active");
  els.gestureCamCard.hidden = true;
  if (gestureRafId) cancelAnimationFrame(gestureRafId);
  if (webcamStream) {
    webcamStream.getTracks().forEach((t) => t.stop());
    webcamStream = null;
  }
}

function classifyHand(landmarks) {
  const wrist = landmarks[0];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const pinchDist = dist(thumbTip, indexTip);

  const fingerPairs = [
    [8, 6],
    [12, 10],
    [16, 14],
    [20, 18]
  ];
  let extendedCount = 0;
  fingerPairs.forEach(([tip, pip]) => {
    if (dist(landmarks[tip], wrist) > dist(landmarks[pip], wrist) * 1.12) {
      extendedCount += 1;
    }
  });

  if (pinchDist < 0.055 && extendedCount >= 2) return "pinch";
  if (extendedCount >= 4) return "open";
  if (extendedCount <= 1) return "fist";
  return "neutral";
}

function drawLandmarks(landmarks) {
  const canvas = els.handOverlayCanvas;
  const ctx = canvas.getContext("2d");
  canvas.width = els.webcamVideo.videoWidth || 320;
  canvas.height = els.webcamVideo.videoHeight || 240;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!landmarks) return;
  ctx.fillStyle = "#ffd700";
  landmarks.forEach((pt) => {
    ctx.beginPath();
    ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
}

function detectGesturesLoop() {
  if (!state.gestureActive) return;
  gestureRafId = requestAnimationFrame(detectGesturesLoop);

  if (!handLandmarker || els.webcamVideo.readyState < 2) return;
  const result = handLandmarker.detectForVideo(els.webcamVideo, performance.now());
  const hand = result.landmarks?.[0];
  drawLandmarks(hand);

  if (!hand) {
    els.gestureStatusBadge.textContent = "等待手势";
    return;
  }

  const gesture = classifyHand(hand);
  const now = performance.now();

  if (gesture === "fist") {
    els.gestureStatusBadge.textContent = "✊ 握拳 · 聚合";
    setMode("assemble");
  } else if (gesture === "open") {
    els.gestureStatusBadge.textContent = "✋ 张手 · 散开";
    setMode("scatter");
  } else if (gesture === "pinch") {
    els.gestureStatusBadge.textContent = "👌 捏合 · 锁定照片";
    if (now - state.lastGestureActionAt > 1600 && state.photos.length > 0) {
      state.lastGestureActionAt = now;
      openPhotoFocus((state.focusIndex + 1) % state.photos.length);
    }
  } else {
    els.gestureStatusBadge.textContent = "已识别手部";
  }
}

// ----------------------------------------------------------------------------
// UI Sync & Modals
// ----------------------------------------------------------------------------
function setMode(nextMode) {
  state.mode = nextMode;
  els.assembleModeBtn.classList.toggle("active", nextMode === "assemble");
  els.scatterModeBtn.classList.toggle("active", nextMode === "scatter");
}

function renderGalleryList() {
  els.photoCountLabel.textContent = String(state.photos.length);
  els.photoGalleryList.textContent = "";

  state.photos.forEach((photo, idx) => {
    const item = document.createElement("div");
    item.className = "thumb-item";

    const img = document.createElement("img");
    img.src = photo.src;
    img.alt = photo.title || "Memory";
    img.addEventListener("click", () => openPhotoFocus(idx));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "thumb-remove";
    delBtn.textContent = "×";
    delBtn.title = "移除照片";
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      state.photos.splice(idx, 1);
      rebuildPhotoCards();
    });

    item.append(img, delBtn);
    els.photoGalleryList.appendChild(item);
  });
}

function openPhotoFocus(idx) {
  if (!state.photos.length) return;
  state.focusIndex = (idx + state.photos.length) % state.photos.length;
  const photo = state.photos[state.focusIndex];
  els.focusPhotoImg.src = photo.src;
  els.focusPhotoImg.alt = photo.title || "Memory photo";
  els.focusPhotoDate.textContent = photo.date || "";
  els.focusPhotoTitle.textContent = photo.title || "Our Memory";
  els.focusPhotoCaption.textContent = photo.caption || "";
  els.photoFocusModal.hidden = false;
}

function syncTextUI() {
  document.title = `${state.headline} — Our Memories`;
  els.headlineText.textContent = state.headline;
  els.subtitleText.textContent = state.subtitle;
  els.inputHeadline.value = state.headline;
  els.inputSubtitle.value = state.subtitle;
  els.musicNameLabel.textContent = state.musicLabel;
}

function syncControlsUI() {
  setMode(state.mode);
  els.shapeSelector
    .querySelectorAll("[data-shape]")
    .forEach((b) => b.classList.toggle("active", b.dataset.shape === state.shape));
  els.themeSwatches
    .querySelectorAll("[data-theme]")
    .forEach((b) => b.classList.toggle("active", b.dataset.theme === state.theme));

  els.bloomSlider.value = String(state.bloomStrength);
  els.bloomValue.textContent = state.bloomStrength.toFixed(2).replace(/\.00$/, ".0");
  els.photoScaleSlider.value = String(state.photoScale);
  els.photoScaleValue.textContent = state.photoScale.toFixed(1);
  els.spinSlider.value = String(state.spinSpeed);
  els.spinValue.textContent = state.spinSpeed.toFixed(1);
  els.distanceSlider.value = String(state.distance);

  if (state.cleanView) {
    els.quickAddPhotoBtn.hidden = true;
    els.settingsToggleBtn.hidden = true;
  }
}

function getDefaultShareBaseUrl() {
  const saved = localStorage.getItem(GH_BASE_STORAGE_KEY);
  if (saved) return saved;
  const host = window.location.hostname;
  if (host && host !== "localhost" && host !== "127.0.0.1") {
    return `${window.location.origin}${window.location.pathname}`;
  }
  return `${window.location.origin}${window.location.pathname}`;
}

function buildShareUrl() {
  const baseRaw = (els.shareBaseUrlInput.value || "").trim() || getDefaultShareBaseUrl();
  const baseClean = baseRaw.split("#")[0].split("?")[0];

  const shareablePhotos = state.photos.filter(
    (p) => p.src && !p.src.startsWith("data:") && !p.src.startsWith("blob:")
  );
  const hasLocalOnlyPhotos = shareablePhotos.length < state.photos.length;
  els.shareLocalPhotoWarn.hidden = !hasLocalOnlyPhotos;

  const payload = {
    h: state.headline,
    sub: state.subtitle,
    sh: state.shape,
    th: state.theme,
    m: state.mode,
    bl: state.bloomStrength,
    ps: state.photoScale,
    sp: state.spinSpeed,
    d: state.distance
  };

  if (state.musicUrl && !state.musicUrl.startsWith("blob:")) {
    payload.mu = state.musicUrl;
    payload.ml = state.musicLabel;
  }

  const baseCfgPhotos = Array.isArray(cfg.photos) ? cfg.photos : [];
  if (JSON.stringify(shareablePhotos) !== JSON.stringify(baseCfgPhotos)) {
    payload.p = shareablePhotos;
  }

  if (els.shareCleanModeCheck.checked) {
    payload.c = 1;
  }

  const token = encodeSharePayload(payload);
  els.shareUrlOutput.value = `${baseClean}#s=${token}`;
}

function openShareModal() {
  if (!els.shareBaseUrlInput.value) {
    els.shareBaseUrlInput.value = getDefaultShareBaseUrl();
  }
  buildShareUrl();
  els.copyShareUrlBtn.textContent = "复制链接";
  els.shareModal.hidden = false;
}

function bindEvents() {
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
  });

  els.assembleModeBtn.addEventListener("click", () => setMode("assemble"));
  els.scatterModeBtn.addEventListener("click", () => setMode("scatter"));

  els.distanceSlider.addEventListener("input", (e) => {
    state.distance = Number(e.target.value);
  });

  els.musicToggleBtn.addEventListener("click", () => toggleMusic());
  els.drawerMusicBtn.addEventListener("click", () => toggleMusic());

  els.volumeSlider.addEventListener("input", (e) => {
    const val = Number(e.target.value);
    state.musicVolume = val / 100;
    els.volumeValue.textContent = String(val);
    if (audioEl) audioEl.volume = state.musicVolume;
  });

  els.zenToggleBtn.addEventListener("click", () => {
    state.zen = true;
    els.hudLayer.classList.add("zen-hidden");
    els.exitZenBtn.hidden = false;
  });

  els.exitZenBtn.addEventListener("click", () => {
    state.zen = false;
    els.hudLayer.classList.remove("zen-hidden");
    els.exitZenBtn.hidden = true;
  });

  els.closeGestureHintBtn.addEventListener("click", () => {
    els.gestureHintCard.hidden = true;
  });

  els.settingsToggleBtn.addEventListener("click", () => {
    els.settingsDrawer.hidden = !els.settingsDrawer.hidden;
  });

  els.closeSettingsBtn.addEventListener("click", () => {
    els.settingsDrawer.hidden = true;
  });

  els.inputHeadline.addEventListener("input", (e) => {
    state.headline = e.target.value;
    els.headlineText.textContent = state.headline;
  });

  els.inputSubtitle.addEventListener("input", (e) => {
    state.subtitle = e.target.value;
    els.subtitleText.textContent = state.subtitle;
  });

  els.shapeSelector.querySelectorAll("[data-shape]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.shape = btn.dataset.shape;
      els.shapeSelector
        .querySelectorAll("[data-shape]")
        .forEach((b) => b.classList.toggle("active", b === btn));
      computeShapeTargets(state.shape);
      setMode("assemble");
    });
  });

  els.themeSwatches.querySelectorAll("[data-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.theme = btn.dataset.theme;
      els.themeSwatches
        .querySelectorAll("[data-theme]")
        .forEach((b) => b.classList.toggle("active", b === btn));
      applyThemePalette(state.theme);
    });
  });

  els.bloomSlider.addEventListener("input", (e) => {
    state.bloomStrength = Number(e.target.value);
    bloomPass.strength = state.bloomStrength;
    els.bloomValue.textContent = state.bloomStrength.toFixed(1);
  });

  els.photoScaleSlider.addEventListener("input", (e) => {
    state.photoScale = Number(e.target.value);
    els.photoScaleValue.textContent = state.photoScale.toFixed(1);
  });

  els.spinSlider.addEventListener("input", (e) => {
    state.spinSpeed = Number(e.target.value);
    els.spinValue.textContent = state.spinSpeed.toFixed(1);
  });

  // Add photos via local file picker
  const triggerPhotoPicker = () => els.hiddenPhotoInput.click();
  els.quickAddPhotoBtn.addEventListener("click", triggerPhotoPicker);
  els.drawerAddPhotoBtn.addEventListener("click", triggerPhotoPicker);

  els.hiddenPhotoInput.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        state.photos.push({
          title: file.name.replace(/\.[^.]+$/, ""),
          date: new Date().toISOString().slice(0, 10),
          caption: "Added from local device",
          src: String(reader.result)
        });
        rebuildPhotoCards();
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  });

  els.addPhotoUrlBtn.addEventListener("click", () => {
    const url = window.prompt("输入图片 URL 或相对路径 (如 assets/photos/our-photo.jpg)：");
    if (!url || !url.trim()) return;
    const title = window.prompt("给这张照片起个标题：", "Sweet Memory") || "Sweet Memory";
    state.photos.push({
      title: title.trim(),
      date: new Date().toISOString().slice(0, 10),
      caption: "",
      src: url.trim()
    });
    rebuildPhotoCards();
  });

  // Music file & URL
  els.uploadMusicBtn.addEventListener("click", () => els.hiddenMusicInput.click());
  els.hiddenMusicInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    state.musicUrl = URL.createObjectURL(file);
    state.musicLabel = file.name;
    els.musicNameLabel.textContent = state.musicLabel;
    toggleMusic(true);
  });

  els.setMusicUrlBtn.addEventListener("click", () => {
    const url = window.prompt("输入 MP3 音乐链接或路径 (留空则恢复内置八音盒旋律)：", state.musicUrl);
    if (url === null) return;
    state.musicUrl = url.trim();
    state.musicLabel = state.musicUrl ? state.musicUrl : "Built-in Ambient Music Box";
    els.musicNameLabel.textContent = state.musicLabel;
    if (state.musicPlaying) toggleMusic(true);
  });

  // Webcam gesture toggle
  els.gestureToggleBtn.addEventListener("click", () => {
    if (state.gestureActive) stopGestureMode();
    else startGestureMode();
  });
  els.closeCamCardBtn.addEventListener("click", stopGestureMode);

  // Polaroid modal
  els.closePhotoFocusBtn.addEventListener("click", () => {
    els.photoFocusModal.hidden = true;
  });
  els.photoFocusModal.addEventListener("click", (e) => {
    if (e.target === els.photoFocusModal) els.photoFocusModal.hidden = true;
  });
  els.prevFocusPhotoBtn.addEventListener("click", () => openPhotoFocus(state.focusIndex - 1));
  els.nextFocusPhotoBtn.addEventListener("click", () => openPhotoFocus(state.focusIndex + 1));

  // Share Link Modal
  els.shareLinkBtn.addEventListener("click", openShareModal);
  els.closeShareModalBtn.addEventListener("click", () => {
    els.shareModal.hidden = true;
  });
  els.shareModal.addEventListener("click", (e) => {
    if (e.target === els.shareModal) els.shareModal.hidden = true;
  });
  els.shareBaseUrlInput.addEventListener("input", () => {
    const val = els.shareBaseUrlInput.value.trim();
    if (val) localStorage.setItem(GH_BASE_STORAGE_KEY, val);
    else localStorage.removeItem(GH_BASE_STORAGE_KEY);
    buildShareUrl();
  });
  els.shareCleanModeCheck.addEventListener("change", buildShareUrl);
  els.copyShareUrlBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(els.shareUrlOutput.value);
      els.copyShareUrlBtn.textContent = "已复制!";
      setTimeout(() => {
        els.copyShareUrlBtn.textContent = "复制链接";
      }, 1800);
    } catch {
      els.shareUrlOutput.select();
      document.execCommand("copy");
      els.copyShareUrlBtn.textContent = "已复制!";
    }
  });

  // Export config.js snippet
  els.exportConfigBtn.addEventListener("click", async () => {
    const exported = `window.STAR_CONFIG = ${JSON.stringify(
      {
        pageTitle: `${state.headline} — Our Memories`,
        headline: state.headline,
        subtitle: state.subtitle,
        defaultShape: state.shape,
        themeColor: state.theme,
        musicUrl: state.musicUrl.startsWith("blob:") ? "" : state.musicUrl,
        musicLabel: state.musicLabel,
        photos: state.photos.map((p) => ({
          title: p.title,
          date: p.date,
          caption: p.caption,
          src: p.src.startsWith("data:") ? "assets/photos/replace-with-filename.jpg" : p.src
        }))
      },
      null,
      2
    )};`;
    try {
      await navigator.clipboard.writeText(exported);
      els.exportConfigBtn.textContent = "已复制!";
      setTimeout(() => {
        els.exportConfigBtn.textContent = "导出配置";
      }, 1800);
    } catch {
      window.prompt("复制以下配置到 config.js：", exported);
    }
  });

  els.resetSettingsBtn.addEventListener("click", () => {
    state.headline = cfg.headline || "2026 Happy New Year";
    state.subtitle = cfg.subtitle || "送给亲爱的你";
    state.shape = cfg.defaultShape || "heart";
    state.theme = cfg.themeColor || "crimson";
    state.mode = "assemble";
    state.bloomStrength = 0.85;
    state.photoScale = 1.0;
    state.spinSpeed = 0.4;
    state.distance = 34;

    bloomPass.strength = state.bloomStrength;
    syncTextUI();
    syncControlsUI();
    computeShapeTargets(state.shape);
    applyThemePalette(state.theme);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!els.photoFocusModal.hidden) els.photoFocusModal.hidden = true;
      if (!els.shareModal.hidden) els.shareModal.hidden = true;
    }
  });
}

// ----------------------------------------------------------------------------
// Boot Sequence
// ----------------------------------------------------------------------------
function runBootStages() {
  els.loadingStages.forEach((stage, i) => {
    setTimeout(() => {
      stage.classList.add("active");
    }, i * 180);
  });
  setTimeout(() => {
    els.loadingOverlay.classList.add("done");
  }, 850);
}

syncTextUI();
syncControlsUI();
rebuildPhotoCards();
bindEvents();
animate();
runBootStages();
