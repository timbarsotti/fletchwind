'use strict';
const GOLDEN = '#ffd257';
// Models: every character is built from coloured primitives and faces +z.
const joint = (parent, x, y, z, order) => { const o = new THREE.Group(); o.position.set(x, y, z); if (order) o.rotation.order = order; parent.add(o); return o; };

function makeHuman(o = {}) {
  const c = { skin: '#f0c39a', hair: '#6b4226', tunic: '#3f7fa8', eye: '#1d2a33', gear: {}, trim: '#f0dfb4', pants: '#7a6248', boots: '#4b3425', ...o }, mat = toon(), g = new THREE.Group(), j = { g, mat };
  j.hips = joint(g, 0, .82, 0); j.torso = joint(j.hips, 0, 0, 0, 'YXZ'); j.head = joint(j.torso, 0, .62, 0, 'YXZ');
  const add = (to, parts) => to.add(mesh(parts, mat));
  const t = [part(cyl(.2, .3, .62, 9), c.tunic, [0, .3, 0], [0, 0, 0], [1, 1, .74]), part(cyl(.3, .4, .3, 9), c.tunic, [0, -.08, 0], [0, 0, 0], [1, 1, .8]), part(cyl(.285, .3, .09, 9), c.boots, [0, .06, 0], [0, 0, 0], [1, 1, .8]), part(cyl(.12, .2, .1, 8), c.trim, [0, .62, 0]), part(box(.09, .09, .05), '#ffd257', [0, .06, .24])];
  const B = { jerkin: ['#b9925c', 0], leather: ['#75462a', '#5a3320'], chain: ['#a3afb6', '#6f7b84'], scale: ['#2f8f86', '#e8b84a'] }[c.gear.body];
  const K = c.gear.coat, KC = { wool: '#8f3f46', parka: '#3f6f9a', linen: '#e6dcbc', robes: '#f2e6c8' }[K], slv = KC || c.tunic, cover = c.gear.head || (K && K !== 'wool');
  if (B) { t.push(part(cyl(.215, .312, .6, 9), B[0], [0, .29, 0], [0, 0, 0], [1.03, 1, .8]), part(cyl(.312, .36, .16, 9), B[0], [0, -.05, 0], [0, 0, 0], [1.03, 1, .84])); if (c.gear.body === 'scale') for (let i = 0; i < 9; i++) t.push(part(cone(.07, .15, 4), i % 2 ? '#e8b84a' : '#49b5a6', [(i % 3 - 1) * .11, .46 - Math.floor(i / 3) * .14, .2 + Math.floor(i / 3) * .025], [Math.PI - .15, 0, 0], [1, 1, .4])); }
  if (K === 'wool') t.push(part(cyl(.225, .322, .62, 12), KC, [0, .29, 0], [0, 0, 0], [1.05, 1, .84]), part(cyl(.322, .43, .5, 12), KC, [0, -.2, 0], [0, 0, 0], [1.05, 1, .86]), part(cyl(.17, .21, .11, 10), '#f0e2c8', [0, .6, 0]), part(box(.035, .7, .02), '#5f262c', [0, .1, .3], [-.13, 0, 0]), ...[0, 1, 2].map(i => part(ball(.026, 1), GOLDEN, [.05, .42 - i * .17, .235 + i * .03])));
  if (K === 'parka') { t.push(part(cyl(.25, .345, .62, 12), KC, [0, .29, 0], [0, 0, 0], [1.06, 1, .9]), part(cyl(.345, .42, .34, 12), KC, [0, -.13, 0], [0, 0, 0], [1.06, 1, .9]), part(box(.05, .72, .03), '#f4f0e6', [0, .12, .31], [-.12, 0, 0])); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; t.push(part(ball(.075, 1), '#f4f0e6', [Math.cos(a) * .43, -.3, Math.sin(a) * .37])); } }
  if (K === 'linen') t.push(part(cyl(.22, .325, .62, 12), KC, [0, .29, 0], [0, 0, 0], [1.05, 1, .84]), part(cyl(.325, .39, .26, 12), KC, [0, -.09, 0], [0, 0, 0], [1.05, 1, .86]), part(cyl(.327, .332, .1, 12), '#8fae5a', [0, .02, 0], [0, 0, 0], [1.07, 1, .88]), part(box(.09, .2, .02), c.skin, [0, .52, .185], [-.2, 0, 0]));
  if (K === 'robes') t.push(part(cyl(.225, .33, .62, 12), KC, [0, .29, 0], [0, 0, 0], [1.05, 1, .85]), part(cyl(.33, .5, .72, 12), KC, [0, -.3, 0], [0, 0, 0], [1.03, 1, .86]), part(cyl(.332, .34, .13, 12), '#c4553a', [0, .02, 0], [0, 0, 0], [1.07, 1, .89]), part(box(.1, .5, .02), '#c4553a', [.13, -.24, .36], [-.2, 0, 0]), part(cyl(.18, .24, .13, 10), '#e0cfa4', [0, .6, 0]));
  if (c.apron) t.push(part(box(.36, .6, .06), c.apron, [0, .12, .25], [-.12, 0, 0]));
  if (c.quiver) { t.push(part(cyl(.1, .08, .55, 8), '#8a4f2c', [-.1, .38, -.27], [.15, 0, -.45])); for (let i = 0; i < 4; i++) t.push(part(box(.035, .16, .035), i % 2 ? '#f7efdc' : '#e8505b', [.08 + i * .035 - .05, .72 + i * .01, -.3 + (i % 2) * .05], [.15, 0, -.45])); t.push(part(box(.07, .72, .02), '#8a4f2c', [0, .32, .205], [-.12, 0, .62])); }
  add(j.torso, t);
  const hd = [part(ball(.235, 2), c.skin, [0, .2, 0], [0, 0, 0], [1, 1.05, .98]), part(ball(.04), c.skin, [0, .18, .24]), part(ball(.05), c.skin, [.23, .19, 0]), part(ball(.05), c.skin, [-.23, .19, 0])];
  for (const s of [-1, 1]) hd.push(part(ball(.036), c.eye, [s * .085, .23, .212], [0, 0, 0], [1, 1.5, .5]), part(ball(.012), '#fff', [s * .085 + .012, .25, .232]), part(box(.085, .02, .02), c.brow || c.hair, [s * .087, .315, .215], [0, 0, -s * .12]));
  const helm = c.gear.head;
  if (!c.bald) hd.push(part(ball(.255, 2), c.hair, [0, .27, -.045], [0, 0, 0], [1.02, .9, .98]), part(ball(.12), c.hair, [.13, .39, .12], [0, 0, 0], [1.2, .6, .8]), part(ball(.1), c.hair, [-.08, .41, .14], [0, 0, 0], [1.4, .55, .8]));
  if (c.long) hd.push(part(ball(.2), c.hair, [0, .08, -.16], [0, 0, 0], [1.1, 1.5, .6])); if (c.bun && !cover) hd.push(part(ball(.13), c.hair, [0, .5, -.12]));
  if (c.tail) hd.push(part(ball(.09), c.hair, [0, .36, -.27]), part(ball(.1), c.hair, [0, .12, -.36], [.25, 0, 0], [.9, 2.6, .8]));
  if (c.braids) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) hd.push(part(ball(.062 - i * .006), c.hair, [s * .2, .1 - i * .09, .1 + i * .012]));
  if (c.curly) for (let i = 0; i < 16; i++) { const a = i * 2.4, y = i / 16; if (cover && y > .55) continue; hd.push(part(ball(.095), c.hair, [Math.cos(a) * .23 * (1 - y * .55), .24 + y * .27, Math.sin(a) * .2 * (1 - y * .5) - .08])); }
  if (c.mohawk && !cover) for (let i = 0; i < 6; i++) hd.push(part(box(.055, .2, .11), c.hair, [0, .54 - Math.abs(i - 2) * .035, .16 - i * .085], [-.2 - i * .12, 0, 0]));
  if (helm === 'cap') hd.push(part(ball(.272, 2), '#8a5a34', [0, .3, -.03], [0, 0, 0], [1.03, .84, 1.03]), part(cyl(.28, .285, .06, 12), '#5a3320', [0, .3, -.02]));
  if (helm === 'helm') hd.push(part(ball(.278, 2), '#a3afb6', [0, .3, -.03], [0, 0, 0], [1.03, .9, 1.03]), part(cyl(.288, .292, .07, 12), '#6f7b84', [0, .3, -.02]), part(box(.045, .17, .04), '#6f7b84', [0, .25, .255]), part(cone(.04, .12, 6), '#6f7b84', [0, .58, -.03]));
  if (helm === 'dragon') { hd.push(part(ball(.282, 2), '#2f8f86', [0, .3, -.03], [0, 0, 0], [1.03, .92, 1.05]), part(cyl(.29, .295, .07, 12), '#e8b84a', [0, .3, -.02])); for (const s of [-1, 1]) hd.push(part(cone(.055, .42, 6), '#e8b84a', [s * .2, .58, -.14], [-.7, 0, -s * .35])); }
  if (!helm && K === 'parka') { hd.push(part(ball(.31, 2), KC, [0, .235, -.115], [0, 0, 0], [1.02, 1.06, .76])); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; hd.push(part(ball(.062, 1), '#f4f0e6', [Math.cos(a) * .265, .215 + Math.sin(a) * .275, .075])); } }
  if (!helm && K === 'linen') hd.push(part(cyl(.43, .47, .035, 16), '#d9c07a', [0, .4, 0]), part(cyl(.2, .27, .19, 12), '#d9c07a', [0, .48, 0]), part(cyl(.265, .272, .05, 12), '#8fae5a', [0, .43, 0]));
  if (!helm && K === 'robes') hd.push(part(ball(.285, 2), KC, [0, .285, -.05], [0, 0, 0], [1.02, .9, 1]), part(new THREE.TorusGeometry(.265, .04, 7, 18), '#c4553a', [0, .33, -.02], [Math.PI / 2, 0, 0]), part(ball(.2, 1), KC, [0, .06, -.2], [.2, 0, 0], [1.25, 1.5, .45]));
  if (c.stubble) hd.push(part(ball(.15), c.hair, [0, .055, .1], [0, 0, 0], [1.05, .75, .8]));
  if (c.beard) hd.push(part(ball(.17), c.beard, [0, .06, .1], [0, 0, 0], [1.05, 1.35, .75]), part(box(.2, .05, .05), c.beard, [0, .145, .235]));
  if (c.hat === 'straw') hd.push(part(cyl(.5, .52, .04, 14), '#e8c766', [0, .4, 0]), part(cyl(.2, .26, .2, 10), '#e8c766', [0, .5, 0]), part(cyl(.262, .262, .05, 10), '#c0503f', [0, .44, 0]));
  if (c.hat === 'hood') hd.push(part(ball(.3, 2), c.tunic, [0, .25, -.07], [0, 0, 0], [1, 1.02, .95]), part(cone(.15, .34, 7), c.tunic, [0, .4, -.28], [-1.1, 0, 0]));
  if (c.hat === 'cap') hd.push(part(ball(.26, 1), c.trim, [0, .32, -.02], [0, 0, 0], [1.05, .75, 1.05]));
  if (c.hat === 'feather') hd.push(part(cyl(.18, .27, .16, 9), c.trim, [0, .44, -.02]), part(cyl(.36, .36, .03, 12), c.trim, [0, .37, 0]), part(box(.03, .38, .08), '#e8505b', [.2, .6, -.05], [-.4, 0, -.3]));
  add(j.head, hd);
  const feet = { sturdy: '#6b4a2f', strider: '#2f5f9a' }[c.gear.feet] || c.boots;
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const a = j['arm' + k] = joint(j.torso, s * .27, .54, 0, 'YXZ'); add(a, [part(ball(K === 'parka' ? .125 : .1), slv), part(cyl(K === 'parka' ? .108 : .088, K === 'robes' ? .1 : .072, .3, 8), slv, [0, -.15, 0]), ...(B && B[1] ? [part(ball(.135), B[1], [s * .02, .03, 0], [0, 0, 0], [1.05, .8, 1.15])] : [])]);
    const f = j['fore' + k] = joint(a, 0, -.3, 0); add(f, [part(cyl(.062, .055, .24, 7), c.skin, [0, -.12, 0]), part(cyl(.07, .07, .12, 7), c.boots, [0, -.1, 0]), part(ball(.068), c.skin, [0, -.27, 0])]);
    const l = j['leg' + k] = joint(j.hips, s * .13, -.02, 0); add(l, [part(cyl(.11, .09, .4, 7), c.pants, [0, -.2, 0])]);
    const n = j['shin' + k] = joint(l, 0, -.4, 0); add(n, [part(cyl(.095, .085, .34, 7), feet, [0, -.17, 0]), part(box(.15, .1, .28), feet, [0, -.35, .045]), ...(c.gear.feet ? [part(cyl(.105, .105, .07, 7), c.gear.feet === 'strider' ? '#ffd257' : '#3a2a20', [0, -.03, 0])] : [])]);
  }
  g.scale.setScalar(c.scale || 1); return j;
}
function walkPose(j, ph, amt, t = 0) { // shared walk and idle animation
  const s = Math.sin(ph) * amt, c = Math.cos(ph) * amt;
  j.legL.rotation.set(s * .85, 0, 0); j.legR.rotation.set(-s * .85, 0, 0); j.shinL.rotation.x = Math.max(0, -c) * 1.1; j.shinR.rotation.x = Math.max(0, c) * 1.1;
  j.armL.rotation.set(-s * .7, 0, .1); j.armR.rotation.set(s * .7, 0, -.1); j.foreL.rotation.x = j.foreR.rotation.x = -.18 - amt * .55;
  j.hips.position.y = .82 + Math.abs(Math.cos(ph)) * .05 * amt + Math.sin(t * 2) * .006; j.torso.rotation.set(amt * .14, 0, 0); j.head.rotation.set(0, 0, 0);
}

