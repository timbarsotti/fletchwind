'use strict';
// World: helpers, terrain, sky, water, grass, props, colliders.
const V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let seed = 20261230;
const srand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash2 = (x, z) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), f = x - xi, g = z - zi, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(hash2(xi, zi), hash2(xi + 1, zi), u), lerp(hash2(xi, zi + 1), hash2(xi + 1, zi + 1), u), v);
}
function fbm(x, z, o = 4) { let a = .5, s = 0, t = 0; for (; o--;) { s += a * vnoise(x, z); t += a; a *= .5; x = x * 2.03 + 17; z = z * 2.03 + 31; } return s / t; }

// ---------- layout ----------
const SIZE = 1640, SEG = 680, CELL = SIZE / SEG, HALF = SIZE / 2, N1 = SEG + 1;
const PLACES = {
  village: { name: 'Fletchwind', sub: 'Home of the bow', x: 0, z: 0, r: 62 },
  mill: { name: 'Millfield', sub: 'Gloops in the wheat', x: -105, z: 80, r: 38 },
  pasture: { name: 'Thistle Pasture', sub: 'Hound country', x: 115, z: 100, r: 40 },
  ruins: { name: 'Lanternfall Ruins', sub: 'Wings after dark', x: -155, z: -55, r: 36 },
  quarry: { name: 'Greywedge Quarry', sub: 'The stones are moving', x: 105, z: -120, r: 32 },
  bay: { name: 'Mirefang Bay', sub: 'Mind the deep water', x: -20, z: 172, r: 36 },
  peak: { name: 'Hoarpeak', sub: 'Roost of Hoarwing', x: -130, z: -225, r: 40 },
  caldera: { name: 'Cinder Caldera', sub: 'Throne of Cinderjaw', x: 215, z: -190, r: 44 },
  oasis: { name: 'Mirrorwater Oasis', sub: 'Shade, and something to drink', x: 478, z: 66, r: 38 },
  sands: { name: 'The Sunken Pyramid', sub: 'The sand has a sting', x: 590, z: 190, r: 44 },
  watch: { name: 'Winterwatch', sub: 'A fire, and three walls', x: -30, z: -470, r: 34 },
  pass: { name: 'Howling Pass', sub: 'Big footprints. Bigger than that', x: -90, z: -620, r: 42 },
  lagoon: { name: 'Emerald Lagoon', sub: 'The road goes under the leaves', x: -418, z: 118, r: 36 },
  temple: { name: 'Temple of Vines', sub: 'Yellow eyes in the green', x: -575, z: 215, r: 44 }
};
// The three far lands around the home island. r is the radius of each.
const BIOMES = [
  { id: 'desert', name: 'Sunscour Desert', sub: 'Dress light, cover up', x: 520, z: 130, r: 215 },
  { id: 'snow', name: 'Frostspine Mountains', sub: 'Dress warm, or turn back', x: -60, z: -555, r: 215 },
  { id: 'jungle', name: 'Tanglewild Jungle', sub: 'Hot, wet, and watching you', x: -525, z: 170, r: 215 }
];
const POOLS = [[500, 44, 9, 19], [-446, 88, 12, 25]];
// Cave mouths on the island. Interiors are generated from the seed in caves.js.
const CAVES = [
  { id: 'hollow', name: 'Whisper Hollow', sub: 'Something drips. Something listens.', x: -62, z: -50, n: 10, seed: 11, pay: 150, rock: '#6d7a68', floor: '#8a8360', glow: '#7df0a0', foes: [['gloop', 5], ['bat', 3], ['skitter', 4]], guard: ['gloop', 2.1] },
  { id: 'tide', name: 'Tidewhisper Cave', sub: 'The sea got here first', x: -75, z: 185, n: 11, seed: 23, pay: 220, rock: '#5f7886', floor: '#aba380', glow: '#62d8ff', foes: [['gloop', 6], ['skitter', 8]], guard: ['skitter', 2.3] },
  { id: 'mine', name: 'Old Greywedge Mine', sub: 'The last shift never left', x: 70, z: -135, n: 13, seed: 37, pay: 320, rock: '#8a847c', floor: '#97866c', glow: '#ffd257', foes: [['bones', 8], ['bat', 4], ['skitter', 4]], guard: ['bones', 1.8] },
  { id: 'frost', name: 'Frostvein Grotto', sub: 'Breath turns to glass', x: -75, z: -140, n: 13, seed: 41, pay: 450, rock: '#86aec8', floor: '#c9dfe8', glow: '#a8ecff', foes: [['shade', 6], ['bones', 5], ['hound', 4]], guard: ['shade', 2] },
  { id: 'deeps', name: 'Cinder Deeps', sub: 'The mountain is hollow', x: 160, z: -100, n: 15, seed: 59, pay: 700, rock: '#5a444a', floor: '#6b5254', glow: '#ff7a2a', foes: [['bones', 8], ['shade', 6], ['hound', 5]], guard: ['golem', 1] },
  { id: 'tomb', name: 'Tomb of the Dune King', sub: 'Cool, dark, and not empty', x: 640, z: 60, n: 13, seed: 71, pay: 550, rock: '#c08a58', floor: '#d9b374', glow: '#ffd257', foes: [['stinger', 7], ['bones', 7], ['bat', 3]], guard: ['stinger', 2] },
  { id: 'glacier', name: 'Heart of the Glacier', sub: 'Blue all the way down', x: -165, z: -520, n: 14, seed: 83, pay: 650, rock: '#7fb2d8', floor: '#dcecf5', glow: '#8fe6ff', foes: [['yeti', 5], ['shade', 6], ['skitter', 5]], guard: ['yeti', 1.7] },
  { id: 'root', name: 'Rootmaw', sub: 'The trees drink here', x: -600, z: 75, n: 13, seed: 97, pay: 550, rock: '#5f6b42', floor: '#6b5a3c', glow: '#b6ff6a', foes: [['panther', 6], ['skitter', 7], ['gloop', 4]], guard: ['panther', 1.8] }
];
const APPLES = [[44, 38], [52, 48], [-58, 30], [-40, 50], [85, 70], [-30, 60], [22, 70], [62, -40], [-20, -70], [140, 60]];
const HOME = { x: 23, z: 33, r: Math.atan2(-23, -33) };
const GARDEN = { r: HOME.r, hw: 4.6, hd: 2.8, x: HOME.x + 8.9 * Math.cos(HOME.r), z: HOME.z - 8.9 * Math.sin(HOME.r) };
const inGarden = (x, z, m = 0) => { const dx = x - GARDEN.x, dz = z - GARDEN.z, c = Math.cos(GARDEN.r), s = Math.sin(GARDEN.r); return Math.abs(dx * c - dz * s) < GARDEN.hw + m && Math.abs(dx * s + dz * c) < GARDEN.hd + m; };
const SHELTER = { x: -52, z: 13, r: 1.75 };
let inside = null; // the cave or room the player is in, or null outdoors
const FLAT = [[0, 0, 60, 88, 10], [58, 6, 30, 54, 10], [-105, 80, 30, 52, 12], [115, 100, 32, 58, 9], [-155, -55, 26, 48, 17], [105, -120, 26, 38, 7], [-20, 166, 17, 34, 2.2], [-130, -225, 29, 46, 84], [215, -190, 34, 48, 42],
  [478, 66, 24, 52, 5], [590, 190, 28, 56, 8], [-30, -470, 22, 50, 30], [-90, -620, 28, 58, 58], [-418, 118, 20, 44, 5], [-575, 215, 28, 56, 12]];
