'use strict';
// Interiors: generated caves and the player's cottage. They sit far east of the island (x > 1000).
const CC = 1.2; // cave grid cell, metres
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rooms = {};
const caveRec = id => S.caves[id] || (S.caves[id] = { day: 0, times: 0, small: {} });
const REFILL = 3; // days until a cave's chests fill up again
const chestFull = id => { const r = caveRec(id); return !r.times || S.day - r.day >= REFILL; };
const smallFull = (id, k) => { const d = caveRec(id).small[k]; return d === undefined || S.day - d >= REFILL; };

function buildCave(c, index) {
  const R = rng(c.seed), nodes = [{ x: 2000 + index * 700, z: 0, r: 5 }], segs = [];
  const clear = (x, z, skip) => Math.min(99, ...nodes.filter((_, k) => k !== skip).map(n => Math.hypot(n.x - x, n.z - z) - n.r));
  const grow = (from, r, turn, tries = 40) => { const p = nodes[from]; let best = null, score = -1e9; for (let t = 0; t < tries; t++) { const a = (p.a || 0) + (R() - .5) * turn, L = p.r + r * .85 + 6 + R() * 7, x = p.x + Math.sin(a) * L, z = p.z + Math.cos(a) * L, s = Math.min(clear(x, z, from) - r, 8) + R(); if (s > score) { score = s; best = { x, z, r, a, s }; } } return best; };
  for (let k = 1; k <= c.n; k++) { nodes.push(grow(k - 1, k === c.n ? 12 : R() < .5 ? 6 + R() * 3 : 3.8, 2.5)); segs.push([k - 1, k]); }
  const last = nodes[c.n], nooks = [];
  for (const k of [2, Math.ceil(c.n / 3) + 1, Math.ceil(c.n * .62) + 1, c.n - 1]) { const b = grow(k, 4.3, TAU, 60); if (b.s > 3) { nodes.push(b); segs.push([k, nodes.length - 1]); nooks.push(b); b.from = k; } }
  const x0 = Math.min(...nodes.map(n => n.x - n.r)) - 5, z0 = Math.min(...nodes.map(n => n.z - n.r)) - 5, W = Math.ceil((Math.max(...nodes.map(n => n.x + n.r)) + 5 - x0) / CC) + 1, Q = Math.ceil((Math.max(...nodes.map(n => n.z + n.r)) + 5 - z0) / CC) + 1;
  const D = new Float32Array(W * Q), F = new Float32Array(W * Q), C = new Float32Array(W * Q);
  for (let j = 0, q = 0; j < Q; j++) for (let i = 0; i < W; i++, q++) { // D: how far inside the rock wall a point is
    const x = x0 + i * CC, z = z0 + j * CC; let d = -9; for (const n of nodes) d = Math.max(d, n.r - Math.hypot(x - n.x, z - n.z));
    for (const [a, b] of segs) { const p = nodes[a], n = nodes[b], vx = n.x - p.x, vz = n.z - p.z, t = clamp(((x - p.x) * vx + (z - p.z) * vz) / (vx * vx + vz * vz)); d = Math.max(d, 3.3 - Math.hypot(x - p.x - vx * t, z - p.z - vz * t)); }
    d += (fbm(x * .22, z * .22, 3) - .5) * 1.8; D[q] = d; F[q] = 4 + (vnoise(x * .07, z * .07) - .5) * 2 + (vnoise(x * .4, z * .4) - .5) * .3 + smooth(1.3, 0, d) * .5; C[q] = F[q] + 2.7 * Math.sqrt(Math.max(0, d)) * (.85 + .35 * vnoise(x * .3 + 9, z * .3));
  }
  const at = (A, x, z) => { const fx = clamp((x - x0) / CC, 0, W - 1.001), fz = clamp((z - z0) / CC, 0, Q - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, q = j * W + i; return lerp(lerp(A[q], A[q + 1], u), lerp(A[q + W], A[q + W + 1], u), v); };
  const deep = (x, z) => at(D, x, z), floor = (x, z) => at(F, x, z), ceil = (x, z) => at(C, x, z);
  const room = { kind: 'cave', id: c.id, d: c, name: c.name, sub: c.sub, floor, ceil, deep, group: new THREE.Group(), lights: [], chests: [], fog: '#0b0f16', tint: '#a9bcdc', hemi: .68, far: 62, nodes, x0, z0, W, Q };
  room.blocked = (x, y, z, m = .3) => deep(x, z) < m || y > ceil(x, z) - m * .8;
  room.push = (p, rad) => { for (let k = 0; k < 4; k++) { const d = deep(p.x, p.z), m = rad + .45; if (d >= m) return; const e = .7, gx = deep(p.x + e, p.z) - deep(p.x - e, p.z), gz = deep(p.x, p.z + e) - deep(p.x, p.z - e), g = Math.hypot(gx, gz) || 1, s = Math.min(m - d, .7); p.x += gx / g * s; p.z += gz / g * s; } };
  const was = inside; inside = room; // colliders below read the cave floor
  // rock shell
  const idx = []; for (let j = 0; j < Q - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, d = a + W, e = d + 1; if (Math.max(D[a], D[b], D[d], D[e]) > 0) idx.push(a, d, b, b, d, e); }
  const rock = new THREE.Color(c.rock), dirt = new THREE.Color(c.floor), col = new THREE.Color(), shell = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  for (const [A, top] of [[F, 0], [C, 1]]) { const p = new Float32Array(W * Q * 3), k = new Float32Array(W * Q * 3); for (let j = 0, q = 0; j < Q; j++) for (let i = 0; i < W; i++, q++) { p.set([x0 + i * CC, A[q], z0 + j * CC], q * 3); col.copy(top ? rock : dirt).lerp(rock, top ? 0 : smooth(1.6, .3, D[q])).multiplyScalar(.75 + .5 * vnoise(i * .7, j * .7 + top * 50)); k.set([col.r, col.g, col.b], q * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(k, 3)); g.setIndex(idx); g.computeBoundingSphere(); room.group.add(new THREE.Mesh(g, shell)); }
  // stone teeth, crystals, mushrooms
  const deco = [], glow = [], free = (x, z, m) => nodes.every((n, k) => (k && k !== c.n) || Math.hypot(n.x - x, n.z - z) > m); let teeth = 0, caps = 0;
  for (let t = 0; t < 9000; t++) {
    const x = x0 + R() * W * CC, z = z0 + R() * Q * CC, d = deep(x, z); if (d < .35) continue; const y = floor(x, z), s = .6 + R() * .9, r = R();
    if (d < 1.5 && d > .5 && r < .3 && free(x, z, 4) && room.lights.every(l => Math.hypot(l.x - x, l.z - z) > 12)) { for (let k = 0; k < 5; k++) glow.push(part(cone(.16 + R() * .16, 1 + R() * 1.1, 5), k % 2 ? c.glow : '#ffffff', [x + (R() - .5) * .9, y + .35, z + (R() - .5) * .9], [(R() - .5) * .9, 0, (R() - .5) * .9])); addCircle(x, z, .5, 1.4); room.lights.push({ x, y: y + 1.6, z, color: c.glow, i: 15 }); }
    else if (d < 1.2 && teeth < 110 && r < .5 && free(x, z, 4)) { deco.push(part(cone(.34 * s, 1.7 * s, 6), c.rock, [x, y + .7 * s, z], [(R() - .5) * .15, 0, (R() - .5) * .15])); addCircle(x, z, .3 * s, 1.5 * s); teeth++; }
    else if (d > 1.8 && r > .955) { const h = 1 + R() * 1.4, cy = ceil(x, z); if (cy - h - y > 2.9) deco.push(part(cone(.28 * s, h, 6), c.rock, [x, cy - h * .42, z], [Math.PI, 0, 0])); }
    else if (d < 1.6 && caps < 70 && r > .5 && r < .56) { deco.push(part(cyl(.05, .08, .3, 6), '#efe6d2', [x, y + .12, z])); glow.push(part(ball(.17), c.glow, [x, y + .3, z], [0, 0, 0], [1, .5, 1])); caps++; }
  }
  // way out, in the wall behind the first chamber
  const n1 = nodes[1], a0 = Math.atan2(nodes[0].x - n1.x, nodes[0].z - n1.z); let ex = nodes[0].x, ez = nodes[0].z; while (deep(ex, ez) > 1) { ex += Math.sin(a0) * .2; ez += Math.cos(a0) * .2; }
  const door = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: '#e6f6ff', fog: false })); door.scale.set(1.15, 1.7, 1); door.position.set(ex, floor(ex, ez) + 1.15, ez); door.rotation.y = a0 + Math.PI; room.group.add(door); room.lights.push({ x: ex - Math.sin(a0), y: door.position.y + .6, z: ez - Math.cos(a0), color: '#dff2ff', i: 22 });
  room.door = { x: ex, y: floor(ex, ez) + 2.4, z: ez }; room.start = { x: ex - Math.sin(a0) * 4.2, z: ez - Math.cos(a0) * 4.2, yaw: a0 }; // the camera looks toward the first tunnel
  uses.push({ x: ex, z: ez, r: 2.6, t: 'Leave the cave', on: () => inside === room, f: () => leaveRoom() });
  // the great chest at the far end, small ones in the side nooks
  const chest = (n, from, s, k) => { const a = Math.atan2(from.x - n.x, from.z - n.z), big = k < 0; let x = n.x, z = n.z; if (big) for (let i = 0; i < 24 && deep(x, z) > 3.4; i++) { x -= Math.sin(a) * .3; z -= Math.cos(a) * .3; } const g = makeChest(), y = floor(x, z); g.scale.setScalar(s); g.position.set(x, y + (big ? .3 : 0), z); g.rotation.y = a; room.group.add(g); if (big) { deco.push(part(cyl(2.3, 2.6, .5, 10), c.rock, [x, y + .05, z])); room.lights.push({ x: x + Math.sin(a) * 1.5, y: y + 3, z: z + Math.cos(a) * 1.5, color: '#ffd257', i: 26 }); } addCircle(x, z, big ? 1.5 : .6, big ? 2 : .9); const full = () => big ? chestFull(c.id) : smallFull(c.id, k), e = { g, x, y, z, big, full, open: full() ? 0 : 1 }; room.chests.push(e); uses.push({ x, z, r: big ? 3.6 : 2.2, t: big ? 'Open the great chest' : 'Open the chest', on: () => inside === room && full(), f: () => lootCave(c, e, k) }); };
  chest(last, nodes[c.n - 1], 2.1, -1); nooks.forEach((b, k) => chest(b, nodes[b.from], .95, k));
  if (deco.length) room.group.add(mesh(deco, MAT, false)); if (glow.length) room.group.add(new THREE.Mesh(merge(glow), new THREE.MeshBasicMaterial({ vertexColors: true })));
  // hand-drawn style map that fills in as you walk
  const full = document.createElement('canvas'), seen = document.createElement('canvas'); full.width = seen.width = W; full.height = seen.height = Q; const x = full.getContext('2d'); x.fillStyle = c.floor; for (let j = 0, q = 0; j < Q; j++) for (let i = 0; i < W; i++, q++) if (D[q] > .4) x.fillRect(i, j, 1, 1);
  room.seen = seen; room.reveal = (px, pz) => { const s = seen.getContext('2d'); s.save(); s.beginPath(); s.arc((px - x0) / CC, (pz - z0) / CC, 11, 0, TAU); s.clip(); s.drawImage(full, 0, 0); s.restore(); };
  room.fill = () => { // monsters are back each time you come in
    const spots = nodes.slice(2, c.n); let k = 0; for (const [type, n] of c.foes) for (let i = 0; i < n; i++) { const s = spots[k++ % spots.length]; for (let t = 0; t < 12; t++) { const x = s.x + rand(-s.r, s.r) * .7, z = s.z + rand(-s.r, s.r) * .7; if (deep(x, z) < 1.3) continue; const f = new Foe(type, x, z, { home: { x: s.x, z: s.z }, extra: true }); if (type === 'bat') f.pos.y += 2.5; break; } }
    if (chestFull(c.id)) new Foe(c.guard[0], last.x, last.z, { home: { x: last.x, z: last.z }, extra: true, big: c.guard[1] });
  };
  inside = was; room.group.visible = false; scene.add(room.group); return room;
}
function lootCave(c, e, k) {
  if (e.big && foes.some(f => f.guard && f.alive)) { UI.toast('The guardian still watches over it.'); Snd.p('no'); return; }
  const r = caveRec(c.id), at = new V3(e.x, e.y + 1.2, e.z); Snd.p('open');
  if (!e.big) { r.small[k] = S.day; spill(at, 15 + Math.round(c.pay / 12), 1, 1); save(); return; }
  const first = !r.times; r.times++; r.day = S.day; const pay = first ? c.pay : Math.round(c.pay / 2), kinds = ['fire', 'ice', 'bomb']; for (const a of kinds) S.ammo[a] += a === 'bomb' ? 3 : 6; S.potions.great++; spill(at, pay, 2); let gift = ''; if (first && S.maxHp < 24) { S.maxHp += 2; S.hp = S.maxHp; S.gifts++; gift = ' and a heart vessel'; }
  Snd.p('fanfare'); FX.burst(at, 80, ['#ffd257', '#fff3b8', c.glow], 8, .3, 1.8, 4); UI.place('Great chest', c.name); UI.toast(`${pay} coins, a great healing potion, 15 special arrows${gift}.`, 8000); UI.refresh(); save();
}