// Bow sits in the hand: limbs along z, belly toward -y (forward once the arm is raised).
function makeBow(color, tip = '#f7efdc', size = 1, spikes = false) {
  const g = new THREE.Group(), pts = [[0, .16, -.66], [0, .13, -.52], [0, -.02, -.28], [0, -.045, 0], [0, -.02, .28], [0, .13, .52], [0, .16, .66]].map(p => new V3(p[0], p[1] * size, p[2] * size));
  const parts = [part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .021 * size, 6), color), part(cyl(.032, .032, .17, 7), '#5b3a25', [0, -.04 * size, 0], [Math.PI / 2, 0, 0]), part(ball(.035), tip, [0, .16 * size, .66 * size]), part(ball(.035), tip, [0, .16 * size, -.66 * size])];
  if (spikes) for (const s of [-1, 1]) for (const k of [.24, .38, .5]) parts.push(part(cone(.03, .13, 5), tip, [0, -.06, s * k * size], [Math.PI + s * .3, 0, 0]));
  g.add(mesh(parts));
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, .16 * size, -.66 * size, 0, .16 * size, 0, 0, .16 * size, .66 * size], 3));
  const string = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: '#fdf7e6' })); string.frustumCulled = false; g.add(string);
  g.pull = d => { sg.attributes.position.setY(1, .16 * size + d * .46); sg.attributes.position.needsUpdate = true; }; return g;
}
const ARROW_TIP = { wood: '#cfd6d8', fire: '#ff6a2a', ice: '#7fe0ff', bomb: '#3a3340' };
const arrowGeo = {}, arrowMesh = kind => {
  if (!arrowGeo[kind]) { const c = ARROW_TIP[kind], p = [part(cyl(.014, .014, .8, 5), '#d9bd86', [0, 0, 0], [Math.PI / 2, 0, 0]), part(cone(.04, .13, 5), c, [0, 0, .45], [Math.PI / 2, 0, 0]), part(box(.004, .1, .16), kind === 'wood' ? '#e8505b' : c, [0, 0, -.33]), part(box(.1, .004, .16), kind === 'wood' ? '#f7efdc' : c, [0, 0, -.33])]; if (kind === 'bomb') p.push(part(ball(.095), c, [0, 0, .37]), part(ball(.03), '#ff6a2a', [0, .09, .37])); arrowGeo[kind] = merge(p); }
  return new THREE.Mesh(arrowGeo[kind], MAT);
};
const makeGlider = () => { const g = new THREE.Group(), l = []; for (const s of [-1, 1]) { l.push([0, .75, .55], [s * 1.15, .5, .35], [0, .7, -.6], [s * 1.15, .5, .35], [s * 1.0, .45, -.75], [0, .7, -.6], [s * 1.15, .5, .35], [s * 1.95, .05, -.05], [s * 1.0, .45, -.75]); } g.add(mesh([part(tris(l), '#e8505b'), part(box(2.2, .045, .045), '#8a6038', [0, .42, -.1]), part(box(.045, .5, .045), '#8a6038', [.32, .22, -.05]), part(box(.045, .5, .045), '#8a6038', [-.32, .22, -.05]), part(box(.5, .02, .5), '#ffd257', [0, .75, -.02], [0, Math.PI / 4, 0])], MAT2)); g.visible = false; return g; };