const ROADS = [
  [[0, 0], [4, 40], [-10, 110], [-20, 166]], [[4, 40], [50, 72], [115, 100]], [[0, 0], [-30, 22], [-105, 80]], [[0, 0], [-40, -12], [-155, -55]],
  [[0, 0], [18, -36], [60, -85], [105, -120]], [[-155, -55], [-190, -120], [-172, -185], [-130, -225]], [[105, -120], [150, -128], [178, -150], [215, -190]], [[0, 0], [28, 6]],
  [[50, 72], [90, 152], [190, 165], [320, 112], [478, 70], [590, 190]], [[18, -36], [2, -110], [-8, -200], [-4, -330], [-30, -470], [-90, -620]], [[-122, 84], [-200, 112], [-320, 126], [-418, 122], [-500, 132], [-575, 215]]
];

const scene = new THREE.Scene();
const H = new Float32Array(N1 * N1), ROAD = new Float32Array(N1 * N1).fill(99), COL = new Float32Array(N1 * N1 * 3), DENS = new Float32Array(N1 * N1), BIO = new Float32Array(N1 * N1 * 3);
const edgeNoise = (x, z) => (fbm(x * .012 + 9, z * .012, 3) - .5) * 80, bioDist = (b, x, z, n) => Math.hypot(x - b.x, z - b.z) + n * .7, bioWeight = (b, x, z, n) => smooth(b.r + 60, b.r + 5, bioDist(b, x, z, n));

function baseHeight(x, z) {
  const en = edgeNoise(x, z), [D, N, J] = BIOMES; let land = smooth(392, 312, Math.hypot(x, z) + en); for (const b of BIOMES) land = Math.max(land, smooth(b.r + 40, b.r - 25, bioDist(b, x, z, en)));
  if (land <= 0) return -16;
  let h = 5 + fbm(x * .009 + 5, z * .009 + 2, 4) * 15;
  const dS = Math.hypot(x + 130, z + 225), dV = Math.hypot(x - 215, z + 190);
  const rough = fbm(x * .035, z * .035, 4);
  h += 74 * smooth(122, 24, dS) * (.86 + .28 * rough) + 52 * smooth(128, 50, dV) * (.8 + .4 * rough);
  h = lerp(h, -10, smooth(62, 26, Math.hypot(x + 20, z - 240)));
  h = lerp(h, -9, smooth(44, 20, Math.abs(x + 20 - Math.sin(z * .03) * 8)) * smooth(236, 262, z));
  const wd = bioWeight(D, x, z, en), ws = bioWeight(N, x, z, en), wj = bioWeight(J, x, z, en);
  if (wd > 0) { const mesa = smooth(.68, .75, vnoise(x * .016 + 3, z * .016 + 7)); h = lerp(h, 5 + fbm(x * .01, z * .01, 2) * 7 + Math.pow(1 - Math.abs(Math.sin(x * .022 + z * .038 + fbm(x * .006, z * .006, 2) * 7)), 1.5) * 8 * (1 - mesa) + mesa * 22, wd); }
  if (ws > 0) { const rg = 1 - Math.abs(2 * fbm(x * .0085 + 3, z * .0085 + 8, 4) - 1); h = lerp(h, 9 + 66 * Math.pow(rg, 3.2) * smooth(N.r + 15, N.r - 85, bioDist(N, x, z, en)) + rough * 13, ws); }
  if (wj > 0) { h = lerp(h, 4 + fbm(x * .013 + 2, z * .013, 4) * 21, wj); h = lerp(h, -2.2, smooth(17, 7, Math.abs(x + 470 - 45 * Math.sin(z * .02))) * smooth(75, 100, z) * wj); }
  h = lerp(-16, h, land);
  for (const [fx, fz, a, b, fh] of FLAT) h = lerp(h, fh, smooth(b, a, Math.hypot(x - fx, z - fz)));
  for (const [px, pz, a, b] of POOLS) h = lerp(h, -2.8, smooth(b, a, Math.hypot(x - px, z - pz)));
  return h;
}
for (const c of CAVES) c.h = Math.max(3, baseHeight(c.x, c.z));
for (const c of CAVES) FLAT.push([c.x, c.z, 8, 20, c.h]);
(function buildHeights() {
  for (let j = 0; j < N1; j++) for (let i = 0; i < N1; i++) { const x = -HALF + i * CELL, z = -HALF + j * CELL, q = j * N1 + i; H[q] = baseHeight(x, z); if (Math.abs(x) + Math.abs(z) > 240) { const n = edgeNoise(x, z); for (let k = 0; k < 3; k++) BIO[q * 3 + k] = bioWeight(BIOMES[k], x, z, n); } }
  const rh = new Float32Array(N1 * N1);
  for (const road of ROADS) {
    const pts = [];
    for (let k = 0; k < road.length - 1; k++) {
      const [ax, az] = road[k], [bx, bz] = road[k + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2.5);
      for (let s = k ? 1 : 0; s <= n; s++) pts.push([lerp(ax, bx, s / n), lerp(az, bz, s / n)]);
    }
    // round the corners, then smooth the climb so every road is walkable
    for (let it = 0; it < 14; it++) for (let k = 1; k < pts.length - 1; k++) for (const c of [0, 1]) pts[k][c] = (pts[k - 1][c] + pts[k][c] * 2 + pts[k + 1][c]) / 4;
    const hs = pts.map(p => Math.max(2, baseHeight(p[0], p[1])));
    for (let it = 0; it < 420; it++) for (let k = 1; k < hs.length - 1; k++) hs[k] = (hs[k - 1] + hs[k] + hs[k + 1]) / 3;
    pts.forEach(([x, z], k) => {
      const ci = Math.round((x + HALF) / CELL), cj = Math.round((z + HALF) / CELL);
      for (let j = Math.max(0, cj - 7); j <= Math.min(SEG, cj + 7); j++) for (let i = Math.max(0, ci - 7); i <= Math.min(SEG, ci + 7); i++) {
        const d = Math.hypot(-HALF + i * CELL - x, -HALF + j * CELL - z), q = j * N1 + i;
        if (d < ROAD[q]) { ROAD[q] = d; rh[q] = hs[k]; }
      }
    });
  }
  for (let q = 0; q < H.length; q++) if (ROAD[q] < 15) H[q] = lerp(H[q], rh[q], smooth(15, 4, ROAD[q]));
})();
function heightAt(x, z) {
  if (x > 1000) return inside ? inside.floor(x, z) : 4;
  const fx = clamp((x + HALF) / CELL, 0, SEG - .001), fz = clamp((z + HALF) / CELL, 0, SEG - .001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, q = j * N1 + i;
  const a = H[q], b = H[q + 1], c = H[q + N1], d = H[q + N1 + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
const grid = (arr, x, z) => arr[clamp(Math.round((z + HALF) / CELL), 0, SEG) * N1 + clamp(Math.round((x + HALF) / CELL), 0, SEG)];
const bioAt = (x, z) => { if (x > 1000) return [0, 0, 0]; const q = (clamp(Math.round((z + HALF) / CELL), 0, SEG) * N1 + clamp(Math.round((x + HALF) / CELL), 0, SEG)) * 3; return [BIO[q], BIO[q + 1], BIO[q + 2]]; }; // desert, snow, jungle: 0 to 1
const bioName = (x, z) => { const w = bioAt(x, z), k = w.findIndex(v => v > .5); return k < 0 ? 'green' : BIOMES[k].id; };
const keepIn = p => { if (p.x < 1000) { p.x = clamp(p.x, 14 - HALF, HALF - 14); p.z = clamp(p.z, 14 - HALF, HALF - 14); } };
const slopeAt = (x, z) => { const e = 1.2; return [(heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e)]; };

// ---------- shared uniforms and materials ----------
const U = {
  uT: { value: 0 }, uFogC: { value: new THREE.Color('#bfe4ee') }, uFogN: { value: 90 }, uFogF: { value: 520 }, uLight: { value: new THREE.Color(1, 1, 1) },
  uSun: { value: new V3(0, 1, 0) }, uSunC: { value: new THREE.Color('#fff2cf') }, uHor: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uNight: { value: 0 }, uP: { value: new V3() },
  uLP: { value: new V3() }, uLD: { value: new V3(0, 0, 1) }, uLI: { value: 0 } // headlamp, for the grass shader
};
const gradTex = new THREE.DataTexture(new Uint8Array([70, 112, 205, 255]), 4, 1, THREE.RedFormat);
gradTex.needsUpdate = true;
function rimPatch(s) {
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rimF=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);outgoingLight+=rimF*.35*diffuseColor.rgb;\n#include <opaque_fragment>');
}
function toon(o = {}) { const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradTex, ...o }); m.onBeforeCompile = rimPatch; return m; }
const MAT = toon(), MAT2 = toon({ side: THREE.DoubleSide });

