'use strict';
// Life on the island: the tailor's stall, apple trees, horses, night monsters, and the player's looks.

// ---------- tailor's stall and the cottage post ----------
(function () {
  const p = [part(box(4.4, 1, 1), '#94613a', [0, .5, 0]), part(box(4.6, .12, 1.2), '#c08a55', [0, 1.05, 0])]; for (const s of [-1, 1]) p.push(part(cyl(.08, .08, 3.2, 6), '#6b4a35', [s * 2.2, 1.6, .5]), part(cyl(.08, .08, 3.6, 6), '#6b4a35', [s * 2.2, 1.8, -2.2]));
  for (let i = 0; i < 6; i++) p.push(part(box(.8, .08, 3.4), i % 2 ? '#f7efdc' : '#d86a9a', [-2 + i * .8, 3.35, -.8], [.13, 0, 0])); ['#c4553a', '#2f86a8', '#ffd257', '#4f8f4a'].forEach((c, i) => p.push(part(cyl(.13, .13, .8, 8), c, [-1.6 + i * .3, 1.24, .1], [Math.PI / 2, 0, 0])));
  p.push(part(cyl(.05, .05, 1.2, 6), '#6b4a35', [1.4, 1.6, .1]), part(cyl(.2, .3, .62, 9), '#75462a', [1.4, 1.95, .1], [0, 0, 0], [1, 1, .74]), part(cyl(.3, .38, .25, 9), '#5a3320', [1.4, 1.55, .1], [0, 0, 0], [1, 1, .8]), part(ball(.2), '#a3afb6', [.6, 1.3, .1], [0, 0, 0], [1, .9, 1]));
  const r = Math.atan2(-17.2, -17.2); place(mesh(p), 17.2, 17.2, r); addBox(17.2, 17.2, 2.3, .6, r, 1.2);
  const d = homeDoor(), sx = d.x + Math.cos(d.r) * 2, sz = d.z - Math.sin(d.r) * 2; place(mesh([part(box(.12, 1.7, .12), '#6b4a35', [0, .85, 0]), part(box(1, .5, .08), '#c08a55', [0, 1.6, .06]), part(ball(.09), '#e8505b', [-.07, 1.64, .11]), part(ball(.09), '#e8505b', [.07, 1.64, .11]), part(cone(.13, .18, 8), '#e8505b', [0, 1.53, .11], [Math.PI, 0, 0], [1, 1, .6])]), sx, sz, d.r); addCircle(sx, sz, .15, 1.7);
})();

// ---------- apple trees ----------
const orchard = APPLES.map(([x, z], i) => {
  const g = new THREE.Group(), leaf = [[0, 3.5, 0, 1.5], [1, 3, .3, 1.05], [-.9, 3.1, -.4, 1.1], [.1, 3, -1, 1], [-.2, 2.9, 1, 1]]; g.add(mesh([part(cyl(.2, .32, 2.6, 7), '#7b4f2f', [0, 1.2, 0]), ...leaf.map(([a, b, c, r], k) => part(ball(r, 1), k % 2 ? '#5fa844' : '#4f9a3c', [a, b, c], [k, k, 0], [1, .85, 1]))]));
  const f = []; for (let k = 0; k < 11; k++) { const a = k * 2.4, l = leaf[k % 5]; f.push(part(ball(.15), '#e23b3b', [l[0] + Math.cos(a) * l[3] * .8, l[1] - l[3] * .45, l[2] + Math.sin(a) * l[3] * .8])); } g.fruit = mesh(f); g.add(g.fruit); place(g, x, z, i); addCircle(x, z, .4, 3); return { g, x, z, i };
});
const ripe = i => S.trees[i] === undefined || S.day > S.trees[i];
function pickApples(t) { S.trees[t.i] = S.day; S.apples += 3; Snd.p('munch'); FX.burst(_a.set(t.x, heightAt(t.x, t.z) + 2.8, t.z), 16, ['#5fa844', '#8fbf4a', '#e23b3b'], 3, .2, .9, 7); UI.pop(_a, '+3 apples', 'good'); tip('apple', Object.values(S.horses).some(h => h.tame) ? 'Horses love these. Press H next to yours to feed it.' : 'Wild horses love these. Walk up slowly and offer one.'); UI.refresh(); save(); }
const tip = (k, t) => { if (!S.tips[k]) { S.tips[k] = 1; UI.toast(t, 7500); } };