function buildHome() {
  const X = 1500, w = 4.8, d = 4.2, h = 3.7, room = { kind: 'home', id: 'home', name: 'Your cottage', sub: 'Home, sweet home', floor: () => 4, ceil: () => 4 + h, group: new THREE.Group(), lights: [], chests: [], fog: '#2a1c12', tint: '#ffe6c4', hemi: 1.75, far: 200 };
  room.blocked = (x, y, z, m = .3) => Math.abs(x - X) > w - m || Math.abs(z) > d - m || y > 4 + h - m; room.push = (p, r) => { p.x = clamp(p.x, X - w + r + .1, X + w - r - .1); p.z = clamp(p.z, -d + r + .1, d - r - .1); };
  const was = inside; inside = room; const p = [], B = (sz, c, q, r) => p.push(part(box(...sz), c, [X + q[0], 4 + q[1], q[2]], r)), wall = '#efdfbd', wood = '#7b4f2f', dark = '#5d3d28';
  for (let i = 0; i < 12; i++) B([.78, .1, d * 2], i % 2 ? '#a87747' : '#9c6c3f', [-w + .4 + i * .8, -.05, 0]); B([w * 2, .1, d * 2], '#d9c49a', [0, h + .05, 0]); for (let i = 0; i < 4; i++) B([.22, .24, d * 2], dark, [-3.6 + i * 2.4, h - .1, 0]);
  for (const s of [-1, 1]) { B([.2, h, d * 2], wall, [s * (w + .1), h / 2, 0]); B([w * 2, h, .2], wall, [0, h / 2, s * (d + .1)]); B([.06, .9, d * 2], wood, [s * (w - .02), .45, 0]); B([w * 2, .9, .06], wood, [0, .45, s * (d - .02)]); }
  // bed
  B([1.7, .4, 2.7], wood, [-3.75, .25, -2.7]); B([1.55, .28, 2.5], '#f7efdc', [-3.75, .56, -2.7]); B([1.62, .16, 1.75], '#2c8c8a', [-3.75, .72, -2.35]); B([1.62, .06, .3], '#f7efdc', [-3.75, .8, -3.1]); B([1.1, .2, .5], '#ffffff', [-3.75, .78, -3.65]); B([1.8, 1.3, .14], wood, [-3.75, .65, -4.1]); addBox(X - 3.75, -2.7, .9, 1.4, 0, 1);
  // hearth
  B([.9, 2.1, 2.2], '#8f8c84', [w - .4, 1.05, -.8]); B([.7, 1.8, 1.4], '#a09c92', [w - .3, 2.9, -.8]); B([.1, 1.1, 1.3], '#241a18', [w - .87, .65, -.8]); B([1.05, .16, 2.5], dark, [w - .45, 2.15, -.8]); p.push(part(cyl(.1, .1, .9, 6), wood, [X + w - 1, 4.2, -.8], [Math.PI / 2, 0, .2]), part(cyl(.1, .1, .9, 6), '#5a3320', [X + w - .95, 4.32, -.75], [Math.PI / 2, 0, -.3])); p.push(part(ball(.3, 2), '#3a3f45', [X + w - 1.02, 4.95, -.8], [0, 0, 0], [1, .85, 1]), part(cyl(.29, .29, .06, 12), '#565d64', [X + w - 1.02, 5.13, -.8]), part(cyl(.03, .03, .8, 5), '#565d64', [X + w - 1.02, 5.5, -.8])); addBox(X + w - .5, -.8, .65, 1.2, 0, 3);
  // table, stools, wardrobe with mirror, rug, trophy shelf, door
  B([1.7, .12, 1.1], '#a87747', [2.4, .85, 2.4]); for (const [a, b] of [[-.7, -.4], [.7, -.4], [-.7, .4], [.7, .4]]) B([.12, .8, .12], wood, [2.4 + a, .4, 2.4 + b]); p.push(part(cyl(.28, .24, .45, 8), wood, [X + 1.1, 4.22, 2.4]), part(cyl(.28, .24, .45, 8), wood, [X + 3.7, 4.22, 2.5]), part(ball(.12), '#e8505b', [X + 2.3, 5.02, 2.3]), part(ball(.12), '#8fbf4a', [X + 2.55, 5.02, 2.45]), part(cyl(.1, .08, .24, 8), '#4f7f8c', [X + 1.95, 5.02, 2.55])); addBox(X + 2.4, 2.4, .95, .65, 0, .9);
  B([1.7, 2.5, .6], wood, [.6, 1.25, -3.85]); B([.72, 2.1, .06], '#bfe4ee', [.2, 1.3, -3.52]); B([.72, 2.1, .06], '#94613a', [1, 1.3, -3.52]); p.push(part(ball(.05), '#ffd257', [X + .72, 5.3, -3.46])); addBox(X + .6, -3.85, .9, .4, 0, 2.5);
  p.push(part(cyl(1.5, 1.5, .04, 20), '#c0503f', [X, 4.02, -.4]), part(cyl(1.15, 1.15, .05, 20), '#f0dfb4', [X, 4.025, -.4]), part(cyl(.8, .8, .06, 20), '#2c8c8a', [X, 4.03, -.4])); B([.35, .1, 2.6], dark, [-w + .2, 1.75, 1.9]); B([1.4, 2.4, .12], wood, [0, 1.2, d - .06]); p.push(part(ball(.07), '#ffd257', [X + .5, 5.15, d - .16])); room.group.add(mesh(p));
  const pane = new THREE.MeshBasicMaterial({ color: '#c2e6ee', fog: false }); for (const [q, r] of [[[-1.6, 2, -d + .02], 0], [[3.2, 2.1, -d + .02], 0], [[-w + .02, 2.4, -.4], Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), pane); m.position.set(X + q[0], 4 + q[1], q[2]); m.rotation.y = r; room.group.add(m); const f = mesh([part(box(1.3, .1, .1), dark, [0, .6, .03]), part(box(1.3, .1, .16), dark, [0, -.6, .05]), part(box(.1, 1.2, .1), dark, [.6, 0, .03]), part(box(.1, 1.2, .1), dark, [-.6, 0, .03]), part(box(.05, 1.1, .05), dark, [0, 0, .03]), part(box(1.1, .05, .05), dark, [0, 0, .03])]); f.position.copy(m.position); f.rotation.y = r; room.group.add(f); }
  room.pane = pane; room.lights.push({ x: X + w - 1.5, y: 5.2, z: -.8, color: '#ff9a4a', i: 13, fire: [X + w - 1, 4.4, -.8] });
  // a small trophy for every hunt you finish
  room.trophies = QUESTS.map((q, i) => { const c = { gloop: '#5cc46a', hound: '#5a4f6e', bat: '#6a4c93', golem: '#53f0e0', mire: '#2f8f86', frost: '#a9cfe8', ember: '#c8402f', stinger: '#e8a03a', yeti: '#eef4f8', panther: '#443b5c' }[q.foe], m = mesh([part(cyl(.11, .13, .08, 8), '#ffd257', [0, .04, 0]), part(FOES[q.foe].dragon ? cone(.11, .34, 5) : ball(.12), c, [0, .22, 0])]); m.position.set(X - w + .22, 5.8, .72 + i * .265); room.group.add(m); return [q.id, m]; });
  uses.push({ x: X, z: d, r: 2.3, t: 'Go outside', on: () => inside === room, f: () => leaveRoom() }, { x: X - 3.75, z: -2.4, r: 2.5, t: 'Sleep', on: () => inside === room, f: talkBed }, { x: X + .3, z: -3.5, r: 1.9, t: 'Change your look', on: () => inside === room, f: () => Design.open() });
  uses.push({ x: X + w - 1.3, z: -.8, r: 2.1, t: 'Cook', on: () => inside === room, f: openCook });
  room.start = { x: X, z: .4, yaw: 0 }; inside = was; room.group.visible = false; scene.add(room.group); return room;
}
const getRoom = id => rooms[id] || (rooms[id] = id === 'home' ? buildHome() : buildCave(CAVES.find(c => c.id === id), CAVES.findIndex(c => c.id === id)));
const mouth = c => { const r = Math.atan2(-c.x, -c.z); return { x: c.x + Math.sin(r) * 3.4, z: c.z + Math.cos(r) * 3.4, r }; };
const homeDoor = () => ({ x: HOME.x + Math.sin(HOME.r) * 4.7, z: HOME.z + Math.cos(HOME.r) * 4.7, r: HOME.r });
function fade(fn) { setMode('fade'); $('fade').classList.add('on'); setTimeout(() => { setMode('play'); fn(); setTimeout(() => $('fade').classList.remove('on'), 120); }, calm ? 60 : 380); }
function setRoom(r) { // swap which world exists around the player
  for (const f of [...foes]) f.remove(); for (const c of camps) c.full = false; for (const s of shots.splice(0)) scene.remove(s.m); for (const h of hazards.splice(0)) scene.remove(h.m); for (const w of waves.splice(0)) scene.remove(w.m); for (const d of drops.splice(0)) { if (!d.heart) S.coins += d.val; scene.remove(d.m); }
  if (inside) inside.group.visible = false; inside = r; if (r) r.group.visible = true; sky.visible = sea.visible = grass.visible = !r; UI.refresh();
}
function putPlayer(x, z, yaw) { P.pos.set(x, heightAt(x, z), z); P.vel.set(0, 0, 0); P.ground = true; P.glide = P.swim = P.climb = false; P.draw = 0; P.roll = 0; cam.yaw = yaw; cam.pitch = -.08; cam.py = undefined; P.yaw = yaw + Math.PI; P.safe.copy(P.pos); }
function enterRoom(id, out) { if (P.ride) dismount(); fade(() => { const r = getRoom(id); setRoom(r); r.out = out; putPlayer(r.start.x, r.start.z, r.start.yaw); if (r.kind === 'cave') { S.caves[id] || caveRec(id); r.chests.forEach(c => { c.open = c.full() ? 0 : 1; }); r.fill(); P.lamp = true; } Snd.p('door'); UI.place(r.name, r.sub); save(); }); }
function leaveRoom() { const o = inside.out; fade(() => { const cave = inside.kind === 'cave'; setRoom(null); if (cave && !isNight()) P.lamp = false; putPlayer(o.x + Math.sin(o.r) * .8, o.z + Math.cos(o.r) * .8, o.r + Math.PI); lastPlace = 'x'; Snd.p('door'); save(); }); }
const outPos = () => inside ? inside.out : P.pos;
function talkBed() {
  const go = (t, morning) => () => { setMode('fade'); $('fade').classList.add('on'); Snd.p('sleep'); setTimeout(() => { if (morning) S.day++; S.tod = t; S.hp = S.maxHp; P.st = S.maxSt; P.tired = false; for (const r of Object.values(S.horses)) r.en = 100; UI.refresh(); setMode('play'); save(); $('fade').classList.remove('on'); UI.place(morning ? 'Good morning' : 'Good evening', morning ? `Day ${S.day}. Every heart restored.` : 'Every heart restored. Mind the dark.'); }, 1700); };
  Talk.say('Your bed', [isNight() ? 'It is dark out. Sleep until the sun is up?' : 'Clean sheets. Sleeping restores all your hearts.'], [{ t: 'Sleep until morning', f: go(.27, true) }, ...(isNight() ? [] : [{ t: 'Sleep until nightfall', f: go(.8, false) }]), { t: 'Stay up' }]);
}