// ---------- geometry kit: coloured parts merged into one mesh ----------
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, s = 8) => new THREE.CylinderGeometry(a, b, h, s);
const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const cone = (r, h, s = 7) => new THREE.ConeGeometry(r, h, s);
function tris(list) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); g.computeVertexNormals(); return g; }
function prism(w, h, d) { // gable roof, ridge along x
  const x = w / 2, z = d / 2, a = [-x, 0, z], b = [x, 0, z], c = [x, 0, -z], e = [-x, 0, -z], f = [-x, h, 0], g = [x, h, 0];
  return tris([a, b, g, a, g, f, c, e, f, c, f, g, b, c, g, e, a, f, a, e, c, a, c, b]);
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function part(g, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  if (typeof s === 'number') s = [s, s, s];
  return { g, c: new THREE.Color(color), m: new THREE.Matrix4().compose(new V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new V3(...s)) };
}
function merge(parts) {
  const gs = parts.map(p => { const g = p.g.index ? p.g.toNonIndexed() : p.g.clone(); g.applyMatrix4(p.m); return g; });
  const n = gs.reduce((s, g) => s + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  gs.forEach((g, k) => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); const c = parts[k].c; for (let i = 0; i < g.attributes.position.count; i++, o++) { col[o * 3] = c.r; col[o * 3 + 1] = c.g; col[o * 3 + 2] = c.b; } });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
function mesh(parts, mat = MAT, shadow = true) { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }

// ---------- colliders ----------
const circles = new Map(), boxes = [];
const ckey = (x, z) => Math.floor(x / 10) * 1000 + Math.floor(z / 10);
function addCircle(x, z, r, h = 6) { const c = { x, z, r, top: heightAt(x, z) + h }, k = ckey(x, z); if (!circles.has(k)) circles.set(k, []); circles.get(k).push(c); }
function addBox(x, z, hw, hd, rot, h = 6) { boxes.push({ x, z, hw, hd, c: Math.cos(rot), s: Math.sin(rot), top: heightAt(x, z) + h, R: Math.hypot(hw, hd) }); }
function nearCircles(x, z, fn) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = circles.get(ckey(x + i * 10, z + j * 10)); if (l) for (const c of l) if (fn(c)) return true; } return false; }
function pushOut(p, rad) {
  nearCircles(p.x, p.z, c => { if (p.y > c.top) return; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad; if (d < m && d > .001) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } });
  for (const b of boxes) {
    const dx = p.x - b.x, dz = p.z - b.z; if (p.y > b.top || Math.hypot(dx, dz) > b.R + rad) continue;
    let lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; const ox = b.hw + rad - Math.abs(lx), oz = b.hd + rad - Math.abs(lz);
    if (ox > 0 && oz > 0) { if (ox < oz) lx += Math.sign(lx || 1) * ox; else lz += Math.sign(lz || 1) * oz; p.x = b.x + lx * b.c + lz * b.s; p.z = b.z - lx * b.s + lz * b.c; }
  }
  if (inside) inside.push(p, rad);
}
function solidAt(p) {
  if (p.y < heightAt(p.x, p.z) || (inside && inside.blocked(p.x, p.y, p.z, 0))) return true;
  if (nearCircles(p.x, p.z, c => p.y < c.top && Math.hypot(p.x - c.x, p.z - c.z) < c.r)) return true;
  return boxes.some(b => { const dx = p.x - b.x, dz = p.z - b.z; return !b.soft && p.y < b.top && Math.abs(dx * b.c - dz * b.s) < b.hw && Math.abs(dx * b.s + dz * b.c) < b.hd; });
}

