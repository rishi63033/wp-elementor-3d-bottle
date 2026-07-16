/* =========================================================================
   bolly — Interactive 3D shampoo bottle
   Built procedurally with Three.js (no external 3D model / no downloads).
   - Rotate with cursor on desktop, touch on mobile (OrbitControls).
   - Auto-inits every element with class ".bolly-bottle" so the SAME file
     works in the static site AND inside WordPress/Elementor.
   ========================================================================= */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const PURPLE = 0x6c34d6;
const PURPLE_DEEP = 0x4a22ab;

/* ---- WebGL support check -> CSS fallback if missing --------------------- */
function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
  } catch (e) {
    return false;
  }
}

/* ---- Label texture drawn on a 2D canvas, wrapped around the bottle ------ */
function makeLabelTexture() {
  // The body uses CylinderGeometry with openEnded=true, so the label texture
  // maps ONLY to the curved side surface — never to the flat top or bottom caps.
  // The full canvas height is available for text.
  const w = 1024, h = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");

  // Base bottle color
  ctx.fillStyle = "#5c2fc9";
  ctx.fillRect(0, 0, w, h);

  // Soft side sheen
  const sheen = ctx.createLinearGradient(0, 0, w, 0);
  sheen.addColorStop(0.0, "rgba(0,0,0,0.28)");
  sheen.addColorStop(0.25, "rgba(255,255,255,0.10)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0.02)");
  sheen.addColorStop(0.75, "rgba(0,0,0,0.10)");
  sheen.addColorStop(1.0, "rgba(0,0,0,0.30)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Leave 8% margin top and bottom so text doesn't touch the rim edges
  const top = h * 0.08;
  const bot = h * 0.92;
  const band = bot - top;          // ~860 px
  const mid = top + band * 0.40;  // visual centre
  const cx = w * 0.5;

  // Eyebrow
  ctx.fillStyle = "rgba(255,255,255,0.80)";
  ctx.font = "600 22px Poppins, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("S T R E N G T H E N I N G   H A I R C A R E", cx, top + band * 0.08);

  // Brand name
  ctx.save();
  ctx.translate(cx, mid);
  ctx.rotate(-0.06);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 160px 'Baloo 2', Arial, sans-serif";
  ctx.fillText("bolly", 0, 0);
  ctx.restore();

  // Product name
  ctx.fillStyle = "#efeaff";
  ctx.font = "italic 600 42px Poppins, Arial, sans-serif";
  ctx.fillText("Clarify", cx, top + band * 0.70);
  ctx.font = "500 28px Poppins, Arial, sans-serif";
  ctx.fillText("Shampoo", cx, top + band * 0.80);

  // Fine print
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = "400 18px Poppins, Arial, sans-serif";
  ctx.fillText("250 ml  •  net wt.  •  for all hair types", cx, top + band * 0.91);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  tex.offset.x = 0.5;
  if ("colorSpace" in tex) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---- Helper to build a cylinder with beautifully rounded/beveled edges ----- */
function createRoundedCylinder(radius, height, bevelRadius, material, segments = 64) {
  const points = [];
  const halfH = height / 2;
  const innerR = radius - bevelRadius;
  const steps = 8;

  // Bottom flat cap to outer bevel
  points.push(new THREE.Vector2(0, -halfH));
  points.push(new THREE.Vector2(innerR, -halfH));
  for (let i = 0; i <= steps; i++) {
    const angle = -Math.PI / 2 + (Math.PI / 2) * (i / steps);
    points.push(new THREE.Vector2(
      innerR + bevelRadius * Math.cos(angle),
      -halfH + bevelRadius + bevelRadius * Math.sin(angle)
    ));
  }

  // Side wall to top bevel and flat top
  for (let i = 0; i <= steps; i++) {
    const angle = (Math.PI / 2) * (i / steps);
    points.push(new THREE.Vector2(
      innerR + bevelRadius * Math.cos(angle),
      halfH - bevelRadius + bevelRadius * Math.sin(angle)
    ));
  }
  points.push(new THREE.Vector2(0, halfH));

  const geo = new THREE.LatheGeometry(points, segments);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  return mesh;
}

/* ---- Build the bottle mesh group --------------------------------------- */
function buildBottle() {
  const group = new THREE.Group();

  // Plain purple material for caps (top & bottom)
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x5c2fc9, roughness: 0.28, metalness: 0.05,
  });

  // Label material for the curved side only
  const labelMat = new THREE.MeshStandardMaterial({
    map: makeLabelTexture(),
    roughness: 0.28,
    metalness: 0.05,
    envMapIntensity: 0.9,
  });

  const BODY_H = 2.34;
  const BODY_R = 1.0;
  const BOTTLE_BEVEL = 0.06;

  // ── Main body curved side (straight cylinder for 100% accurate label texture) ──
  const sideGeo = new THREE.CylinderGeometry(BODY_R, BODY_R, BODY_H - 2 * BOTTLE_BEVEL, 96, 1, true);
  const side = new THREE.Mesh(sideGeo, labelMat);
  side.castShadow = true;
  group.add(side);

  // ── Beveled Bottom Cap (curves smoothly into the side wall) ──
  const botProfile = [];
  botProfile.push(new THREE.Vector2(0, 0));
  botProfile.push(new THREE.Vector2(BODY_R - BOTTLE_BEVEL, 0));
  for (let i = 0; i <= 8; i++) {
    const angle = -Math.PI / 2 + (Math.PI / 2) * (i / 8);
    botProfile.push(new THREE.Vector2(
      BODY_R - BOTTLE_BEVEL + BOTTLE_BEVEL * Math.cos(angle),
      BOTTLE_BEVEL + BOTTLE_BEVEL * Math.sin(angle)
    ));
  }
  const botCapGeo = new THREE.LatheGeometry(botProfile, 96);
  const botCap = new THREE.Mesh(botCapGeo, capMat);
  botCap.position.y = -BODY_H / 2;
  group.add(botCap);

  // ── Beveled Top Cap (curves smoothly down into the side wall) ──
  const topProfile = [];
  for (let i = 0; i <= 8; i++) {
    const angle = (Math.PI / 2) * (i / 8);
    topProfile.push(new THREE.Vector2(
      BODY_R - BOTTLE_BEVEL + BOTTLE_BEVEL * Math.cos(angle),
      -BOTTLE_BEVEL + BOTTLE_BEVEL * Math.sin(angle)
    ));
  }
  topProfile.push(new THREE.Vector2(0, 0));
  const topCapGeo = new THREE.LatheGeometry(topProfile, 96);
  const topCap = new THREE.Mesh(topCapGeo, capMat);
  topCap.position.y = BODY_H / 2;
  group.add(topCap);

  // ── Short neck above the body (rounded/beveled edges) ──
  const neck = createRoundedCylinder(0.44, 0.18, 0.02, capMat, 64);
  neck.position.y = BODY_H / 2 + 0.09;
  group.add(neck);

  // ── Pump parts (white/light grey) — all with beautiful rounded bevel edges ──
  const pumpMat = new THREE.MeshStandardMaterial({
    color: 0xf4f3f7, roughness: 0.42, metalness: 0.05,
  });

  const collar = createRoundedCylinder(0.44, 0.43, 0.04, pumpMat, 48);
  collar.position.y = BODY_H / 2 + 0.395;
  group.add(collar);

  const housing = createRoundedCylinder(0.24, 0.17, 0.02, pumpMat, 40);
  housing.position.y = BODY_H / 2 + 0.695;
  group.add(housing);

  const headV = createRoundedCylinder(0.14, 0.35, 0.015, pumpMat, 28);
  headV.position.y = BODY_H / 2 + 0.955;
  group.add(headV);

  // ── Dispenser Head: dome profile (side view) extruded along Z (width) ──
  // Define the 2D cross-section profile in XY plane:
  //   - Flat bottom from xStart to xEnd at y=0
  //   - Sine-arc top: subtle dome, ratio 1:1.2:1.2:1
  const xStart = -0.60, xEnd = 0.19;
  const baseH = 0.04, maxH = 0.09;
  const zWidth = 0.38;
  const numArcPts = 24;

  const domeProfile = new THREE.Shape();
  domeProfile.moveTo(xStart, 0); // bottom-left
  domeProfile.lineTo(xEnd, 0);   // bottom-right (flat base)
  domeProfile.lineTo(xEnd, baseH); // up the right side wall

  // Sine-arc top surface: from right (xEnd, baseH) → peak → left (xStart, baseH)
  for (let i = 1; i <= numArcPts; i++) {
    const frac = i / numArcPts;             // 0 → 1 (right to left)
    const x = xEnd + (xStart - xEnd) * frac;
    const t = 1 - frac;                     // t: 1 at xEnd, 0 at xStart
    const h = baseH + (maxH - baseH) * Math.sin(t * Math.PI);
    domeProfile.lineTo(x, h);
  }

  domeProfile.lineTo(xStart, 0); // down the left side wall back to origin
  domeProfile.closePath();

  const headExtrudeSettings = {
    depth: zWidth,          // extrude along Z for width (0.38)
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    curveSegments: 32
  };

  const headGeo = new THREE.ExtrudeGeometry(domeProfile, headExtrudeSettings);
  headGeo.translate(0, 0, -zWidth / 2); // Center along Z (-0.19 to +0.19)

  const head = new THREE.Mesh(headGeo, pumpMat);
  head.position.set(0, BODY_H / 2 + 1.13, 0);
  group.add(head);

  // Centre vertically so rotation pivots around the true model center
  group.position.y = -0.63;
  group.rotation.z = 0.04;
  return group;
}