// Range targets
function makeTarget() {
  const g = new THREE.Group(), face = joint(g, 0, 1.55, 0), rings = ['#f7efdc', '#2f6f9f', '#e8505b', '#ffd257'].map((c, i) => part(cyl([.95, .72, .47, .22][i], [.95, .72, .47, .22][i], .05, 22), c, [0, 0, .1 + i * .012], [Math.PI / 2, 0, 0]));
  face.add(mesh([part(cyl(.98, .98, .2, 22), '#dcb653', [0, 0, 0], [Math.PI / 2, 0, 0]), ...rings])); g.add(mesh([part(box(.1, 2.5, .1), '#7b4f2f', [.5, .95, -.2], [-.1, 0, .16]), part(box(.1, 2.5, .1), '#7b4f2f', [-.5, .95, -.2], [-.1, 0, -.16]), part(box(.1, 2.3, .1), '#7b4f2f', [0, .9, -.65], [.4, 0, 0])]));
  g.face = face; return g;
}
function makeBogey(color) { // a stuffed straw bird on the wing
  const g = new THREE.Group(), w = [];
  g.add(mesh([part(ball(.42), '#e3bf62', [0, 0, 0], [0, 0, 0], [.85, .85, 1.35]), part(cyl(.37, .37, .1, 10), color, [0, 0, .1], [Math.PI / 2, 0, 0]), part(ball(.25), '#e3bf62', [0, .16, .58]), part(cone(.09, .3, 6), '#e8743b', [0, .13, .9], [Math.PI / 2, 0, 0]), part(ball(.05), '#1d2a33', [.17, .24, .7]), part(ball(.05), '#1d2a33', [-.17, .24, .7]), part(box(.42, .04, .5), color, [0, .08, -.7], [.2, 0, 0])]));
  for (const s of [-1, 1]) { const p = joint(g, s * .3, .08, 0); p.add(mesh([part(tris([[0, 0, .32], [s * 1.25, 0, .1], [0, 0, -.38], [s * 1.25, 0, .1], [s * 1.05, 0, -.34], [0, 0, -.38]]), color)], MAT2)); w.push(p); }
  g.wings = w; return g;
}
function makeChest() { const g = new THREE.Group(); g.add(mesh([part(box(1, .55, .65), '#8a4f2c', [0, .28, 0]), part(box(.12, .57, .67), '#ffd257', [-.36, .28, 0]), part(box(.12, .57, .67), '#ffd257', [.36, .28, 0])])); g.lid = joint(g, 0, .55, -.32); g.lid.add(mesh([part(cyl(.33, .33, 1, 10), '#a0603a', [0, 0, .32], [0, 0, Math.PI / 2]), part(box(.16, .2, .08), '#ffd257', [0, .02, .65])])); return g; }
function makeAnimal(kind) {
  const g = new THREE.Group(); g.legs = [];
  if (kind === 'sheep') { g.add(mesh([part(ball(.5), '#f6f1e6', [0, .72, 0], [0, 0, 0], [.95, .85, 1.25]), part(ball(.3), '#fffaf0', [0, .98, .3]), part(ball(.21), '#4a4048', [0, .85, .68], [0, 0, 0], [.85, 1, 1.2]), part(ball(.08), '#4a4048', [.22, .93, .6]), part(ball(.08), '#4a4048', [-.22, .93, .6])])); for (const [x, z] of [[.2, .3], [-.2, .3], [.2, -.3], [-.2, -.3]]) { const l = joint(g, x, .42, z); l.add(mesh([part(cyl(.05, .05, .42, 5), '#4a4048', [0, -.2, 0])])); g.legs.push(l); } }
  else { const c = pick(['#fbf4e4', '#c9793f', '#5b4a44']); g.add(mesh([part(ball(.2), c, [0, .32, 0], [0, 0, 0], [.85, .9, 1.2]), part(ball(.11), c, [0, .54, .17]), part(cone(.035, .1, 5), '#f2a33c', [0, .53, .3], [Math.PI / 2, 0, 0]), part(box(.03, .1, .12), '#e8505b', [0, .65, .16]), part(cone(.12, .26, 5), c, [0, .46, -.24], [-.7, 0, 0])])); for (const s of [-1, 1]) { const l = joint(g, s * .07, .2, 0); l.add(mesh([part(cyl(.015, .015, .2, 4), '#f2a33c', [0, -.1, 0])])); g.legs.push(l); } }
  return g;
}