// ---------- terrain mesh ----------
let heightTex, colorTex;
(function buildTerrain() {
  const pos = new Float32Array(N1 * N1 * 3), idx = new Uint32Array(SEG * SEG * 6), C = h => new THREE.Color(h);
  const g1 = C('#86b545'), g2 = C('#5f9a45'), g3 = C('#b3bd58'), sand = C('#ead9a4'), rock = C('#8d8a80'), snow = C('#f3f8fb'), ash = C('#51434a'), ash2 = C('#332a33'), dirt = C('#cfae7c'), wheat = C('#e2bd4f'), stone = C('#a7a396'), c = C('#fff');
  const dune1 = C('#ecd09a'), dune2 = C('#dcb06a'), red = C('#b9714a'), ice = C('#dfeaf3'), slate = C('#8792a0'), jun1 = C('#4c8f3c'), jun2 = C('#35763a'), jun3 = C('#7fae45');
  for (let j = 0, q = 0; j < N1; j++) for (let i = 0; i < N1; i++, q++) {
    const x = -HALF + i * CELL, z = -HALF + j * CELL, h = H[q], n = fbm(x * .02 + 40, z * .02, 3), n2 = vnoise(x * .11, z * .11);
    pos.set([x, h, z], q * 3);
    const hx = H[q + (i < SEG ? 1 : 0)] - H[q - (i ? 1 : 0)], hz = H[q + (j < SEG ? N1 : 0)] - H[q - (j ? N1 : 0)], ny = 1 / Math.hypot(hx / (2 * CELL), 1, hz / (2 * CELL));
    let den = 1; const mixIn = (col, t, d = 0) => { c.lerp(col, t); den = lerp(den, d, t); };
    c.copy(g1).lerp(g2, smooth(.35, .65, n)).lerp(g3, smooth(.62, .82, n2) * .45);
    const dm = Math.hypot(x + 105, z - 80); mixIn(wheat, smooth(33, 27, dm) * smooth(11, 15, dm), 1.25);
    mixIn(sand, smooth(3.4, 1.8, h + n2 * .8));
    const dV = Math.hypot(x - 215, z + 190), dS = Math.hypot(x + 130, z + 225);
    mixIn(n2 > .5 ? ash : ash2, smooth(140, 92, dV + n2 * 16));
    mixIn(stone, smooth(38, 28, Math.hypot(x - 105, z + 120)));
    mixIn(rock, smooth(.83, .7, ny));
    mixIn(snow, smooth(34, 46, h + n * 12) * smooth(135, 100, dS) * smooth(.5, .72, ny));
    const wd = BIO[q * 3], ws = BIO[q * 3 + 1], wj = BIO[q * 3 + 2] * smooth(1.6, 3, h);
    if (wd > 0) { mixIn(n2 > .5 ? dune1 : dune2, wd); mixIn(red, wd * smooth(.86, .72, ny)); const wet = Math.min(...POOLS.map(p => Math.hypot(x - p[0], z - p[1]))); if (wet < 40) mixIn(g1, wd * smooth(30, 21, wet + n2 * 5) * smooth(.8, 1.6, h), 1); }
    if (ws > 0 && h > .6) { mixIn(snow, ws, .05); mixIn(ice, ws * n2 * .5, .05); mixIn(slate, ws * smooth(.68, .5, ny + n * .1)); }
    if (wj > 0) { mixIn(jun2, wj, 1.35); c.lerp(jun1, wj * smooth(.4, .6, n)).lerp(jun3, wj * smooth(.6, .85, n2) * .5); mixIn(rock, wj * smooth(.75, .6, ny)); }
    mixIn(dirt, smooth(4.2, 1.9, ROAD[q] + n2 * 1.3) * (dV < 90 || dS < 70 ? .35 : .9) * (1 - ws * .55));
    if (Math.hypot(x, z) < 10) mixIn(dirt, .8);
    COL.set([c.r, c.g, c.b], q * 3); DENS[q] = inGarden(x, z, .8) ? 0 : den * (Math.hypot(x, z) < 46 ? .64 : 1) * smooth(1.8, 3, h);
  }
  for (let j = 0, o = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const a = j * N1 + i, b = a + 1, d = a + N1, e = d + 1; idx.set([a, d, b, b, d, e], o); o += 6; }
  // tiles let the renderer skip ground that is behind the camera
  const whole = new THREE.BufferGeometry(); whole.setAttribute('position', new THREE.BufferAttribute(pos, 3)); whole.setAttribute('color', new THREE.BufferAttribute(COL, 3)); whole.setIndex(new THREE.BufferAttribute(idx, 1)); whole.computeVertexNormals();
  const tm = new THREE.MeshLambertMaterial({ vertexColors: true }), K = 8, W = SEG / K;
  for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) {
    const t = new Uint32Array(W * W * 6); let o = 0;
    for (let j = a * W; j < (a + 1) * W; j++) { const s = (j * SEG + b * W) * 6; t.set(idx.subarray(s, s + W * 6), o); o += W * 6; }
    const g = new THREE.BufferGeometry(); for (const k of ['position', 'color', 'normal']) g.setAttribute(k, whole.attributes[k]); g.setIndex(new THREE.BufferAttribute(t, 1));
    const cx = -HALF + (b + .5) * W * CELL, cz = -HALF + (a + .5) * W * CELL; g.boundingSphere = new THREE.Sphere(new V3(cx, 40, cz), W * CELL * .71 + 60);
    const m = new THREE.Mesh(g, tm); m.receiveShadow = true; scene.add(m);
  }
  const hf = THREE.DataUtils.toHalfFloat, hd = new Uint16Array(N1 * N1 * 4), cd = new Uint16Array(N1 * N1 * 4);
  for (let q = 0; q < H.length; q++) { hd[q * 4] = hf(H[q]); hd[q * 4 + 1] = hf(DENS[q]); hd[q * 4 + 3] = cd[q * 4 + 3] = hf(1); for (let k = 0; k < 3; k++) cd[q * 4 + k] = hf(COL[q * 3 + k]); }
  const mk = d => { const t = new THREE.DataTexture(d, N1, N1, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  heightTex = mk(hd); colorTex = mk(cd);
})();

const FOG_GLSL = 'uniform vec3 uFogC;uniform float uFogN,uFogF;vec3 fogIt(vec3 c,float d){return mix(c,uFogC,smoothstep(uFogN,uFogF,d));}';
const NOISE_GLSL = 'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08;}';
const GRIDUV = `vec2 guv(vec2 w){return ((w+${HALF.toFixed(1)})/${CELL.toFixed(6)}+.5)/${N1.toFixed(1)};}`;

// ---------- grass that wraps around the player ----------
const GRASS_MAX = 62000, PATCH = 92;
const grass = (function () {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-.055, 0, 0, .055, 0, 0, -.036, .5, 0, .036, .5, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const o = new Float32Array(GRASS_MAX * 4); for (let i = 0; i < GRASS_MAX; i++) o.set([Math.random() * PATCH, Math.random() * PATCH, Math.random(), Math.random() * TAU], i * 4);
  g.setAttribute('off', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = GRASS_MAX;
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...U, hT: { value: heightTex }, cT: { value: colorTex } },
    vertexShader: `attribute vec4 off;uniform sampler2D hT,cT;uniform vec3 uP,uLP,uLD;uniform float uT,uLI;varying vec3 vC;varying float vD,vH,vL;${GRIDUV}${NOISE_GLSL}
void main(){float P=${PATCH.toFixed(1)};vec2 w=off.xy+P*floor((uP.xz-off.xy)/P+.5);vec4 t=texture2D(hT,guv(w));vec3 base=texture2D(cT,guv(w)).rgb;
float d=distance(w,uP.xz),s=smoothstep(.35,.8,t.g)*min(t.g,1.4)*(1.-smoothstep(P*.34,P*.5,d))*(.55+off.z*.75);
float gust=vn(w*.06-vec2(uT*.55,uT*.25));vec3 p=position;float c=cos(off.w),sn=sin(off.w);float hgt=p.y*s*.95;
vec2 q=vec2(p.x*c,p.x*sn)*(s>.02?1.:0.);float b=p.y*p.y*s;q+=vec2(.75,.35)*b*(gust*1.1-.15+sin(uT*2.6+off.w*3.+w.x)*.07)+vec2(sn,-c)*b*.22;
vec2 away=w-uP.xz;q+=normalize(away+.001)*b*1.1*smoothstep(1.3,.2,d)*step(abs(uP.y-t.r),1.5);
vec3 wp=vec3(w.x+q.x,t.r+hgt-.03,w.y+q.y);vC=mix(base*.82,base*1.35+vec3(.05,.055,.01),p.y)*(1.+(gust-.45)*.55*p.y);vH=p.y;
vec3 ld=wp-uLP;float dl=max(length(ld),1.);vL=uLI*smoothstep(.8,.93,dot(ld/dl,uLD))/pow(dl,1.25);
vec4 mv=viewMatrix*vec4(wp,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 uLight;varying vec3 vC;varying float vD,vH,vL;${FOG_GLSL}void main(){gl_FragColor=vec4(fogIt(vC*(uLight+vL*vec3(1.,.93,.8)),vD),1.);\n#include <colorspace_fragment>\n}`
  });
  const o3 = new THREE.Mesh(g, m); o3.frustumCulled = false; scene.add(o3); return o3;
})();

