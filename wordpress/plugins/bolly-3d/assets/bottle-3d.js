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
  const w = 1024, h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");

  // Base bottle color
  ctx.fillStyle = "#5c2fc9";
  ctx.fillRect(0, 0, w, h);

  // Soft vertical sheen so the plastic reads as glossy even before lighting
  const sheen = ctx.createLinearGradient(0, 0, w, 0);
  sheen.addColorStop(0.0, "rgba(0,0,0,0.28)");
  sheen.addColorStop(0.25, "rgba(255,255,255,0.10)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0.02)");
  sheen.addColorStop(0.75, "rgba(0,0,0,0.10)");
  sheen.addColorStop(1.0, "rgba(0,0,0,0.30)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Front-facing label content is centered so it faces the camera on load
  const cx = w * 0.5;

  // tiny top eyebrow
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "600 20px Poppins, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("S T R E N G T H E N I N G   H A I R C A R E", cx, h * 0.28);

  // big brand word, slightly tilted
  ctx.save();
  ctx.translate(cx, h * 0.5);
  ctx.rotate(-0.06);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 150px 'Baloo 2', Arial, sans-serif";
  ctx.fillText("bolly", 0, 0);
  ctx.restore();

  // product name
  ctx.fillStyle = "#efeaff";
  ctx.font = "italic 600 40px Poppins, Arial, sans-serif";
  ctx.fillText("Clarify", cx, h * 0.74);
  ctx.font = "500 26px Poppins, Arial, sans-serif";
  ctx.fillText("Shampoo", cx, h * 0.82);

  // fine print
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = "400 16px Poppins, Arial, sans-serif";
  ctx.fillText("250 ml  •  net wt.  •  for all hair types", cx, h * 0.92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  // offset so the centered label sits on the front face at start
  tex.offset.x = 0.5;
  if ("colorSpace" in tex) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---- Build the bottle mesh group --------------------------------------- */
function buildBottle() {
  const group = new THREE.Group();

  // Body profile (LatheGeometry) — bottom -> shoulder -> neck
  const p = [];
  p.push(new THREE.Vector2(0.02, 0.0));
  p.push(new THREE.Vector2(0.95, 0.02));
  p.push(new THREE.Vector2(1.02, 0.18));
  p.push(new THREE.Vector2(1.05, 1.6));   // straight body
  p.push(new THREE.Vector2(1.02, 2.35));
  p.push(new THREE.Vector2(0.9, 2.75));   // shoulder starts
  p.push(new THREE.Vector2(0.55, 3.05));
  p.push(new THREE.Vector2(0.4, 3.2));    // neck
  p.push(new THREE.Vector2(0.4, 3.45));
  const bodyGeo = new THREE.LatheGeometry(p, 96);

  const bodyMat = new THREE.MeshStandardMaterial({
    map: makeLabelTexture(),
    roughness: 0.28,
    metalness: 0.05,
    envMapIntensity: 0.9,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  group.add(body);

  const capMat = new THREE.MeshStandardMaterial({
    color: 0xf4f3f7, roughness: 0.35, metalness: 0.05,
  });

  // Collar over the neck
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 0.35, 48), capMat);
  collar.position.y = 3.55;
  group.add(collar);

  // Pump housing
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.55, 40), capMat);
  housing.position.y = 3.95;
  group.add(housing);

  // Pump stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 24), capMat);
  stem.position.y = 4.35;
  group.add(stem);

  // Pump head (nozzle) — a bent shape: vertical + horizontal spout
  const headV = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 28), capMat);
  headV.position.y = 4.62;
  group.add(headV);

  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.55, 28), capMat);
  spout.rotation.z = Math.PI / 2;
  spout.position.set(-0.28, 4.6, 0);
  group.add(spout);

  const spoutTip = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.14, 24), capMat);
  spoutTip.rotation.z = Math.PI / 2;
  spoutTip.position.set(-0.55, 4.6, 0);
  group.add(spoutTip);

  // Center vertically around origin for nice orbiting
  group.position.y = -2.1;
  // gentle showroom tilt
  group.rotation.z = 0.04;
  return group;
}

/* ---- Initialise one bottle in a container ------------------------------ */
function initBottle(container) {
  const width = container.clientWidth || 380;
  const height = container.clientHeight || Math.round(width * 1.33);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
  camera.position.set(0, 0.4, 9.2);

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
  controls.target.set(0, 0.2, 0);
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