/* ---- Initialise one bottle in a container ------------------------------ */
function initBottle(container) {
  const width = container.clientWidth || 380;
  const height = container.clientHeight || Math.round(width * 1.33);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
  camera.position.set(0, 0, 11.0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  if ("outputColorSpace" in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // Lighting — key + fill + rim for glossy plastic highlight
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d4e2, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(3, 6, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xd6c8ff, 0.8);
  fill.position.set(-5, 1, 3);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.4);
  rim.position.set(-2, 4, -6);
  scene.add(rim);

  const bottle = buildBottle();
  scene.add(bottle);

  // Controls: rotate only (drag on desktop, touch on mobile)
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 0);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.65;
  controls.minPolarAngle = Math.PI * 0.28;
  controls.maxPolarAngle = Math.PI * 0.72;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  controls.autoRotate = !reduceMotion;
  controls.autoRotateSpeed = 1.6;
  // stop the idle spin as soon as the user grabs it
  controls.addEventListener("start", () => { controls.autoRotate = false; });
  container.addEventListener("pointerdown", () => { controls.autoRotate = false; });

  // Resize with the container
  const ro = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(container);

  // Pause rendering when off-screen (performance)
  let visible = true;
  const io = new IntersectionObserver(
    (entries) => { visible = entries[0].isIntersecting; },
    { threshold: 0.01 }
  );
  io.observe(container);

  let raf;
  function loop() {
    raf = requestAnimationFrame(loop);
    if (!visible) return;
    controls.update();
    renderer.render(scene, camera);
  }
  loop();

  // Cleanup on page unload
  window.addEventListener("pagehide", () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    renderer.dispose();
  }, { once: true });
}

/* ---- Boot -------------------------------------------------------------- */
function boot() {
  const nodes = document.querySelectorAll(".bolly-bottle");
  if (!nodes.length) return;

  if (!webglAvailable()) {
    document.documentElement.classList.add("no-webgl");
    return;
  }
  nodes.forEach((el) => {
    try { initBottle(el); }
    catch (err) {
      console.error("bolly 3D bottle failed:", err);
      document.documentElement.classList.add("no-webgl");
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
