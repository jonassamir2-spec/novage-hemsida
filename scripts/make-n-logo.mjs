import fs from 'node:fs';

// Build a flat extruded "N" as raw position/normal/uv triangle soup,
// matching AT_logo.json's schema and ~0.72 x 0.72 x 0.05 bounding box.

const pos = [];
const nor = [];
const uv = [];

function tri(a, b, c) {
  // normal from face
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l; ny /= l; nz /= l;
  for (const p of [a, b, c]) {
    pos.push(p[0], p[1], p[2]);
    nor.push(nx, ny, nz);
    // simple planar uv from x,y
    uv.push(p[0] + 0.5, p[1] + 0.5);
  }
}

function quad(a, b, c, d) {
  tri(a, b, c);
  tri(a, c, d);
}

// box from 8 corners given as function of two opposite corners in a local frame.
// We build a general prism from a 2D polygon (in XY) extruded along Z.
function prism(poly, z0, z1) {
  const n = poly.length;
  // front (z1) and back (z0) faces
  // front face (CCW)
  for (let i = 1; i < n - 1; i++) {
    tri([poly[0][0], poly[0][1], z1], [poly[i][0], poly[i][1], z1], [poly[i + 1][0], poly[i + 1][1], z1]);
  }
  // back face (reverse)
  for (let i = 1; i < n - 1; i++) {
    tri([poly[0][0], poly[0][1], z0], [poly[i + 1][0], poly[i + 1][1], z0], [poly[i][0], poly[i][1], z0]);
  }
  // sides
  for (let i = 0; i < n; i++) {
    const p = poly[i], q = poly[(i + 1) % n];
    quad(
      [p[0], p[1], z0],
      [q[0], q[1], z0],
      [q[0], q[1], z1],
      [p[0], p[1], z1]
    );
  }
}

const Z0 = -0.012, Z1 = 0.012;  // flat plate so the N silhouette dominates over glass volume
const H = 0.42;   // half height (bigger)
const X = 0.34;   // half width
const BW = 0.11;  // bar width

// left vertical bar: rectangle
prism([[-X, -H], [-X + BW, -H], [-X + BW, H], [-X, H]], Z0, Z1);
// right vertical bar
prism([[X - BW, -H], [X, -H], [X, H], [X - BW, H]], Z0, Z1);
// diagonal beam from top-left inner to bottom-right inner (a parallelogram)
// top-left top corner near left bar top, going to right bar bottom
const tlx = -X + BW;        // right edge of left bar
const brx = X - BW;         // left edge of right bar
// parallelogram: top edge slightly below top, bottom edge slightly above bottom
prism(
  [
    [tlx, H],                 // top-left
    [tlx + BW, H],            // top-left + width
    [brx + BW * 0.0, -H],     // bottom-right
    [brx - BW, -H],           // bottom-right - width
  ],
  Z0,
  Z1
);

const out = { position: pos, normal: nor, uv: uv };
const fp = 'mirror/activetheory.net/assets/geometry/logo/AT_logo.json';
fs.writeFileSync(fp, JSON.stringify(out));

// bbox report
let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i + k]); mx[k] = Math.max(mx[k], pos[i + k]); }
console.log('N mesh verts:', pos.length / 3);
console.log('bbox min', mn.map(x => x.toFixed(3)), 'max', mx.map(x => x.toFixed(3)));