// ---------- lights: headlamp and the nearest lantern, crystal or hearth ----------
const lamp = new THREE.SpotLight('#ffeccc', 0, 75, .64, .65, 1.25), glow = new THREE.PointLight('#fff', 0, 24, 1.3); scene.add(lamp, lamp.target, glow);
const LAMPS = [[8, 9], [-9, 8], [-8, -8], [7, -20], [6, 30], [-30, 14], [-24, -14]].map(([x, z]) => ({ x, y: heightAt(x, z) + 2.6, z, color: '#ffc765', i: 13 }));
let glowAt = null, glowK = 0; const lampDir = new V3();
function updateLights(rdt) {
  const on = P.lamp && trained() && mode !== 'title' && mode !== 'design' && !(inside && inside.kind === 'home'); lamp.intensity = damp(lamp.intensity, on ? 75 : 0, 10, rdt); U.uLI.value = lamp.intensity / 9;
  camF(lampDir); lamp.position.copy(P.pos).addScaledVector(lampDir, .35); lamp.position.y += 1.75 + P.lift; lamp.target.position.copy(lamp.position).addScaledVector(lampDir, 10); U.uLP.value.copy(lamp.position); U.uLD.value.copy(lampDir); if (P.band) P.band.visible = lamp.intensity > 1;
  let best = null, bd = 26; if (mode !== 'title') for (const l of inside ? inside.lights : U.uNight.value > .3 ? LAMPS : []) { const d = Math.hypot(l.x - P.pos.x, l.z - P.pos.z); if (d < bd - (l === glowAt ? 2 : 0)) { bd = d; best = l; } }
  if (best !== glowAt && glowK > .04) glowK = damp(glowK, 0, 9, rdt); else { glowAt = best; glowK = damp(glowK, best ? 1 : 0, 4, rdt); } glow.intensity = 0;
  if (glowAt) { glow.position.set(glowAt.x, glowAt.y, glowAt.z); glow.color.set(glowAt.color); glow.intensity = glowAt.i * glowK * (glowAt.fire ? .85 + Math.sin(now * 11) * .08 + Math.sin(now * 17) * .07 : 1); if (glowAt.fire && mode !== 'pause' && Math.random() < rdt * 26) FX.add(glowAt.fire[0] + rand(-.15, .15), glowAt.fire[1], glowAt.fire[2] + rand(-.35, .35), 0, rand(.6, 1.5), 0, pick(['#ffb13a', '#ff5a1f', '#ffd257']), .3, .55); }
  if (!inside) return;
  if (inside.pane) { inside.pane.color.copy(U.uHor.value).multiplyScalar(U.uNight.value > .5 ? 1.2 : 1); for (const [q, m] of inside.trophies) m.visible = S.quests[q]?.s === 3; }
  U.uHor.value.set(inside.fog); U.uFogC.value.copy(U.uHor.value); scene.fog.color.copy(U.uHor.value); scene.fog.near = U.uFogN.value = 10; scene.fog.far = U.uFogF.value = inside.far; sun.intensity = 0; hemi.intensity = inside.hemi; hemi.color.set(inside.tint);
  for (const c of inside.chests) { c.open = damp(c.open, c.full() ? 0 : 1, 6, rdt); c.g.lid.rotation.x = -1.9 * c.open; if (c.big && c.full() && Math.random() < rdt * 7) FX.add(c.x + rand(-1.6, 1.6), c.y + rand(.4, 2), c.z + rand(-1.6, 1.6), 0, .5, 0, '#ffe9a0', .14, 1.2); }
}
// ---------- cave mouths on the island ----------
for (const c of CAVES) {
  const m = mouth(c), p = [], g = new THREE.Group(); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; p.push(part(ball(1.15 + (i % 3) * .22, 0), i % 2 ? c.rock : '#8d8a80', [Math.cos(a) * 2.75, Math.sin(a) * 3.05 + .1, .1 + (i % 2) * .25], [i, i * 2, 0])); }
  p.push(part(ball(3.3, 1), c.rock, [0, 1, -2.5], [0, .4, 0], [1.15, 1.02, 1]), part(ball(1.6, 0), '#8d8a80', [3.4, .3, -1.8], [1, 0, 0]), part(ball(1.4, 0), c.rock, [-3.5, .2, -1.2], [0, 1, 0])); g.add(mesh(p));
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 22), new THREE.MeshBasicMaterial({ color: '#07090d' })); hole.scale.set(2.25, 2.75, 1); hole.position.set(0, .15, .75); g.add(hole, new THREE.Mesh(merge([[2.2, .2, 1.4], [-2.3, .15, 1.3], [2.6, .1, 1.7]].map(([x, y, z], i) => part(cone(.15, .8 + i * .2, 5), i % 2 ? '#fff' : c.glow, [x, y + .2, z], [0, 0, (i - 1) * .3]))), new THREE.MeshBasicMaterial({ vertexColors: true }))); place(g, c.x, c.z, m.r);
  const L = (x, z, r, h) => addCircle(c.x + x * Math.cos(m.r) + z * Math.sin(m.r), c.z - x * Math.sin(m.r) + z * Math.cos(m.r), r, h); L(0, -2.5, 3.2, 4.4); L(2.8, 0, 1.2, 3); L(-2.8, 0, 1.2, 3); L(0, 0, 1.2, 3); L(3.4, -1.8, 1.4, 1.6); L(-3.5, -1.2, 1.3, 1.4);
}