// ---------- sea ----------
const sea = (function () {
  const g = new THREE.PlaneGeometry(3600, 3600, 1, 1).rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...U, hT: { value: heightTex } },
    vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `uniform sampler2D hT;uniform float uT,uNight;uniform vec3 uLight,uSun,uSunC,uHor;varying vec3 vW;${FOG_GLSL}${NOISE_GLSL}${GRIDUV}
void main(){vec2 w=vW.xz;vec2 uv=guv(w);float inb=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);float h=mix(-16.,texture2D(hT,uv).r,inb);float dep=clamp(-h/9.,0.,1.);
float n=vn(w*.35+uT*.5)+vn(w*.8-uT*.4)*.5;vec3 c=mix(vec3(.13,.62,.62),vec3(.015,.17,.33),sqrt(dep));vec3 V=normalize(cameraPosition-vW);
vec3 N=normalize(vec3((vn(w*.7+uT*.6)-.5)*.35,1.,(vn(w*.7+30.-uT*.5)-.5)*.35));float fr=pow(1.-max(dot(V,N),0.),4.);c=mix(c*uLight,uHor,fr*.65);
c+=uSunC*pow(max(dot(reflect(-V,N),uSun),0.),180.)*1.4;float shore=-h+(n-.7)*.5+sin(uT*.9+n*3.)*.16;float foam=smoothstep(.75,.45,shore)+smoothstep(.1,.0,abs(shore-1.35))*.45;
c=mix(c,vec3(.95)*uLight,clamp(foam,0.,1.)*.8);float d=distance(cameraPosition,vW);gl_FragColor=vec4(fogIt(c,d),mix(.6,.97,clamp(dep*2.2+foam,0.,1.)));\n#include <colorspace_fragment>\n}`
  });
  const s = new THREE.Mesh(g, m); s.renderOrder = 2; s.frustumCulled = false; scene.add(s); return s;
})();

// ---------- sky ----------
const sky = (function () {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD;uniform vec3 uHor,uZen,uSun,uSunC;uniform float uT,uNight;${NOISE_GLSL}
void main(){vec3 d=normalize(vD);float h=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(h,.6));float s=max(dot(d,uSun),0.);c+=uSunC*(smoothstep(.9988,.9993,s)*1.2+pow(s,40.)*.28+pow(s,5.)*.12);
vec2 sp=d.xz/(1.+d.y)*170.;float st=step(.9965,h2(floor(sp)))*smoothstep(.45,.0,length(fract(sp)-.5));c+=st*uNight*smoothstep(0.,.25,d.y);
if(d.y>.01){vec2 p=d.xz/(d.y+.16)*1.15+uT*.006;float n=fb(p),k=smoothstep(.47,.66,n)*smoothstep(.015,.2,d.y);float lit=smoothstep(.75,.45,fb(p+uSun.xz*.12));c=mix(c,mix(uHor*.86,uSunC*.55+uHor*.5,lit),k*.85);}
gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), m); s.renderOrder = -1; s.frustumCulled = false; scene.add(s); return s;
})();
const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#cfeaff', '#7d8a5a', 1.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 260 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
scene.add(sun, sun.target, hemi); scene.fog = new THREE.Fog('#bfe4ee', 90, 520);
const SKY = [ // time, zenith, horizon, sun colour, sun strength, ambient strength, night
  [0, '#0a1b3f', '#27426b', '#9fbcff', 1.1, 1.25, 1], [.2, '#0a1b3f', '#27426b', '#9fbcff', 1.1, 1.25, 1], [.26, '#4a78b8', '#f5b48c', '#ffc58c', 1.9, 1.4, .3], [.35, '#2f8fd6', '#c2e6ee', '#fff0cf', 3, 1.9, 0],
  [.64, '#2f8fd6', '#c2e6ee', '#fff0cf', 3, 1.9, 0], [.74, '#4668ad', '#ffae72', '#ffb16b', 2.4, 1.5, .1], [.81, '#1a2a5c', '#7a6a93', '#b7b4ee', 1.1, 1.25, .8], [1, '#0a1b3f', '#27426b', '#9fbcff', 1.1, 1.25, 1]
].map(k => [k[0], ...k.slice(1, 4).map(c => new THREE.Color(c)), ...k.slice(4)]);
const haze = [0, 0, 0], hazeC = new THREE.Color(); // how much of each far land is in the air
function setTime(t, focus) {
  t %= 1; let i = 0; while (i < SKY.length - 2 && t > SKY[i + 1][0]) i++;
  const a = SKY[i], b = SKY[i + 1], k = clamp((t - a[0]) / (b[0] - a[0])), a0 = (t - .25) * TAU;
  U.uZen.value.lerpColors(a[1], b[1], k); U.uHor.value.lerpColors(a[2], b[2], k); U.uSunC.value.lerpColors(a[3], b[3], k); U.uNight.value = lerp(a[6], b[6], k);
  U.uFogC.value.copy(U.uHor.value); scene.fog.color.copy(U.uHor.value);
  scene.fog.near = U.uFogN.value = 90; scene.fog.far = U.uFogF.value = 520;
  if (!inside) { const w = bioAt(focus.x, focus.z), day = 1 - U.uNight.value * .8; for (let k = 0; k < 3; k++) { haze[k] = lerp(haze[k], w[k], .02); if (haze[k] < .005) continue; hazeC.set(['#f3d9a6', '#e3eef7', '#a9cfa0'][k]).multiplyScalar(lerp(.22, 1, day)); for (const c of [U.uHor.value, U.uFogC.value, scene.fog.color]) c.lerp(hazeC, haze[k] * .6); scene.fog.near = U.uFogN.value = lerp(scene.fog.near, [70, 45, 30][k], haze[k]); scene.fog.far = U.uFogF.value = lerp(scene.fog.far, [470, 380, 300][k], haze[k]); } }
  const d = U.uSun.value.set(Math.cos(a0) * .8, Math.sin(a0), .45).normalize(); if (d.y < 0) d.multiplyScalar(-1); if (d.y < .16) { d.y = .16; d.normalize(); }
  sun.color.copy(U.uSunC.value); sun.intensity = lerp(a[4], b[4], k); hemi.intensity = lerp(a[5], b[5], k); hemi.color.copy(U.uHor.value).lerp(new THREE.Color('#fff'), .35);
  const L = U.uLight.value, s = sun.intensity * clamp(d.y + .15) / Math.PI, am = hemi.intensity / Math.PI * .9; L.setRGB(hemi.color.r * am + sun.color.r * s, hemi.color.g * am + sun.color.g * s, hemi.color.b * am + sun.color.b * s);
  const q = 110 / 2048 * 4, fx = Math.round(focus.x / q) * q, fz = Math.round(focus.z / q) * q; sun.target.position.set(fx, focus.y, fz); sun.position.copy(sun.target.position).addScaledVector(d, 130);
}