// ---------- monsters: each returns {g, mat, parts:[{n,r,m}], ...joints} ----------
const eyes = (s, x, y, z, c = '#ffe14a') => [-1, 1].flatMap(k => [part(ball(s), c, [k * x, y, z]), part(ball(s * .5, 0), '#1a1420', [k * x, y, z + s * .72])]);
const MAKE = {
  gloop() {
    const mat = toon({ transparent: true, opacity: .93 }), g = new THREE.Group(), b = joint(g, 0, 0, 0), c = pick(['#5cc46a', '#4fb7b0', '#a5cf4b']);
    b.add(mesh([part(ball(.75, 2), c, [0, .6, 0], [0, 0, 0], [1.08, .85, 1.08]), part(ball(.25), '#dff7c4', [-.3, .98, .3]), ...eyes(.15, .27, .75, .62, '#fff'), part(box(.4, .07, .06), '#24483a', [0, .45, .76]), part(cone(.12, .4, 5), '#e9d8a6', [0, 1.28, 0], [.2, 0, .15])], mat)); return { g, mat, b, parts: [{ n: joint(g, 0, .65, 0), r: .82, m: 1 }] };
  },
  hound() {
    const mat = toon(), g = new THREE.Group(), b = joint(g, 0, .85, 0), F = '#5a4f6e', T = '#9ccf5a', legs = [];
    const p = [part(ball(.45), F, [0, 0, .3], [0, 0, 0], [.95, .95, 1.1]), part(ball(.38), F, [0, -.02, -.4], [0, 0, 0], [.85, .85, 1.25]), part(cone(.12, .9, 6), F, [0, .2, -1.05], [-2, 0, 0])]; for (let i = 0; i < 6; i++) p.push(part(cone(.09, .42, 5), T, [(i % 2 - .5) * .2, .42, .5 - i * .24], [-.4, 0, (i % 2 - .5) * -.7])); b.add(mesh(p, mat));
    const h = joint(b, 0, .25, .72); h.add(mesh([part(ball(.3), F, [0, .05, .05]), part(box(.28, .2, .42), '#776a8e', [0, -.05, .35]), part(ball(.07), '#1a1420', [0, .03, .57]), part(cone(.1, .35, 5), F, [.2, .35, -.05], [-.2, 0, -.25]), part(cone(.1, .35, 5), F, [-.2, .35, -.05], [-.2, 0, .25]), ...eyes(.065, .14, .13, .28, '#ff6a4a'), part(cone(.03, .13, 4), '#fff', [.1, -.19, .5], [Math.PI, 0, 0]), part(cone(.03, .13, 4), '#fff', [-.1, -.19, .5], [Math.PI, 0, 0])], mat));
    for (const [x, z] of [[.27, .45], [-.27, .45], [.24, -.6], [-.24, -.6]]) { const l = joint(b, x, -.15, z); l.add(mesh([part(cyl(.12, .07, .7, 6), F, [0, -.33, 0]), part(box(.17, .1, .26), '#40384f', [0, -.66, .05])], mat)); legs.push(l); }
    return { g, mat, b, h, legs, parts: [{ n: joint(h, 0, .05, .15), r: .42, m: 2 }, { n: joint(b, 0, 0, .1), r: .55, m: 1 }, { n: joint(b, 0, 0, -.55), r: .48, m: 1 }] };
  },
  bat() {
    const mat = toon({ side: THREE.DoubleSide }), g = new THREE.Group(), w = [], C = '#6a4c93', M = '#b04a78';
    g.add(mesh([part(ball(.42), C, [0, 0, 0], [0, 0, 0], [.95, 1, .95]), part(ball(.28), '#c9a6d8', [0, -.12, .2]), part(cone(.13, .42, 5), C, [.2, .48, 0], [0, 0, -.25]), part(cone(.13, .42, 5), C, [-.2, .48, 0], [0, 0, .25]), ...eyes(.1, .16, .1, .36), part(cone(.03, .12, 4), '#fff', [.07, -.1, .42], [Math.PI, 0, 0]), part(cone(.03, .12, 4), '#fff', [-.07, -.1, .42], [Math.PI, 0, 0])], mat));
    for (const s of [-1, 1]) { const p = joint(g, s * .32, .1, 0); p.add(mesh([part(tris([[0, .1, .2], [s * .85, .35, .15], [0, -.1, -.35], [s * .85, .35, .15], [s * .75, -.1, -.4], [0, -.1, -.35], [s * .85, .35, .15], [s * 1.6, .05, 0], [s * .75, -.1, -.4], [s * 1.6, .05, 0], [s * 1.35, -.2, -.4], [s * .75, -.1, -.4]]), M), part(cyl(.03, .04, .9, 5), C, [s * .42, .22, .17], [0, 0, s * -1.27])], mat)); w.push(p); }
    return { g, mat, w, parts: [{ n: joint(g, 0, .05, 0), r: .75, m: 1 }] };
  },
  golem() {
    const mat = toon(), glow = new THREE.MeshBasicMaterial({ color: '#53f0e0' }), g = new THREE.Group(), b = joint(g, 0, 2.6, 0), S = '#9a968a', D = '#7d796f', L = '#6fa04f';
    b.add(mesh([part(ball(1.55, 0), S, [0, .6, 0], [.3, .2, 0], [1.15, 1, .85]), part(ball(1, 0), D, [0, -.75, 0]), part(box(1.1, .8, .9), S, [0, 2.15, .3], [.1, 0, 0]), part(ball(.85, 0), L, [.2, 1.75, -.35], [0, 0, 0], [1.6, .4, 1]), ...eyes(.13, .27, 2.2, .78, '#53f0e0')], mat));
    const arms = [], legs = []; for (const s of [-1, 1]) { const a = joint(b, s * 1.75, 1.2, 0); a.add(mesh([part(ball(.62, 0), S), part(cyl(.32, .42, 1.3, 6), D, [0, -.8, 0]), part(ball(.75, 0), S, [0, -1.95, .1], [s, 0, .4], [1, 1.1, 1])], mat)); arms.push(a); const l = joint(g, s * .72, 1.9, 0); l.add(mesh([part(cyl(.42, .5, 1.2, 6), D, [0, -.55, 0]), part(box(1, .7, 1.25), S, [0, -1.5, .15])], mat)); legs.push(l); }
    const parts = [{ n: joint(b, 0, .5, 0), r: 1.5, m: .12 }, { n: joint(b, 0, 2.1, .2), r: .7, m: .25 }, { n: joint(arms[0], 0, -1.6, 0), r: .8, m: .1 }, { n: joint(arms[1], 0, -1.6, 0), r: .8, m: .1 }];
    for (const [z, y] of [[1.38, .55], [-1.32, .75]]) { const c = joint(b, 0, y, z); c.add(new THREE.Mesh(new THREE.OctahedronGeometry(.42), glow)); parts.unshift({ n: c, r: .55, m: 2.2, crit: 1 }); }
    return { g, mat, b, arms, legs, glow, parts };
  }
};
function makeDragon(c) { // c: {body, belly, wing, spike, eye, glow, scale}
  const mat = toon({ side: THREE.DoubleSide }), glow = new THREE.MeshBasicMaterial({ color: c.glow }), g = new THREE.Group(), b = joint(g, 0, 0, 0), J = { g, mat, b, neck: [], tail: [], wings: [], legs: [], parts: [] };
  const bp = [part(ball(1.25, 2), c.body, [0, 0, .5], [0, 0, 0], [1, 1, 1.45]), part(ball(1, 2), c.body, [0, -.05, -1.3], [0, 0, 0], [.95, .92, 1.4]), part(ball(1.1, 2), c.belly, [0, -.33, .5], [0, 0, 0], [.85, .85, 1.45]), part(ball(.85, 2), c.belly, [0, -.3, -1.2], [0, 0, 0], [.85, .85, 1.35])];
  for (let i = 0; i < 6; i++) bp.push(part(cone(.2, .75, 4), c.spike, [0, 1.25 - Math.abs(i - 2) * .06, 1.5 - i * .75], [-.5, 0, 0])); b.add(mesh(bp, mat));
  let at = joint(b, 0, .45, 1.9); for (let i = 0; i < 5; i++) { const r = .62 - i * .055; at.add(mesh([part(ball(r, 1), c.body, [0, 0, .3], [0, 0, 0], [1, 1, 1.35]), part(ball(r * .8, 1), c.belly, [0, -r * .32, .32], [0, 0, 0], [1, .9, 1.3]), part(cone(.13, .45, 4), c.spike, [0, r + .08, .2], [-.6, 0, 0])], mat)); J.neck.push(at); J.parts.push({ n: joint(at, 0, 0, .3), r: r + .1, m: 1 }); at = joint(at, 0, 0, .72); }
  const h = J.head = at, hp = [part(ball(.62, 2), c.body, [0, .08, .3], [0, 0, 0], [1, .85, 1.15]), part(box(.72, .36, 1.1), c.body, [0, .02, 1.1], [.08, 0, 0]), part(ball(.36), c.body, [0, .06, 1.6], [0, 0, 0], [1, .65, .8]), part(ball(.07, 0), '#1a1420', [.16, .2, 1.8]), part(ball(.07, 0), '#1a1420', [-.16, .2, 1.8]), ...eyes(.15, .47, .3, .62, c.eye)];
  for (const s of [-1, 1]) { hp.push(part(cone(.17, 1.4, 6), c.spike, [s * .36, .62, -.42], [-1.05, 0, s * -.25]), part(cone(.1, .7, 5), c.spike, [s * .62, .1, -.15], [-1.3, 0, s * -.7]), part(box(.3, .1, .4), c.body, [s * .42, .5, .6], [0, 0, s * .3])); for (let i = 0; i < 4; i++) hp.push(part(cone(.055, .22, 4), '#fff', [s * .28, -.22, .8 + i * .24], [Math.PI, 0, 0])); } h.add(mesh(hp, mat));
  J.jaw = joint(h, 0, -.16, .45); J.jaw.add(mesh([part(box(.6, .2, 1.15), c.belly, [0, -.1, .55]), part(cone(.05, .2, 4), '#fff', [.22, .08, 1]), part(cone(.05, .2, 4), '#fff', [-.22, .08, 1]), part(box(.3, .05, .8), '#d8455f', [0, .02, .5])], mat));
  J.throat = joint(h, 0, -.3, .25); J.orb = new THREE.Mesh(ball(.42, 2), glow); J.throat.add(J.orb);
  at = joint(b, 0, .1, -2.5); for (let i = 0; i < 9; i++) { const r = .62 - i * .058, p = [part(ball(r, 1), c.body, [0, 0, -.35], [0, 0, 0], [1, 1, 1.35]), part(cone(.12, .42, 4), c.spike, [0, r + .06, -.3], [-.6, 0, 0])]; if (i === 8) p.push(part(cone(.42, 1, 4), c.spike, [0, 0, -.95], [-Math.PI / 2, 0, 0], [1, 1, .3])); at.add(mesh(p, mat)); J.tail.push(at); at = joint(at, 0, 0, -.72); }
  for (const s of [-1, 1]) {
    const a = joint(b, s * .85, .75, .9); a.add(mesh([part(tris([[0, 0, .3], [s * 3.4, .1, .9], [0, 0, -2.4], [s * 3.4, .1, .9], [s * 3, 0, -2.6], [0, 0, -2.4]]), c.wing), part(cyl(.13, .2, 3.5, 6), c.body, [s * 1.7, .06, .6], [0, -s * .17, Math.PI / 2])], mat));
    const o = joint(a, s * 3.4, .1, .9); o.add(mesh([part(tris([[0, 0, 0], [s * 2.6, 0, -.3], [-s * .4, -.1, -3.5], [s * 2.6, 0, -.3], [s * 1.7, 0, -3.1], [-s * .4, -.1, -3.5], [s * 2.6, 0, -.3], [s * 4.4, 0, -1.7], [s * 1.7, 0, -3.1]]), c.wing), part(cyl(.05, .12, 4.7, 5), c.body, [s * 2.2, .04, -.85], [0, s * .37, Math.PI / 2]), part(cyl(.04, .07, 3.4, 5), c.body, [s * .85, .03, -1.55], [Math.PI / 2, 0, 0], [1, 1, 1]), part(cone(.12, .5, 5), c.spike, [0, .1, .3], [Math.PI / 2, 0, 0])], mat)); J.wings.push([a, o, s]);
    for (const z of [.9, -1.5]) { const l = joint(b, s * .8, -.6, z); l.add(mesh([part(cyl(.32, .2, 1, 6), c.body, [0, -.35, 0], [.3, 0, 0]), part(ball(.3), c.body, [0, -.95, .02], [0, 0, 0], [1, .6, 1.3]), ...[-1, 0, 1].map(k => part(cone(.07, .32, 4), c.spike, [k * .17, -1.02, .42], [Math.PI / 2, 0, 0]))], mat)); J.legs.push(l); }
  }
  J.parts.unshift({ n: J.throat, r: .62, m: 1.6, throat: 1 }, { n: joint(h, 0, .1, .7), r: .85, m: 1.8, crit: 1 }); J.parts.push({ n: joint(b, 0, 0, .6), r: 1.45, m: 1 }, { n: joint(b, 0, 0, -1.3), r: 1.2, m: 1 }, { n: J.tail[2], r: .7, m: .7 }, { n: J.tail[5], r: .55, m: .7 }, { n: joint(J.wings[0][0], -1.8, 0, -.7), r: 1.2, m: .5 }, { n: joint(J.wings[1][0], 1.8, 0, -.7), r: 1.2, m: .5 });
  g.scale.setScalar(c.scale); J.scale = c.scale; J.glow = glow; return J;
}