// ---------- horses ----------
const horseRec = id => S.horses[id] || (S.horses[id] = { trust: 0, tame: false, en: 100, x: null, z: null });
class Horse {
  constructor(d) { this.d = d; Object.assign(this, makeHorse(d.coat, d.mane, d.sock)); this.g.rotation.order = 'YXZ'; this.pos = this.g.position; scene.add(this.g); this.ph = rand(9); this.graze = 0; this.reset(); }
  get rec() { return horseRec(this.d.id); }
  reset() { const r = this.rec, x = r.x ?? this.d.x, z = r.z ?? this.d.z; this.pos.set(x, heightAt(x, z), z); this.hx = x; this.hz = z; this.yaw = rand(TAU); this.spd = this.vy = 0; this.air = false; this.t = rand(3); this.go = false; this.spook = 0; this.call = 0; this.tired = false; this.saddle.visible = !!r.tame; }
  far() { return Math.hypot(this.pos.x - P.pos.x, this.pos.z - P.pos.z); }
  step(dt) { // move along the current heading, refusing water, cliffs and walls
    const p = this.pos, sx = Math.sin(this.yaw), sz = Math.cos(this.yaw), h0 = heightAt(p.x, p.z), ahead = heightAt(p.x + sx * 1.3, p.z + sz * 1.3); if (!this.air && this.spd > 0 && (ahead < -.25 || (ahead - h0) / 1.3 > 1.15)) { this.spd = 0; this.stuck = true; }
    p.x += sx * this.spd * dt; p.z += sz * this.spd * dt; pushOut(p, .75); keepIn(p); const g = heightAt(p.x, p.z);
    if (!this.air) { if (g > p.y - .7) p.y = g; else { this.air = true; this.vy = 0; } } if (this.air) { this.vy -= 22 * dt; p.y += this.vy * dt; if (p.y <= g) { p.y = g; this.air = false; this.fell = -this.vy; this.vy = 0; } }
  }
  pose(dt) {
    const v = this.spd, was = this.ph, gal = clamp((v - 9) / 5), amt = clamp(v / 7, 0, 1); this.ph += dt * (v < .1 ? 0 : 2.5 + v * .85); const ph = this.ph;
    this.legs.forEach((l, i) => { const o = lerp([0, Math.PI, Math.PI, 0][i], [0, .5, Math.PI, Math.PI + .5][i], gal), s = Math.sin(ph + o); l.rotation.x = this.air ? (i < 2 ? -.7 : .7) : s * amt * lerp(.55, .8, gal); this.shins[i].rotation.x = this.air ? .8 : Math.max(0, Math.cos(ph + o)) * amt * 1.1; });
    this.bob = v > .1 && !this.air ? Math.abs(Math.sin(ph)) * .09 * amt : 0; this.b.position.y = this.bob; this.b.rotation.x = gal * Math.sin(ph + 1) * .06; this.neck.rotation.x = damp(this.neck.rotation.x, this.graze ? 1.5 : gal * .4 + Math.sin(ph) * .05 * amt + Math.sin(now * 1.3 + this.d.x) * .03, 5, dt); this.head.rotation.x = damp(this.head.rotation.x, this.graze ? -.45 : -gal * .25, 5, dt); this.tail.rotation.x = -.1 - amt * .7; this.tail.rotation.z = Math.sin(now * 2 + this.d.z) * .15;
    if (v > 1 && !this.air && Math.floor(ph / Math.PI) !== Math.floor(was / Math.PI) && this.far() < 25) { Snd.p('hoof'); if (gal > .4) FX.burst(this.pos, 3, '#e6dcc0', 1.6, .3, .5, 0); }
    const e = .9, sl = (heightAt(this.pos.x + Math.sin(this.yaw) * e, this.pos.z + Math.cos(this.yaw) * e) - heightAt(this.pos.x - Math.sin(this.yaw) * e, this.pos.z - Math.cos(this.yaw) * e)) / (2 * e); this.g.rotation.y = this.yaw; this.g.rotation.x = damp(this.g.rotation.x, this.air ? 0 : -Math.atan(sl) * .8, 9, dt);
  }
  update(dt) {
    const D = this.far(), r = this.rec; this.g.visible = !inside && D < 260; if (inside) return; r.en = Math.min(100, r.en + dt * 2.5); if (D > 170 && !this.call) return; this.t -= dt; let want = 0, to = this.yaw;
    if (this.call > 0) { this.call -= dt; to = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z); want = D > 9 ? this.d.top : D > 3.4 ? 5 : 0; if (this.stuck && D > 6) { this.stuck = false; to += 1.2; this.near(); } if (D <= 3.4) { this.call = 0; this.hx = this.pos.x; this.hz = this.pos.z; } }
    else if (!r.tame && this.spook <= 0 && D < 9 && P.sprint && trained()) { this.spook = 2.4; Snd.p('neigh'); UI.toast(`You startled ${this.d.name}. Walk up slowly, without sprinting.`); }
    else if (this.spook > 0) { this.spook -= dt; to = Math.atan2(this.pos.x - P.pos.x, this.pos.z - P.pos.z) + (this.stuck ? 1.8 : 0); want = 13; if (this.spook <= 0) { this.stuck = false; this.t = 3; this.go = false; } }
    else { if (this.t < 0) { this.t = rand(3, 8); this.go = Math.random() < .5; const off = Math.hypot(this.pos.x - this.hx, this.pos.z - this.hz) > (r.tame ? 5 : 14); this.wy = off ? Math.atan2(this.hx - this.pos.x, this.hz - this.pos.z) : rand(TAU); this.graze = !this.go && Math.random() < .7; } if (D < 6) { this.graze = false; this.go = false; to = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z); if (!r.tame) tip('wild', S.apples ? `${this.d.name} is watching you. Offer an apple.` : `${this.d.name} would love an apple. Look for trees with red fruit.`); } else if (this.go) { to = this.wy; want = 1.6; } }
    if (want) this.graze = false; this.yaw += angDiff(this.yaw, to) * (1 - Math.exp(-(want > 5 ? 5 : 2) * dt)); this.spd = damp(this.spd, want, 4, dt); if (this.spd < .05) this.spd = 0; this.step(dt); this.pose(dt);
  }
  near() { for (let k = 0; k < 30; k++) { const a = cam.yaw + rand(-.9, .9), x = P.pos.x + Math.sin(a) * rand(14, 24), z = P.pos.z + Math.cos(a) * rand(14, 24), [sx, sz] = slopeAt(x, z); if (heightAt(x, z) < .8 || Math.hypot(sx, sz) > .8) continue; this.pos.set(x, heightAt(x, z), z); pushOut(this.pos, 1); return; } this.pos.copy(P.pos); this.pos.x += 2; }
  feed() {
    const r = this.rec; if (!S.apples) { UI.toast('You have no apples. Pick some from a tree with red fruit, or buy them from Pella.'); Snd.p('no'); return; } if (r.tame && r.en > 97) { UI.toast(`${this.d.name} is full of energy already.`); return; }
    S.apples--; Snd.p('munch'); this.neck.rotation.x = .7; const at = _a.copy(this.pos).setY(this.pos.y + 2.4).clone(); FX.burst(at, 12, ['#ff8aa8', '#ff5b57', '#fff'], 2.2, .22, 1.1, -1); r.en = Math.min(100, r.en + 60); this.tired = false;
    if (r.tame) UI.pop(at, 'Energy up', 'good'); else { r.trust++; if (r.trust >= this.d.need) { r.tame = true; r.en = 100; this.saddle.visible = true; S.mount = this.d.id; r.x = this.pos.x; r.z = this.pos.z; Snd.p('neigh'); Snd.p('fanfare'); UI.place(this.d.name, 'is your horse now'); UI.toast('E to ride. Hold Shift to gallop. H calls your horse from anywhere outdoors, or feeds it.', 9000); } else { UI.pop(at, `Trust ${r.trust} of ${this.d.need}`, 'good'); Snd.p('neigh'); } } UI.refresh(); save();
  }
}
let herd = []; // filled by game.js once the player exists
const resetHerd = () => { P.ride = null; P.lift = 0; for (const h of herd) h.reset(); };
function mount(h) { if (trial.on) return; P.ride = h; h.g.visible = true; S.mount = h.d.id; h.call = h.spook = 0; h.graze = false; P.pos.copy(h.pos); P.glide = false; P.roll = 0; P.draw = 0; P.ground = true; Snd.p('jump'); P.st = Math.max(P.st, 1); UI.refresh(); }
function dismount() { const h = P.ride; if (!h) return; P.ride = null; P.lift = 0; P.sprint = false; h.spd = 0; h.t = 6; h.go = false; const r = h.rec; r.x = h.hx = h.pos.x; r.z = h.hz = h.pos.z; P.pos.copy(h.pos); P.pos.x += Math.cos(h.yaw) * 1.35; P.pos.z -= Math.sin(h.yaw) * 1.35; pushOut(P.pos, .38); P.pos.y = Math.max(h.pos.y, heightAt(P.pos.x, P.pos.z)); P.ground = P.pos.y - heightAt(P.pos.x, P.pos.z) < .5; P.vel.set(0, 0, 0); P.yaw = h.yaw; UI.refresh(); }
function horseKey() { // H: feed the horse beside you, otherwise whistle for your own
  if (!canAct() || inside || !trained()) return; const h = P.ride || herd.filter(h => h.far() < 4.2).sort((a, b) => a.far() - b.far())[0]; if (h) return h.feed();
  const own = herd.find(h => h.d.id === S.mount && h.rec.tame); if (!own) { UI.toast('You have no horse yet. Wild ones graze outside the village: walk up slowly with an apple.'); Snd.p('no'); return; } Snd.p('neigh'); own.stuck = false; own.call = 14; own.graze = false; if (own.far() > 45) own.near();
}
function updateRide(dt, rdt) {
  const h = P.ride, r = h.rec, act = canAct(), drawing = input.draw && act && P.cool <= 0, aiming = drawing || (input.aim && act); P.aiming = aiming; P.cool -= rdt; P.inv -= dt; P.chill -= dt; P.hurtT = (P.hurtT || 0) - dt; P.slowmo = P.climb = P.swim = P.glide = false; P.st = Math.min(S.maxSt, P.st + 34 * dt); if (P.st > S.maxSt * .35) P.tired = false;
  if (drawing) { if (P.draw === 0) Snd.p('draw'); P.draw = Math.min(1, P.draw + rdt / bowNow().draw); }
  const ix = act ? input.x : 0, iy = act ? input.y : 0, ml = Math.min(1, Math.hypot(ix, iy)); let want = 0, turn = 0;
  if (h.tired && r.en > 25) h.tired = false; const run = input.sprint && !h.tired && !aiming && ml > .3; if (aiming) { want = iy > .1 ? 10 : iy < -.1 ? 0 : Math.min(h.spd, 8); turn = -ix * 2; } // while aiming, A and D steer and the horse holds its line
  else if (ml > .1) { const to = Math.atan2(Math.cos(cam.yaw) * ix - Math.sin(cam.yaw) * iy, -Math.sin(cam.yaw) * ix - Math.cos(cam.yaw) * iy), d = angDiff(h.yaw, to); turn = clamp(d * 5, -1, 1) * lerp(4.2, 2.3, clamp(h.spd / 16)); want = (run ? h.d.top : 10.5) * (Math.abs(d) > 1.6 ? .35 : 1); }
  if (P.chill > 0) want *= .6; h.yaw += turn * dt; h.spd = damp(h.spd, want, want > h.spd ? 1.8 : 3.2, dt); if (h.spd < .1 && !want) h.spd = 0; if (run && h.spd > 11) { r.en -= dt * 5; if (r.en <= 0) { r.en = 0; h.tired = true; UI.toast(`${h.d.name} needs a breather. An apple (H) helps.`); } } else r.en = Math.min(100, r.en + dt * 4);
  h.stuck = false; h.step(dt); if (h.fell > 0) { Snd.p('land'); if (h.fell > 21) landHurt(h.fell); h.fell = 0; if (!P.ride) return; } h.pose(dt); P.pos.copy(h.pos); P.ground = !h.air; P.sprint = run && h.spd > 10; P.spd = h.spd; P.vel.set(Math.sin(h.yaw) * h.spd, h.vy, Math.cos(h.yaw) * h.spd); P.yaw = h.yaw; P.air = 0; if (P.ground) P.safe.copy(P.pos);
  const j = P.j, s = P.g.scale.y; P.lift = 1.66 - .8 * s; walkPose(j, 0, 0, now); P.g.position.copy(P.pos); P.g.position.y += P.lift + h.bob; P.g.rotation.set(h.g.rotation.x, h.yaw, 0, 'YXZ'); P.glider.visible = false; const post = clamp(h.spd / 14); j.torso.rotation.x = post * .28;
  j.legL.rotation.set(-1.05, 0, .62); j.legR.rotation.set(-1.05, 0, -.62); j.shinL.rotation.x = j.shinR.rotation.x = 1.25; j.armL.rotation.set(-.85, 0, .05); j.armR.rotation.set(-.85, 0, -.05); j.foreL.rotation.x = j.foreR.rotation.x = -.55; P.scarf.rotation.x = .15 + post * 1.2 + Math.sin(now * 9) * .07 * post; finishPose(dt, rdt, angDiff(h.yaw, cam.yaw + Math.PI));
}
function riseHorse() { const h = P.ride; if (!h.air && h.spd >= 0) { h.air = true; h.vy = 8.6; h.pos.y += .05; Snd.p('jump'); } }