// ---------- scattered props ----------
const tilesAll = []; // every tile of scenery, so far ones can be skipped
function cullScenery(p) { for (const t of tilesAll) { const s = t.im.boundingSphere; t.im.visible = Math.hypot(s.center.x - p.x, s.center.z - p.z) - s.radius < t.far; } }
function scatter(parts, list, shadow = true, far = shadow ? 360 : 150) { // list of [x,y,z,scale,rot]; one instanced mesh per tile
  const g = merge(parts), tiles = new Map(), T = far < 100 ? 50 : far < 200 ? 85 : 170;
  for (const it of list) { const k = Math.floor(it[0] / T) + ',' + Math.floor(it[2] / T); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(it); }
  for (const l of tiles.values()) { const im = new THREE.InstancedMesh(g, MAT, l.length); l.forEach((t, i) => im.setMatrixAt(i, _m.compose(new V3(t[0], t[1], t[2]), _q.setFromEuler(_e.set(0, t[4], 0)), new V3(t[3], t[3], t[3])))); im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); tilesAll.push({ im, far }); }
}
const outside = (x, z, m) => Object.values(PLACES).every(p => Math.hypot(x - p.x, z - p.z) > p.r + m) && Math.hypot(x - 58, z - 6) > 46 && CAVES.every(c => Math.hypot(x - c.x, z - c.z) > 11 + m) && APPLES.every(a => Math.hypot(x - a[0], z - a[1]) > 5);
(function plant() {
  const oak = [[], []], pine = [], dead = [], rocks = [], flowers = [[], [], []], bushes = [], shroom = [];
  for (let k = 0; k < 6500; k++) {
    const x = (srand() - .5) * 700, z = (srand() - .5) * 700, h = heightAt(x, z), [sx, sz] = slopeAt(x, z), sl = Math.hypot(sx, sz), road = grid(ROAD, x, z), f = fbm(x * .014 + 80, z * .014, 3), r = srand(), sc = .8 + srand() * .6, it = [x, h - .12, z, sc, srand() * TAU];
    if (h < 2.6 || road < 5 || inGarden(x, z, 1) || Math.hypot(x - 17, z + 3) < 5.5 || Math.hypot(x - SHELTER.x, z - SHELTER.z) < 15 || bioAt(x, z).some(w => w > .35)) continue;
    const dV = Math.hypot(x - 215, z + 190), dS = Math.hypot(x + 130, z + 225), out = outside(x, z, 0);
    if (r < .035 && out) { rocks.push([x, h - .1, z, .5 + srand() * 1.6, it[4]]); addCircle(x, z, rocks.at(-1)[3] * .85, rocks.at(-1)[3] * 1.1); continue; }
    if (sl > .75) continue;
    if (dV < 125) { if (r < .13 && out) { dead.push(it); addCircle(x, z, .35 * sc, 4 * sc); } continue; }
    if (dS < 150 || (x < -120 && z < -90)) { if (r < .42 && out && h < 78) { pine.push(it); addCircle(x, z, .4 * sc, 6 * sc); } continue; }
    if (f > .5 && r < .5 && out) { oak[r < .25 ? 0 : 1].push(it); addCircle(x, z, .42 * sc, 5 * sc); if (srand() < .3) shroom.push([x + .8, heightAt(x + .8, z + .5), z + .5, 1, 0]); }
    else if (r > .93) { if (Math.hypot(x - 17, z - 17) > 5 && Math.hypot(x - 21, z - 30) > 4) bushes.push(it); } else if (r > .55) flowers[Math.floor(f * 30) % 3].push([x, h, z, .8 + srand() * .5, it[4]]);
  }
  const leaf = (a, b, c) => [part(cyl(.2, .36, 2.6, 7), '#7a5638', [0, 1.3, 0]), part(cyl(.09, .14, 1.4, 5), '#7a5638', [.5, 2.4, 0], [0, 0, -.8]), part(ball(1.55), a, [0, 3.7, 0], [0, 0, 0], [1.1, .9, 1.1]), part(ball(1.1), b, [1.05, 3.1, .3]), part(ball(1.0), b, [-.95, 3.25, -.4]), part(ball(.95), c, [.1, 4.75, .1])];
  scatter(leaf('#4f9440', '#437f3c', '#6db04a'), oak[0]); scatter(leaf('#6ca23c', '#588f38', '#93bf4e'), oak[1]);
  scatter([part(cyl(.16, .3, 1.8, 6), '#6b4a35', [0, .9, 0]), part(cone(1.6, 2.4), '#2f6b4b', [0, 2.6, 0]), part(cone(1.25, 2.1), '#377952', [0, 3.9, 0]), part(cone(.85, 1.9), '#468c5f', [0, 5.1, 0])], pine);
  scatter([part(cyl(.1, .3, 3.2, 6), '#2b2228', [0, 1.6, 0], [0, 0, .08]), part(cyl(.04, .1, 1.6, 5), '#2b2228', [.5, 2.6, 0], [0, 0, -.9]), part(cyl(.03, .09, 1.3, 5), '#2b2228', [-.5, 2.2, .1], [0, 0, 1])], dead);
  scatter([part(ball(1, 0), '#98958a', [0, .35, 0], [.4, .3, 0], [1.1, .8, .95]), part(ball(.55, 0), '#aaa79b', [.75, .15, .3], [1, 0, .4])], rocks);
  scatter([part(ball(.6), '#5b9a42', [0, .35, 0]), part(ball(.42), '#74ad4c', [.45, .28, .1]), part(ball(.09), '#e8505b', [.2, .8, .4]), part(ball(.09), '#e8505b', [.6, .55, .4])], bushes);
  ['#ffffff', '#ffd84d', '#f08bb4'].forEach((c, i) => scatter([part(cyl(.012, .012, .5, 3), '#4d8a3a', [0, .25, 0]), part(ball(.08, 0), c, [0, .52, 0]), part(cyl(.012, .012, .4, 3), '#4d8a3a', [.2, .2, .15]), part(ball(.07, 0), c, [.2, .42, .15])], flowers[i], false));
  scatter([part(cyl(.05, .07, .22, 6), '#f3e6cf', [0, .1, 0]), part(ball(.16), '#d84b3f', [0, .24, 0], [0, 0, 0], [1, .6, 1])], shroom, false);
})();