// ---------- horses and night creatures ----------
MAKE.bones = function () {
  const mat = toon(), g = new THREE.Group(), b = joint(g, 0, .85, 0), W = '#e6e0c8', D = '#b9b196', bow = Math.random() < .45;
  const t = [part(cyl(.04, .05, .62, 6), D, [0, .28, 0]), part(ball(.14), W, [0, 0, 0], [0, 0, 0], [1.3, .7, .9])]; for (let i = 0; i < 4; i++) t.push(part(new THREE.TorusGeometry(.19 - i * .018, .028, 4, 10), W, [0, .52 - i * .1, 0], [Math.PI / 2, 0, 0], [1, .75, 1])); t.push(part(box(.42, .06, .1), W, [0, .58, 0]), part(box(.4, .22, .03), '#7a2f3a', [0, -.12, .1])); b.add(mesh(t, mat));
  const h = joint(b, 0, .68, 0); h.add(mesh([part(ball(.21, 1), W, [0, .15, 0], [0, 0, 0], [.95, 1, 1]), part(box(.2, .1, .16), W, [0, -.01, .08]), part(ball(.06), '#241a24', [.08, .16, .17]), part(ball(.06), '#241a24', [-.08, .16, .17])], mat), new THREE.Mesh(merge([part(ball(.028), '#ff5a3a', [.08, .16, .22]), part(ball(.028), '#ff5a3a', [-.08, .16, .22])]), new THREE.MeshBasicMaterial({ vertexColors: true })));
  const arms = [], legs = []; for (const s of [1, -1]) { const a = joint(b, s * .24, .56, 0); a.add(mesh([part(cyl(.035, .03, .62, 5), W, [0, -.3, 0]), part(ball(.05), D, [0, -.3, 0]), part(ball(.055), W, [0, -.62, 0])], mat)); arms.push(a); const l = joint(g, s * .11, .82, 0); l.add(mesh([part(cyl(.04, .035, .78, 5), W, [0, -.38, 0]), part(ball(.055), D, [0, -.38, 0]), part(box(.1, .06, .22), W, [0, -.78, .05])], mat)); legs.push(l); }
  if (bow) { const w = makeBow('#6b4a35', '#b9b196', .9); w.position.y = -.62; arms[0].add(w); } else arms[1].add(mesh([part(box(.06, .06, .9), '#8c949a', [0, -.62, .45]), part(box(.24, .05, .06), '#6b4a35', [0, -.62, .06])], mat));
  return { g, mat, b, h, arms, legs, bow, parts: [{ n: joint(h, 0, .13, 0), r: .28, m: 1.9, crit: 1 }, { n: joint(b, 0, .28, 0), r: .36, m: 1 }, { n: joint(g, 0, .45, 0), r: .32, m: .8 }] };
};
MAKE.shade = function () {
  const mat = toon({ transparent: true, opacity: .82 }), g = new THREE.Group(), b = joint(g, 0, 0, 0), C = '#3b2f63';
  b.add(mesh([part(cone(.62, 1.7, 9), C, [0, .1, 0]), part(ball(.36, 1), C, [0, .85, 0], [0, 0, 0], [1, 1.1, 1]), part(ball(.27), '#120c22', [0, .84, .14]), part(cone(.14, .7, 6), '#54448a', [.5, .25, .15], [.4, 0, 2.4]), part(cone(.14, .7, 6), '#54448a', [-.5, .25, .15], [.4, 0, -2.4])], mat), new THREE.Mesh(merge([part(ball(.055), '#b9f2ff', [.1, .88, .37]), part(ball(.055), '#b9f2ff', [-.1, .88, .37])]), new THREE.MeshBasicMaterial({ vertexColors: true })));
  return { g, mat, b, parts: [{ n: joint(b, 0, .8, 0), r: .42, m: 1.7, crit: 1 }, { n: joint(b, 0, .05, 0), r: .6, m: 1 }] };
};
MAKE.skitter = function () {
  const mat = toon(), g = new THREE.Group(), b = joint(g, 0, .55, 0), C = '#4a3a52', legs = [];
  b.add(mesh([part(ball(.42, 1), C, [0, .1, -.4], [0, 0, 0], [1, .85, 1.15]), part(ball(.27), '#6a5376', [0, .02, .16]), part(ball(.13), '#d86a9a', [0, .38, -.45]), part(ball(.1), '#d86a9a', [.2, .28, -.62]), part(ball(.1), '#d86a9a', [-.2, .28, -.62]), part(cone(.045, .18, 4), '#f3e6cf', [.09, -.1, .4], [Math.PI - .4, 0, 0]), part(cone(.045, .18, 4), '#f3e6cf', [-.09, -.1, .4], [Math.PI - .4, 0, 0]), ...eyes(.055, .1, .1, .36, '#ffe14a'), ...eyes(.04, .2, .14, .28, '#ffe14a')], mat));
  for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, l = joint(b, s * .2, 0, .28 - (i >> 1) * .17); l.rotation.y = s * ((i >> 1) - 1.5) * .42; l.add(mesh([part(cyl(.035, .045, .62, 5), C, [s * .26, .17, 0], [0, 0, s * -1.05]), part(cyl(.018, .035, .85, 5), C, [s * .66, -.1, 0], [0, 0, s * .32])], mat)); legs.push(l); }
  return { g, mat, b, legs, parts: [{ n: joint(b, 0, .05, .16), r: .38, m: 1.5, crit: 1 }, { n: joint(b, 0, .1, -.4), r: .5, m: 1 }] };
};