// ---------- night monsters ----------
let nightT = 5, wasNight = null;
function updateNight(dt) {
  const n = isNight(); if (wasNight !== null && n !== wasNight && trained()) UI.toast(n ? 'Night falls. More monsters are out, away from the village.' : `Sunrise. Day ${S.day}.`, 6000); wasNight = n; const mine = foes.filter(f => f.nightly);
  for (const f of mine) { if (!n && f.alive && !f.local) { FX.burst(_a.copy(f.pos).setY(f.pos.y + 1), 26, ['#6a5a8a', '#3b2f63', '#b9a2ff'], 3, .5, 1, -1); f.remove(); continue; } if (f.far() > 95) { f.remove(); continue; } const R = Math.hypot(f.pos.x, f.pos.z); if (R < 56 && f.alive) { f.pos.x *= 56 / R; f.pos.z *= 56 / R; } }
  const land = bioName(P.pos.x, P.pos.z), far = land !== 'green'; if ((!n && !far) || CAMPFIRES.some(([x, z]) => Math.hypot(P.pos.x - x, P.pos.z - z) < 42) || inside || trial.on || !trained() || !P.alive || Math.hypot(P.pos.x, P.pos.z) < 68) return; nightT -= dt; if (nightT > 0 || mine.length >= (n ? 6 : 2)) return; nightT = rand(4, 8) * (n ? 1 : 4);
  const local = far && (!n || Math.random() < .5), type = local ? { desert: 'stinger', snow: 'yeti', jungle: 'panther' }[land] : pick(['bones', 'bones', 'skitter', 'skitter', 'shade']), pack = type === 'skitter' ? 2 : 1; for (let k = 0; k < 16; k++) { const a = rand(TAU), r = rand(26, 42), x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r, [sx, sz] = slopeAt(x, z); if (heightAt(x, z) < 1 || Math.hypot(x, z) < 70 || Math.hypot(sx, sz) > .9) continue; for (let i = 0; i < pack; i++) { const f = new Foe(type, x + i * 1.6, z, { home: { x, z }, extra: true, nightly: true }); f.local = local; pushOut(f.pos, .7); FX.burst(_a.copy(f.pos).setY(f.pos.y + .6), 14, ['#3b2f63', '#6a5a8a'], 3, .4, .8, 0); } break; }
}
function tickClock(dt) { const was = S.tod, night = isNight(), rate = night ? (1 - DUSK + DAWN) / NIGHT_SECONDS : (DUSK - DAWN) / DAY_SECONDS; S.tod = (S.tod + dt * rate) % 1; if (was < DAWN && S.tod >= DAWN) S.day++; }
const clockText = () => { const m = Math.floor(S.tod * 1440 / 10) * 10; return `Day ${S.day}, ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

// ---------- potions and armour ----------
function drink() {
  if (!canAct()) return; const p = S.potions, miss = S.hp < S.maxHp; if (!p.heal && !p.great) { UI.toast('No potions. Pella sells them, and strong monsters sometimes drop one.'); Snd.p('no'); return; } if (!miss) { UI.toast('Your hearts are already full.'); return; }
  const k = !p.heal || (p.great && S.maxHp - S.hp > 7) ? 'great' : 'heal'; p[k]--; S.hp = Math.min(S.maxHp, S.hp + POTIONS[k].hp); Snd.p('gulp'); setTimeout(() => Snd.p('heal'), 320); FX.burst(_a.copy(P.pos).setY(P.pos.y + 1.3 + (P.lift || 0)), 22, ['#ff8aa8', '#fff', '#ff5b57'], 2.5, .22, 1, -2); UI.pop(_a, POTIONS[k].name, 'good'); UI.refresh(); save();
}
const soften = d => Math.max(.25, Math.round(d * (1 - defence() / 100) * (buffOn('tough') ? .75 : 1) * (perk('guard') ? .9 : 1) * 4) / 4); // damage after armour, in half-hearts

// ---------- the player's body ----------
const STYLE = { short: {}, bun: { bun: 1 }, long: { long: 1 }, tail: { tail: 1 }, braids: { braids: 1 }, curly: { curly: 1 }, mohawk: { bald: 1, mohawk: 1 }, bald: { bald: 1 } };
function buildBody(look = S.look || LOOK0) {
  const old = P.g; if (old) scene.remove(old); const l = { ...LOOK0, ...look }, j = P.j = makeHuman({ skin: l.skin, hair: l.hair, eye: l.eye, tunic: l.tunic, pants: l.pants, trim: '#f7efdc', quiver: 1, gear: S.gear, ...STYLE[l.style], beard: l.face === 'beard' ? l.hair : 0, stubble: l.face === 'stubble' });
  P.g = j.g; const w = +l.build; j.hips.scale.set(w, 1, w); j.head.scale.set(1 / w, 1, 1 / w); P.g.scale.setScalar(+l.tall); if (old) { P.g.position.copy(old.position); P.g.rotation.copy(old.rotation); } scene.add(P.g);
  P.scarf = joint(j.torso, 0, .56, -.16); P.scarf.add(mesh([part(box(.24, .5, .04), l.scarf, [0, -.25, 0]), part(cyl(.17, .2, .12, 9), l.scarf, [0, .03, .15])], j.mat)); P.glider = P.glider || makeGlider(); P.glider.position.y = 1.75; P.g.add(P.glider);
  P.hand = joint(j.foreL, 0, -.27, 0); P.nock = {}; for (const k of AK) { const m = arrowMesh(k); m.rotation.x = Math.PI / 2; m.visible = false; P.hand.add(m); P.nock[k] = m; }
  P.band = joint(j.head, 0, .3, 0); P.band.add(mesh([part(cyl(.292, .292, .05, 14), '#4a3a2c', [0, 0, -.02])], j.mat), new THREE.Mesh(ball(.062), new THREE.MeshBasicMaterial({ color: '#fff3c4' }))); P.band.children[1].position.set(0, .01, .29); P.band.visible = false; P.bow = null; onBow();
}
const Design = {
  look: null, back: null, first: false,
  open(first = false) {
    if (!S.name) return Naming.open(first); Design.first = first; Design.back = S.look; Design.look = { ...LOOK0, ...(S.look || {}) }; Design.spin = 0; if (inside) P.yaw = 0; setMode('design'); $('design').hidden = false; $('dName').value = S.name || ''; $('dBack').hidden = first; Design.draw(); buildBody(Design.look);
  },
  draw() {
    const L = Design.look, sw = (k, t) => `<div class="pickrow" role="group" aria-label="${t}"><b>${t}</b><div>${LOOKS[k].map((c, i) => `<button class="sw${L[k] === c ? ' on' : ''}" data-k="${k}" data-v="${c}" style="background:${c}" aria-label="${t} ${i + 1}" aria-pressed="${L[k] === c}"></button>`).join('')}</div></div>`, seg = (k, t) => { let v = Object.entries(LOOKS[k]); if (k === 'build' || k === 'tall') v.sort((a, b) => a[0] - b[0]); return `<div class="pickrow" role="group" aria-label="${t}"><b>${t}</b><div>${v.map(([a, n]) => `<button class="seg${String(L[k]) === a ? ' on' : ''}" data-k="${k}" data-v="${a}" aria-pressed="${String(L[k]) === a}">${n}</button>`).join('')}</div></div>`; };
    $('dRows').innerHTML = sw('skin', 'Skin') + seg('style', 'Hair style') + sw('hair', 'Hair colour') + seg('face', 'Beard') + sw('eye', 'Eyes') + seg('build', 'Build') + seg('tall', 'Height') + sw('tunic', 'Tunic') + sw('scarf', 'Scarf') + sw('pants', 'Trousers');
  },
  set(k, v) { Design.look[k] = k === 'build' || k === 'tall' ? +v : v; Design.draw(); buildBody(Design.look); $('dRows').querySelector(`[data-k="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true }); Snd.p('step'); },
  random() { for (const k of Object.keys(LOOKS)) Design.look[k] = Array.isArray(LOOKS[k]) ? pick(LOOKS[k]) : pick(Object.keys(LOOKS[k])); for (const k of ['build', 'tall']) Design.look[k] = +Design.look[k]; Design.draw(); buildBody(Design.look); Snd.p('open'); },
  done(keep) { if (keep) { S.look = { ...Design.look }; S.name = $('dName').value.trim().slice(0, 16) || S.name; } else S.look = Design.back; $('design').hidden = true; document.activeElement?.blur?.(); buildBody(); setMode('play'); cam.py = undefined; save(); if (Design.first) UI.place(S.name || 'Fletchwind', S.stage === 'intro' ? 'A new archer comes to Fletchwind' : 'Welcome back'); },
  camera() { const a = P.yaw, s = innerWidth > 760 ? .75 : 0, y = P.pos.y + 1.02 - (innerWidth > 760 ? 0 : .5), d = innerWidth > 760 ? 3.3 : 5.2; cam.pos.set(P.pos.x + Math.sin(a) * d, y + .25, P.pos.z + Math.cos(a) * d); camera.position.copy(cam.pos); camera.lookAt(P.pos.x + Math.cos(a) * s, y, P.pos.z - Math.sin(a) * s); if (camera.fov !== 40) { camera.fov = cam.fov = 40; camera.updateProjectionMatrix(); } P.g.visible = true; P.g.position.copy(P.pos); P.g.rotation.set(0, P.yaw + Design.spin, 0); walkPose(P.j, 0, 0, now); }
};
$('dRows').onclick = e => { const b = e.target.closest('button'); if (b) Design.set(b.dataset.k, b.dataset.v); }; $('dRand').onclick = () => Design.random(); $('dDone').onclick = () => Design.done(true); $('dBack').onclick = () => Design.done(false); $('dName').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') Design.done(true); };

// ---------- your name comes first ----------
const NAMES = ['Rowan', 'Isolde', 'Finch', 'Marlow', 'Saffron', 'Bryn', 'Juniper', 'Alder', 'Tamsin', 'Corin', 'Wilder', 'Ondine', 'Hawk', 'Elowen', 'Piper', 'Soren', 'Maren', 'Ash', 'Linden', 'Robin'];
const Naming = {
  open(first) { Naming.first = first; setMode('design'); $('naming').hidden = false; $('nName').value = S.name || ''; Naming.check(); setTimeout(() => $('nName').focus({ preventScroll: true }), 60); }, check() { $('nGo').disabled = !$('nName').value.trim(); },
  random() { $('nName').value = pick(NAMES.filter(n => n !== $('nName').value)); Naming.check(); Snd.p('open'); },
  done() { const v = $('nName').value.trim().slice(0, 16); if (!v) return; S.name = v; $('naming').hidden = true; document.activeElement?.blur?.(); save(); UI.refresh(); if (!S.look) return Design.open(true); setMode('play'); cam.py = undefined; UI.place(S.name, 'Welcome back'); }
};
$('nName').oninput = Naming.check; $('nName').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') Naming.done(); }; $('nGo').onclick = Naming.done; $('nRand').onclick = Naming.random;