// ---------- buildings ----------
const glowMat = new THREE.MeshBasicMaterial({ color: '#5a4a35' }), lavaMat = new THREE.MeshBasicMaterial({ color: '#ff7a1f' }), sails = new THREE.Group(), lava = [];
function place(obj, x, z, rot = 0, dy = 0) { obj.position.set(x, heightAt(x, z) + dy, z); obj.rotation.y = rot; scene.add(obj); return obj; }
function house(x, z, rot, w, d, roof, wall = '#f1e3c4') {
  const h = 3, g = new THREE.Group(), p = [part(box(w + .3, .7, d + .3), '#8f8c84', [0, .1, 0]), part(box(w, h, d), wall, [0, h / 2 + .3, 0]), part(prism(w + 1.3, 2.9, d + 1.7), roof, [0, h + .15, 0]), part(prism(w - .05, 2.2, d - .05), wall, [0, h + .28, 0]),
  part(box(1.25, 2.1, .12), '#7b4f2f', [0, 1.35, d / 2 + .03]), part(ball(.07, 0), '#ffd257', [.42, 1.35, d / 2 + .14]), part(box(1.55, .16, .2), '#5d3d28', [0, 2.48, d / 2 + .04]), part(box(w + 1.5, .2, .26), '#5d3d28', [0, h + 3.02, 0]), part(box(.75, 2.4, .75), '#8a8780', [w * .3, h + 2.2, -d * .2]), part(box(1, .2, 1), '#6e6b66', [w * .3, h + 3.4, -d * .2])];
  for (const s of [-1, 1]) { p.push(part(box(.24, h, .24), '#5d3d28', [s * w / 2, h / 2 + .3, d / 2]), part(box(.24, h, .24), '#5d3d28', [s * w / 2, h / 2 + .3, -d / 2]), part(box(1.2, .14, .2), '#5d3d28', [s * w * .31, 1.35, d / 2 + .07]), part(box(1.1, .3, .4), '#a9673f', [s * w * .31, 1.15, d / 2 + .25]), part(ball(.17), '#f2708b', [s * w * .31 - .25, 1.4, d / 2 + .28]), part(ball(.17), '#ffd84d', [s * w * .31 + .2, 1.38, d / 2 + .28])); }
  g.add(mesh(p)); g.add(new THREE.Mesh(merge([-1, 1].map(s => part(box(.95, .95, .06), '#fff', [s * w * .31, 1.95, d / 2 + .02]))), glowMat)); place(g, x, z, rot); addBox(x, z, w / 2 + .1, d / 2 + .1, rot, 6);
}
(function build() {
  const face = (x, z) => Math.atan2(-x, -z);
  house(-6, -33, face(-6, -33), 10, 7, '#b5523c'); house(-31, -31, face(-31, -31), 7, 6, '#c9974a'); house(-41, 7, face(-41, 7), 7, 6, '#4f7f8c'); house(-18, 36, face(-18, 36), 8, 6, '#b5523c'); house(33, -30, face(33, -30), 7, 6, '#c9974a'); house(23, 33, face(23, 33), 7, 6, '#4f7f8c');
  // well
  place(mesh([part(cyl(1.15, 1.25, .9, 12), '#a09c92', [0, .45, 0]), part(cyl(.9, .9, .1, 12), '#2f7f9a', [0, .88, 0]), part(box(.16, 2.4, .16), '#6b4a35', [-1, 1.6, 0]), part(box(.16, 2.4, .16), '#6b4a35', [1, 1.6, 0]), part(prism(2.9, .9, 2), '#b5523c', [0, 2.7, 0]), part(cyl(.08, .08, 2, 6), '#6b4a35', [0, 2.3, 0], [0, 0, Math.PI / 2])]), 0, 0, .5); addCircle(0, 0, 1.35, 3.5);
  // shop stall
  const st = [part(box(4.4, 1, 1), '#94613a', [0, .5, 0]), part(box(4.6, .12, 1.2), '#c08a55', [0, 1.05, 0])]; for (const s of [-1, 1]) st.push(part(cyl(.08, .08, 3.2, 6), '#6b4a35', [s * 2.2, 1.6, .5]), part(cyl(.08, .08, 3.6, 6), '#6b4a35', [s * 2.2, 1.8, -2.2]));
  for (let i = 0; i < 6; i++) st.push(part(box(.8, .08, 3.4), i % 2 ? '#f7efdc' : '#2c8c8a', [-2 + i * .8, 3.35, -.8], [.13, 0, 0])); for (let i = 0; i < 4; i++) st.push(part(cyl(.025, .025, 1, 4), '#e9d8a6', [-1.4 + i * .25, 1.5, .1], [.2, 0, .1])); st.push(part(new THREE.TorusGeometry(.6, .05, 5, 12, 2.6), '#7b4f2f', [1, 1.6, .1], [0, 0, .3]));
  const sr = face(-13, -14); place(mesh(st), -13, -14, sr); addBox(-13, -14, 2.3, .6, sr, 1.2);
  // bounty board
  place(mesh([part(box(.18, 2.6, .18), '#6b4a35', [-1.1, 1.3, 0]), part(box(.18, 2.6, .18), '#6b4a35', [1.1, 1.3, 0]), part(box(2.6, 1.5, .1), '#a87747', [0, 1.7, 0]), part(box(.6, .75, .04), '#f7efdc', [-.7, 1.8, .08], [0, 0, .06]), part(box(.55, .65, .04), '#f7efdc', [.05, 1.65, .08], [0, 0, -.05]), part(box(.6, .7, .04), '#ffe6a0', [.8, 1.8, .08], [0, 0, .03]), part(prism(3, .5, .8), '#b5523c', [0, 2.55, 0])]), 9, -10, face(9, -10)); addBox(9, -10, 1.3, .25, face(9, -10), 2.6);
  // range: fence, line, quiver barrel, hay
  const f = []; for (let z = -20; z <= 32; z += 3.25) f.push(part(box(.16, 1.1, .16), '#8a6038', [0, .55, z])); f.push(part(box(.08, .12, 52), '#a87747', [0, .9, 6]), part(box(.08, .12, 52), '#a87747', [0, .5, 6])); place(mesh(f), 32, 0); addBox(32, 6, .15, 26, 0, 1.1); boxes.at(-1).soft = true;
  place(mesh([part(cyl(.45, .4, 1, 10), '#94613a', [0, .5, 0]), part(cyl(.47, .47, .08, 10), '#5b5b5b', [0, .8, 0]), ...[0, 1, 2, 3, 4].map(i => part(cyl(.02, .02, .9, 4), '#e9d8a6', [Math.cos(i * 1.3) * .2, 1.2, Math.sin(i * 1.3) * .2], [Math.sin(i) * .15, 0, .1]))]), 29.5, 10.5); addCircle(29.5, 10.5, .5, 1);
  const hay = () => mesh([part(cyl(.8, .8, 1.3, 12), '#dcb653', [0, .8, 0], [0, 0, Math.PI / 2]), part(cyl(.82, .82, .1, 12), '#b98e35', [.3, .8, 0], [0, 0, Math.PI / 2])]);
  for (const [x, z, r] of [[76, -12, .3], [78, 22, 1.2], [80, 4, 0], [-88, 70, 1], [-118, 95, .3], [-95, 100, 2], [128, 82, .5], [2, 47, .7]]) { place(hay(), x, z, r); addCircle(x, z, .9, 1.6); }
  // lamps and bunting
  for (const [x, z] of [[8, 9], [-9, 8], [-8, -8], [7, -20], [6, 30], [-30, 14], [-24, -14]]) { place(mesh([part(cyl(.07, .1, 2.8, 6), '#4a4038', [0, 1.4, 0]), part(cone(.32, .3, 6), '#4a4038', [0, 3.15, 0])]), x, z); const l = new THREE.Mesh(ball(.2, 0), glowMat); place(l, x, z, 0, 2.9); addCircle(x, z, .15, 3); }
  // windmill
  const mx = -105, mz = 80; place(mesh([part(cyl(2.4, 3.5, 9, 10), '#f1e3c4', [0, 4.5, 0]), part(cone(2.9, 2.6, 10), '#b5523c', [0, 10.2, 0]), part(box(1.4, 2.3, .4), '#7b4f2f', [0, 1.2, 3.25]), part(cyl(3.6, 3.7, .8, 10), '#8f8c84', [0, .3, 0]), part(box(.9, .9, .3), '#5d3d28', [0, 5.4, 2.85])]), mx, mz, 1.9); addCircle(mx, mz, 3.7, 11);
  const sp = [part(cyl(.3, .3, .8, 8), '#5d3d28', [0, 0, 0], [Math.PI / 2, 0, 0])]; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; sp.push(part(box(.18, 5.6, .14), '#5d3d28', [Math.sin(a) * 2.8, Math.cos(a) * 2.8, 0], [0, 0, -a]), part(box(1.1, 4.4, .05), '#fbf4e4', [Math.sin(a) * 3.2 + Math.cos(a) * .6, Math.cos(a) * 3.2 - Math.sin(a) * .6, 0], [0, 0, -a])); }
  sails.add(mesh(sp)); sails.position.set(mx + Math.sin(1.9) * 3.3, heightAt(mx, mz) + 8.6, mz + Math.cos(1.9) * 3.3); sails.rotation.order = 'YXZ'; sails.rotation.y = 1.9; scene.add(sails);
  // pasture fence ring
  const pf = []; for (let i = 0; i < 26; i++) { if (i > 13 && i < 18) continue; const a = i / 26 * TAU, x = Math.cos(a) * 36, z = Math.sin(a) * 36, y = heightAt(115 + x, 100 + z) - 9; pf.push(part(box(.2, 1.3, .2), '#8a6038', [x, y + .6, z]), part(box(.1, .14, 5), '#a87747', [x, y + .85, z], [0, -a, 0])); } place(mesh(pf), 115, 100).position.y = 9;
  // ruins: broken colonnade and arches
  const ru = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = Math.cos(a) * 19, z = Math.sin(a) * 19, hh = [6, 3.2, 5, 1.6, 6, 4.2, 2.2, 6, 3.6, 5.4, 2, 4.6][i]; ru.push(part(box(1.9, .5, 1.9), '#8b9089', [x, .2, z]), part(cyl(.65, .75, hh, 8), '#b3b6a9', [x, hh / 2 + .3, z], [0, 0, i % 3 * .03])); if (hh > 5) ru.push(part(box(2, .6, 2), '#9da295', [x, hh + .5, z])); addCircle(-155 + x, -55 + z, .95, hh); }
  ru.push(part(box(7, .4, 7), '#9da295', [0, .1, 0], [0, .4, 0]), part(box(4.4, .4, 4.4), '#b3b6a9', [0, .45, 0], [0, .4, 0]), part(cyl(.6, .75, 5, 8), '#b3b6a9', [9, .7, -6], [Math.PI / 2, 0, 1])); place(mesh(ru), -155, -55);
  const orb = new THREE.Mesh(ball(.7), new THREE.MeshBasicMaterial({ color: '#8ff0e0' })); place(orb, -155, -55, 0, 2.6);
  // quarry blocks and crane
  for (const [x, z, s, r] of [[92, -104, 2, .3], [121, -108, 2.6, 1], [84, -126, 2.2, .8], [122, -134, 1.8, .2], [108, -143, 2.4, .6]]) { place(mesh([part(box(s, s, s), '#b9b5a8', [0, s / 2 - .1, 0]), part(box(s * .7, s * .6, s * .7), '#cac6b8', [s * .2, s * 1.2, 0], [0, .3, 0])]), x, z, r); addCircle(x, z, s * .72, s * 1.4); }
  // bay: pier and hut
  const pr = []; for (let i = 0; i < 16; i++) pr.push(part(box(2.4, .14, .9), i % 2 ? '#a87747' : '#94613a', [0, 0, i])); for (let i = 0; i < 16; i += 5) for (const s of [-1, 1]) pr.push(part(cyl(.13, .13, 5, 6), '#5d3d28', [s * 1.2, -1.6, i])); const pier = mesh(pr); pier.position.set(-38, 1.1, 178); scene.add(pier); house(-44, 160, 2.6, 5, 4, '#4f7f8c', '#c9b48c');
  place(mesh([part(cyl(.9, .5, .7, 8), '#7b4f2f', [0, .3, 0], [0, 0, 0], [1, 1, 2.6]), part(box(1.2, .1, .4), '#c08a55', [0, .55, 0])]), -30, 176, .4, -.1);
  // peak: standing ice
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .3, x = -130 + Math.cos(a) * 31, z = -225 + Math.sin(a) * 31, s = 1.4 + srand() * 1.6; if (grid(ROAD, x, z) < 7) continue; place(mesh([part(cone(1, 4, 5), '#a9e3f2', [0, 1.7, 0], [.1, 0, .12]), part(cone(.6, 2.4, 5), '#d5f4fa', [.9, .9, .2], [0, 0, -.35])]), x, z, a).scale.setScalar(s); addCircle(x, z, s, s * 3); }
  // caldera: lava pools and basalt
  const lg = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
  for (const [x, z, r] of [[198, -206, 5], [234, -204, 6], [229, -172, 4.5], [199, -178, 3.6], [216, -214, 3.4]]) { const l = new THREE.Mesh(lg, lavaMat); l.scale.setScalar(r); l.position.set(x, 42.16, z); scene.add(l); const rim = new THREE.Mesh(new THREE.TorusGeometry(r, .35, 5, 20).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#2a2027' })); rim.position.set(x, 42.1, z); scene.add(rim); lava.push([x, z, r]); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = 215 + Math.cos(a) * 33, z = -190 + Math.sin(a) * 33; if (grid(ROAD, x, z) < 7) continue; const p = []; for (let k = 0; k < 4; k++) p.push(part(cyl(.6, .65, 3 + k * 1.1, 6), k % 2 ? '#3a2f37' : '#2c232b', [k % 2 * 1.1, 1.4 + k * .4, (k >> 1) * 1.1])); place(mesh(p), x, z, a); addCircle(x, z, 1.4, 5); }
})();
