import * as THREE from './three.module.js';

// --- overlay canvas centered where the old @ logo was -----------------------
const holder = document.createElement('div');
holder.id = 'nileon-logo-3d';
Object.assign(holder.style, {
  position: 'fixed',
  left: '50%',
  top: '50%',
  width: '520px',
  height: '520px',
  transform: 'translate(-50%, -50%)',
  zIndex: '400',
  pointerEvents: 'none',
});
// soft radial glow behind the N
const glow = document.createElement('div');
Object.assign(glow.style, {
  position: 'absolute',
  inset: '0',
  background:
    'radial-gradient(circle at 50% 50%, rgba(0,229,255,0.22) 0%, rgba(0,229,255,0.06) 35%, rgba(0,0,0,0) 62%)',
  filter: 'blur(6px)',
});
holder.appendChild(glow);
document.body.appendChild(holder);

const W = 520, H = 520;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(W, H);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
holder.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 0, 7);

// --- build a beveled 3D "N" from three prisms --------------------------------
const group = new THREE.Group();

const mat = new THREE.MeshPhysicalMaterial({
  color: 0x0a3a4a,
  emissive: 0x00e5ff,
  emissiveIntensity: 0.55,
  metalness: 0.9,
  roughness: 0.18,
  clearcoat: 1,
  clearcoatRoughness: 0.2,
  reflectivity: 1,
});

function bar(shapePts, depth) {
  const shape = new THREE.Shape();
  shape.moveTo(shapePts[0][0], shapePts[0][1]);
  for (let i = 1; i < shapePts.length; i++) shape.lineTo(shapePts[i][0], shapePts[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

const D = 0.5;
const H2 = 1.5;   // half height
const BW = 0.55;  // bar width
const X = 1.35;   // half width

// left bar
const left = new THREE.Mesh(bar([[-X, -H2], [-X + BW, -H2], [-X + BW, H2], [-X, H2]], D), mat);
left.position.set(-X + BW / 2, 0, 0);
// right bar
const right = new THREE.Mesh(bar([[X - BW, -H2], [X, -H2], [X, H2], [X - BW, H2]], D), mat);
right.position.set(X - BW / 2, 0, 0);
// diagonal beam (parallelogram)
const dgeo = bar(
  [[-X + BW, H2], [-X + BW + BW, H2], [X - BW, -H2], [X - BW - BW, -H2]],
  D
);
const diag = new THREE.Mesh(dgeo, mat);
// center() already recentres each geo; reposition diag to span corner-to-corner
diag.position.set(0, 0, 0);

group.add(left, right, diag);
group.scale.set(1, 1, 1);
scene.add(group);

// --- lights ------------------------------------------------------------------
scene.add(new THREE.AmbientLight(0x224455, 0.6));
const key = new THREE.PointLight(0x00e5ff, 2.4, 40);
key.position.set(4, 5, 6);
scene.add(key);
const rim = new THREE.PointLight(0x66f0ff, 1.8, 40);
rim.position.set(-6, -3, 4);
scene.add(rim);
const front = new THREE.DirectionalLight(0xffffff, 0.35);
front.position.set(0, 0, 8);
scene.add(front);

// --- wheel-driven fade: N is the hero mark, fades out as you scroll into Work -
let scrollV = 0;      // virtual scroll accumulator
let shown = 1;        // eased opacity
const FADE_OVER = 700; // px of wheel to fully fade
window.addEventListener(
  'wheel',
  (e) => {
    scrollV = Math.max(0, Math.min(FADE_OVER * 1.4, scrollV + e.deltaY));
  },
  { passive: true }
);
// also hide when navigating away from home (Work / Contact)
let forceHidden = false;
function checkRoute() {
  const p = (location.pathname + location.hash).toLowerCase();
  forceHidden = /work|contact/.test(p);
}
window.addEventListener('popstate', checkRoute);
window.addEventListener('hashchange', checkRoute);
document.addEventListener('click', () => setTimeout(checkRoute, 60), true);

// --- animate -----------------------------------------------------------------
let raf;
const start = performance.now();
function tick(now) {
  const t = (now - start) * 0.001;
  group.rotation.y = Math.sin(t * 0.5) * 0.9 + t * 0.15;
  group.rotation.x = Math.sin(t * 0.35) * 0.12;
  key.intensity = 2.2 + Math.sin(t * 1.5) * 0.5;

  const target =
    forceHidden ? 0 : Math.max(0, 1 - scrollV / FADE_OVER);
  shown += (target - shown) * 0.12;
  holder.style.opacity = shown.toFixed(3);
  holder.style.visibility = shown < 0.02 ? 'hidden' : 'visible';

  renderer.render(scene, camera);
  raf = requestAnimationFrame(tick);
}
raf = requestAnimationFrame(tick);
