'use strict';
// Combat: particles, arrows, monsters, dragons, enemy shots, drops, camps.
const foes = [], arrows = [], shots = [], hazards = [], drops = [], waves = [], marks = [], animals = [];
const _a = new V3(), _b = new V3(), _c = new V3(), UP = new V3(0, 1, 0);
const wpos = (n, out) => out.setFromMatrixPosition(n.matrixWorld);
const floorAt = (x, z) => Math.max(heightAt(x, z), 0);

// ---------- particles ----------
const FX = (function () {
  const N = 1800, p = new Float32Array(N * 3), c = new Float32Array(N * 4), s = new Float32Array(N), v = new Float32Array(N * 3), L = new Float32Array(N), M = new Float32Array(N), G = new Float32Array(N), Z = new Float32Array(N); let i = 0; const col = new THREE.Color();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('col', new THREE.BufferAttribute(c, 4)); g.setAttribute('size', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: { value: 800 } }, vertexShader: 'attribute vec4 col;attribute float size;uniform float uS;varying vec4 vC;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(size*uS/max(.3,-mv.z),220.);gl_Position=projectionMatrix*mv;}', fragmentShader: 'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5);float a=vC.a*smoothstep(.5,.32,d);if(a<.01)discard;gl_FragColor=vec4(vC.rgb*(1.+.6*smoothstep(.3,.0,d)),a);\n#include <colorspace_fragment>\n}' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  const o = { mat: m };
  o.add = (x, y, z, vx, vy, vz, color, size = .2, life = 1, grav = 0) => { p.set([x, y, z], i * 3); v.set([vx, vy, vz], i * 3); col.set(color); c.set([col.r, col.g, col.b, 1], i * 4); L[i] = M[i] = life; Z[i] = size; G[i] = grav; i = (i + 1) % N; };
  o.burst = (q, n, color, spd = 4, size = .22, life = .7, grav = 6) => { for (let k = 0; k < n; k++) { const a = rand(TAU), u = rand(-1, 1), r = Math.sqrt(1 - u * u), w = spd * rand(.4, 1); o.add(q.x, q.y, q.z, Math.cos(a) * r * w, u * w + spd * .3, Math.sin(a) * r * w, Array.isArray(color) ? pick(color) : color, size * rand(.5, 1.2), life * rand(.6, 1.2), grav); } };
  o.update = dt => { for (let k = 0; k < N; k++) { if (L[k] <= 0) { s[k] = 0; continue; } L[k] -= dt; v[k * 3 + 1] -= G[k] * dt; for (let d = 0; d < 3; d++) p[k * 3 + d] += v[k * 3 + d] * dt; const t = clamp(L[k] / M[k]); c[k * 4 + 3] = Math.min(1, t * 2); s[k] = Z[k] * (.4 + t * .6); } for (const a of ['position', 'col', 'size']) g.attributes[a].needsUpdate = true; };
  return o;
})();

// ---------- arrows ----------
function looseArrow(kind, from, dir, bow, power) { const m = arrowMesh(kind); m.position.copy(from); scene.add(m); arrows.push({ m, kind, vel: dir.clone().multiplyScalar(launchSpeed(bow, power)), dmg: bow.dmg * (.3 + .7 * power) * (buffOn('strong') ? 1.25 : 1), full: power > .97, life: 6, stuck: 0 }); if (arrows.length > 90) { arrows[0].m.removeFromParent(); arrows.shift(); } }
function segSphere(a, d, len, c, r) { _c.subVectors(c, a); const t = clamp(_c.dot(d), 0, len); return _c.addScaledVector(d, -t).lengthSq() <= r * r ? t : -1; }
function castFoes(a, d, len, slack = 0) { // nearest monster part along a segment
  let best = null, bt = 1e9;
  for (const f of foes) {
    if (!f.alive || f.pos.distanceTo(a) > len + 16 * f.sc) continue;
    if (f.charging) { const t = f.parts.find(p => p.throat), k = segSphere(a, d, len, wpos(t.n, _b), t.r * f.sc * 1.7); if (k >= 0) return { f, p: t, t: k }; }
    for (const p of f.parts) { const k = segSphere(a, d, len, wpos(p.n, _b), p.r * f.sc + slack); if (k >= 0 && k < bt - (p.crit ? .7 : 0)) { bt = k; best = { f, p, t: k }; } }
  }
  return best;
}
function firstSolid(prev, d, len, out) { for (let s = Math.min(.5, len); ; s = Math.min(len, s + .5)) { if (solidAt(out.copy(prev).addScaledVector(d, s))) return true; if (s >= len) return false; } }
function updateArrows(dt) {
  const slack = isTouch ? .35 : .12, prev = new V3(), d = new V3();
  for (let i = arrows.length; i--;) {
    const a = arrows[i], pos = a.m.position;
    if (a.stuck) { a.stuck -= dt; const w = a.world || pos; if (trained() && a.life && w.distanceTo(P.pos) < 1.7) { S.ammo[a.kind]++; Snd.p('step'); UI.pop(w, '+1', 'good'); UI.refresh(); a.stuck = 0; } if (a.stuck <= 0) { a.m.removeFromParent(); arrows.splice(i, 1); } continue; }
    prev.copy(pos); a.vel.y -= ARROW_G * dt; pos.addScaledVector(a.vel, dt); d.subVectors(pos, prev); const len = d.length() || .001; d.divideScalar(len); a.m.lookAt(_a.copy(pos).add(a.vel)); a.life -= dt;
    if (a.kind === 'fire') FX.add(pos.x, pos.y, pos.z, rand(-.5, .5), rand(.2, 1), rand(-.5, .5), pick(['#ffb13a', '#ff5a1f']), .26, .4); else if (a.kind === 'ice') FX.add(pos.x, pos.y, pos.z, 0, -.4, 0, '#bff4ff', .18, .5); else if (a.full) FX.add(pos.x, pos.y, pos.z, 0, 0, 0, '#ffffff', .07, .22);
    let done = false; const hit = castFoes(prev, d, len, slack);
    if (hit) { const at = _a.copy(prev).addScaledVector(d, hit.t).clone(); strike(hit.f, a, hit.p, at); done = true; }
    if (!done) for (const m of marks) { if (m.off) continue; const c = m.at(_b); if (m.disc) { if ((prev.x - c.x) * (pos.x - c.x) > 0) continue; const k = (c.x - prev.x) / ((pos.x - prev.x) || 1e-6), r = Math.hypot(lerp(prev.y, pos.y, k) - c.y, lerp(prev.z, pos.z, k) - c.z); if (r > .98 + slack * .5) continue; pos.lerpVectors(prev, pos, k); if (a.kind !== 'bomb') { a.stuck = 25; a.life = 0; m.stick(a.m); } else done = true; m.hit(r, pos.clone()); } else { if (segSphere(prev, d, len, c, m.r + slack) < 0) continue; m.hit(0, c.clone()); done = true; } if (a.kind === 'bomb') explode(pos); break; }
    if (!done && !a.stuck) for (const n of animals) if (segSphere(prev, d, len, _b.copy(n.g.position).setY(n.g.position.y + .5), .5) >= 0 && !n.run) { n.run = 3; Snd.p(WILD[n.kind].voice || 'step'); FX.burst(_b, 10, '#fff', 3, .16); }
    if (!done && !a.stuck) { if (pos.y < 0 && heightAt(pos.x, pos.z) < 0) { FX.burst(pos, 10, '#dff6fb', 3, .18); Snd.p('splash'); done = true; } else if (firstSolid(prev, d, len, _b)) { pos.copy(_b); if (a.kind === 'bomb') { explode(pos); done = true; } else { let k = 0; while (solidAt(pos) && k++ < 24) pos.addScaledVector(d, -.12); pos.addScaledVector(d, -.22); a.stuck = 60; a.life = 1; a.world = pos.clone(); Snd.p('thunk'); FX.burst(pos, 4, '#d8c79a', 2, .12, .4); } } }
    if (done || (a.life <= 0 && !a.stuck)) { a.m.removeFromParent(); arrows.splice(i, 1); }
  }
}
function strike(f, a, part, at) {
  const el = ARROWS[a.kind].el; let m = part.m, d = a.dmg + (ARROWS[a.kind].bonus || 0), weak = el && el === f.d.weak, res = el && el === f.d.resist;
  if (part.throat && !f.charging) m = 1.1; if (f.st === 'stun') m *= 1.4; if (weak) m *= 1.6; if (res) m *= .4; if (weak && el === 'bomb') m = Math.max(m, 1);
  if (part.throat && f.charging) { f.stun(); m *= 1.5; UI.toast(f.d.name + ' is down! Get your shots in.'); }
  const crit = (part.crit || part.m > 1.4 || part.throat) && !res; cross(crit);
  if (m < .5) { Snd.p('clink'); FX.burst(at, 5, '#fff3c0', 4, .1, .3); } else { Snd.p(crit ? 'crit' : 'hit'); FX.burst(at, crit ? 20 : 10, crit ? ['#fff', '#ffd257'] : ['#fff', '#ff8d6b'], crit ? 7 : 4, .2, .45); if (crit) stop = .055; }
  if (el === 'fire' && !res) f.burn = 3; if (el === 'ice' && !res) f.slow = f.d.boss ? 2 : 4;
  hurtFoe(f, d * m, at, crit ? 'crit' : m < .5 ? 'weak' : ''); if (a.kind === 'bomb') explode(at, f);
}
function hurtFoe(f, d, at, cls) { if (!f.alive) return; d = Math.max(1, Math.round(d)); f.hp -= d; f.flash = .12; f.provoked = true; UI.pop(at, d, cls); if (f.hp <= 0) f.die(); }
function explode(p, skip) {
  Snd.p('boom'); shake(.5); FX.burst(p, 40, ['#ffd257', '#ff7a1f', '#fff3c0', '#5b4a50'], 11, .6, .6, 3);
  for (const f of [...foes]) if (f !== skip || f.d.weak === 'bomb') { let near = 1e9; for (const q of f.parts) near = Math.min(near, wpos(q.n, _b).distanceTo(p) - q.r * f.sc); if (near < 4) hurtFoe(f, 30 * (f.d.weak === 'bomb' ? 1.7 : 1), wpos(f.parts[0].n, _b).clone(), ''); }
  if (_b.copy(P.pos).setY(P.pos.y + 1).distanceTo(p) < 3) hurt(2, p);
}

// ---------- monsters ----------
class Foe {
  constructor(type, x, z, o = {}) { // o: home, big (scaled-up cave guardian), extra (not part of a camp), nightly
    this.type = type; this.d = FOES[type]; this.extra = o.extra; this.nightly = o.nightly; this.guard = !!o.big; this.name = o.big ? this.d.name + ' guardian' : this.d.name; Object.assign(this, this.d.dragon ? makeDragon(this.d.look) : MAKE[type]()); this.sc = (this.scale || 1) * (o.big || 1); if (o.big) this.g.scale.setScalar(this.sc); this.g.traverse(o => { o.frustumCulled = false; });
    this.hp = this.max = Math.round(this.d.hp * (o.big > 1 ? this.d.gk || 16 : o.big ? 2.2 : 1)); this.home = o.home || PLACES[this.d.at]; this.pos = this.g.position; this.pos.set(x, floorAt(x, z), z); this.spawn = this.pos.clone(); this.vel = new V3(); this.yaw = Math.atan2(P.pos.x - x, P.pos.z - z); this.ph = rand(9); this.t = rand(.5, 2); this.st = this.d.boss ? 'sleep' : 'idle'; this.burn = this.slow = this.flash = 0; this.alive = true; this.sq = 0; this.fold = 1;
    if (this.d.dragon) this.pos.y += 1.6 * this.sc; scene.add(this.g); foes.push(this);
  }
  far() { return Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z); }
  toP() { return Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z); }
  turn(to, k, dt) { this.yaw += angDiff(this.yaw, to) * (1 - Math.exp(-k * dt)); }
  move(ang, spd, dt) { const x = this.pos.x + Math.sin(ang) * spd * dt, z = this.pos.z + Math.cos(ang) * spd * dt; if (heightAt(x, z) > .5) { this.pos.x = x; this.pos.z = z; pushOut(this.pos, .6); } }
  touch(r, dmg) { r *= this.sc; if (this.guard) dmg++; _a.copy(P.pos).setY(P.pos.y + .9); if (wpos(this.parts[0].n, _b).distanceTo(_a) < r) hurt(dmg, this.pos); }
  update(dt) {
    if (this.flash > 0) this.flash -= dt; this.mat.emissive.set(this.flash > 0 ? '#ff5a4a' : this.slow > 0 ? '#1c5a78' : this.burn > 0 ? '#6a2408' : '#000');
    if (!this.alive) return this.dying(dt);
    if (this.slow > 0) { this.slow -= dt; dt *= this.d.boss ? .75 : .45; }
    if (this.burn > 0) { const b = Math.ceil(this.burn); this.burn -= dt; wpos(this.parts[0].n, _b); FX.add(_b.x + rand(-.5, .5), _b.y, _b.z + rand(-.5, .5), 0, rand(1, 2.5), 0, pick(['#ffb13a', '#ff5a1f']), .32, .5); if (Math.ceil(this.burn) < b) hurtFoe(this, 4, _b.clone().setY(_b.y + 1), 'weak'); if (!this.alive) return; }
    this.ph += dt; this.t -= dt; const leash = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z), D = this.far();
    if (this.d.dragon) this.dragon(dt, D); else { if (this.d.boss !== 1) { const see = (this.d.see || { bat: 27, hound: 23, gloop: 16, bones: 22, shade: 23, skitter: 17 }[this.type]) * (inside ? .75 : 1); if (this.st === 'idle' && (D < see || (this.provoked && D < 70)) && P.alive) { this.st = 'chase'; this.t = rand(.4, 1.6); Snd.p(this.d.snd || { hound: 'growl', bat: 'screech', skitter: 'screech', bones: 'bones', shade: 'shade' }[this.type] || 'pop'); } if (this.st !== 'idle' && (leash > 62 || !P.alive)) { this.st = 'idle'; this.provoked = false; this.goHome = 6; } } this[this.type](dt, D); }
    this.g.rotation.y = this.yaw; this.g.updateMatrixWorld(true);
  }
  wander(dt, spd) { if (this.goHome > 0) { this.goHome -= dt; this.turn(Math.atan2(this.home.x - this.pos.x, this.home.z - this.pos.z), 5, dt); this.move(this.yaw, spd * 2, dt); return 1; } if (this.t < 0) { this.t = rand(1.5, 4); this.w = Math.random() < .6; this.wy = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z) > 26 ? Math.atan2(this.home.x - this.pos.x, this.home.z - this.pos.z) : rand(TAU); } if (this.w) { this.turn(this.wy, 3, dt); this.move(this.yaw, spd, dt); } return this.w; }
  gloop(dt, D) {
    const go = this.st === 'chase'; if (this.hopT > 0) { this.hopT -= dt; const k = 1 - this.hopT / .55; this.pos.y = floorAt(this.pos.x, this.pos.z) + Math.sin(k * Math.PI) * (go ? 1.5 : .7); this.move(this.yaw, go ? 7.5 : 3, dt); this.sq = -.18; if (this.hopT <= 0) { this.sq = .4; } }
    else { this.pos.y = floorAt(this.pos.x, this.pos.z); this.turn(go ? this.toP() : (this.wy || 0), 6, dt); if (this.t < 0) { this.hopT = .55; this.t = go ? rand(.7, 1.2) : rand(1.5, 3); if (!go) this.wy = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z) > 24 ? Math.atan2(this.home.x - this.pos.x, this.home.z - this.pos.z) : rand(TAU); } }
    this.sq = damp(this.sq, Math.sin(this.ph * 3) * .04, 7, dt); this.b.scale.set(1 + this.sq * .6, 1 - this.sq, 1 + this.sq * .6); if (go && D < 3) this.touch(1.35, 1);
  }
  hound(dt, D) {
    let run = 0; const s = this.st;
    if (s === 'idle') run = this.wander(dt, 2) ? .5 : 0;
    else if (s === 'chase') { const a = this.toP(); if (D > 9) { this.turn(a, 7, dt); this.move(this.yaw, 7.6, dt); run = 1; } else { this.side = this.side || (Math.random() < .5 ? 1 : -1); this.turn(a, 8, dt); this.move(a + this.side * 1.45 + (D < 5 ? this.side * .9 : 0), 4.4, dt); run = .7; } if (this.t < 0 && D < 11) { this.st = 'crouch'; this.t = .6; Snd.p('growl'); } }
    else if (s === 'crouch') { this.turn(this.toP(), 9, dt); if (this.t < 0) { this.st = 'leap'; this.t = .55; this.la = this.toP(); this.side = 0; } }
    else if (s === 'leap') { this.move(this.la, 17, dt); this.yaw = this.la; run = 1; this.touch(1.5, 2); if (this.t < 0) { this.st = 'chase'; this.t = rand(1.3, 2.6); } }
    const hop = this.st === 'leap' ? Math.sin(clamp(1 - this.t / .55) * Math.PI) * 1.1 : 0; this.pos.y = floorAt(this.pos.x, this.pos.z) + hop; this.b.position.y = damp(this.b.position.y, this.st === 'crouch' ? .52 : .85, 12, dt); this.legs.forEach((l, i) => { l.rotation.x = Math.sin(this.ph * 14 + (i % 3 ? Math.PI : 0)) * .8 * run; }); this.h.rotation.x = this.st === 'crouch' ? .3 : 0;
  }
  bat(dt, D) {
    const g0 = floorAt(this.pos.x, this.pos.z), tgt = _a; let sp = 5;
    if (this.st === 'idle') { const a = this.ph * .35 + this.spawn.x; tgt.set(this.home.x + Math.cos(a) * 15, floorAt(this.home.x, this.home.z) + 8 + Math.sin(this.ph) * 2, this.home.z + Math.sin(a * 1.2) * 15); }
    else if (this.st === 'chase') { const a = this.ph * .9 + this.spawn.z; tgt.set(P.pos.x + Math.cos(a) * 11, P.pos.y + 6.5 + Math.sin(this.ph * 2.1) * 1.8, P.pos.z + Math.sin(a) * 11); sp = 9; if (this.t < 0) { this.st = 'dive'; this.t = 1.7; Snd.p('screech'); } }
    else { tgt.set(P.pos.x, P.pos.y + 1, P.pos.z); sp = 13; this.touch(1.15, 1); if (this.t < 0 || (D < 1.2 && P.inv > 0)) { this.st = 'chase'; this.t = rand(2, 4.5); } }
    _b.subVectors(tgt, this.pos); if (_b.length() > sp) _b.setLength(sp); this.vel.lerp(_b, 1 - Math.exp(-(this.st === 'dive' ? 4 : 2.2) * dt)); this.pos.addScaledVector(this.vel, dt); this.pos.y = Math.max(this.pos.y, g0 + .8); if (inside) { pushOut(this.pos, .5); this.pos.y = Math.min(this.pos.y, inside.ceil(this.pos.x, this.pos.z) - .8); } this.turn(Math.atan2(this.vel.x, this.vel.z), 7, dt); const f = Math.sin(this.ph * 15) * (this.st === 'dive' ? .25 : .8); this.w[0].rotation.z = f; this.w[1].rotation.z = -f;
  }
  skitter(dt, D) {
    let run = 0, hop = 0; if (this.st === 'idle') run = this.wander(dt, 2) ? .5 : 0;
    else if (this.st === 'chase') { this.turn(this.toP() + Math.sin(this.ph * 5) * .7, 8, dt); if (D > 2.3 * this.sc) { this.move(this.yaw, 5.7, dt); run = 1; } if (this.t < 0 && D < 7) { this.st = 'leap'; this.t = .5; this.aim = this.toP(); } }
    else { this.move(this.aim, 12, dt); this.yaw = this.aim; run = 1; hop = Math.sin(clamp(1 - this.t / .5) * Math.PI) * .9; this.touch(1.15, this.d.dmg); if (this.t < 0) { this.st = 'chase'; this.t = rand(1.2, 2.4); } }
    this.pos.y = floorAt(this.pos.x, this.pos.z) + hop; this.legs.forEach((l, i) => { l.rotation.z = Math.sin(this.ph * 22 + i * 1.9) * .28 * run; });
  }
  bones(dt, D) {
    let run = 0, a = 0; const st = this.st;
    if (st === 'idle') run = this.wander(dt, 1.6) ? .4 : 0;
    else if (st === 'chase') { this.turn(this.toP(), 6, dt); if (this.bow && !this.guard) { if (D > 17) { this.move(this.yaw, 4.2, dt); run = .9; } else if (D < 8) { this.move(this.yaw + Math.PI, 3, dt); run = .7; } if (this.t < 0 && D < 24) { this.st = 'wind'; this.t = .95; } } else { if (D > 1.9 * this.sc) { this.move(this.yaw, 4.9, dt); run = 1; } else if (this.t < 1) { this.st = 'wind'; this.t = .55; } } if (this.st === 'wind') Snd.p('bones'); }
    else if (st === 'wind') { this.turn(this.toP(), 4, dt); a = 1; if (this.t < 0) { this.st = 'rest'; this.t = .8; if (this.bow && !this.guard) { _a.copy(this.pos).setY(this.pos.y + 1.4); _c.copy(P.pos).addScaledVector(P.vel, D / 50).setY(P.pos.y + 1).sub(_a).setLength(25); shoot(_a, _c, { r: .15, dmg: this.d.dmg, color: '#fff3c0' }); Snd.p('shoot'); } else { Snd.p('dodge'); if (D < 2.7 * this.sc) hurt(this.d.dmg + (this.guard ? 1 : 0), this.pos); } } }
    else if (this.t < 0) { this.st = 'chase'; this.t = rand(1.2, 2.4); }
    this.pos.y = floorAt(this.pos.x, this.pos.z); const s = Math.sin(this.ph * 9) * run; this.legs[0].rotation.x = s * .7; this.legs[1].rotation.x = -s * .7; const w = this.bow && !this.guard; this.arms[0].rotation.x = damp(this.arms[0].rotation.x, w && a ? -1.55 : -s * .6 - .1, 12, dt); this.arms[1].rotation.x = damp(this.arms[1].rotation.x, a ? (w ? -1.3 : -2.7) : this.st === 'rest' && !w ? .5 : s * .6 - .1, a ? 9 : 20, dt); this.h.rotation.z = Math.sin(this.ph * 3) * .08;
  }
  shade(dt, D) {
    const st = this.st; if (st === 'idle') this.wander(dt, 1.4);
    else if (st === 'chase') { const a = this.toP(); this.side = this.side || (Math.random() < .5 ? 1 : -1); this.turn(a, 5, dt); if (D > 11) this.move(a, 3.8, dt); else this.move(a + this.side * 1.6, 2.6, dt); if (this.t < 0 && D < 22) { this.st = 'wind'; this.t = 1; Snd.p('shade'); } }
    else { this.turn(this.toP(), 6, dt); if (Math.random() < dt * 40) FX.add(this.pos.x + rand(-.8, .8), this.pos.y + rand(.6, 1.8) * this.sc, this.pos.z + rand(-.8, .8), 0, .8, 0, '#b9a2ff', .2, .5); if (this.t < 0) { this.st = 'chase'; this.t = rand(2.2, 3.8); this.side *= -1; wpos(this.parts[0].n, _b); _c.copy(P.pos).setY(P.pos.y + 1).sub(_b).setLength(8.5); shoot(_b, _c, { r: .32 * Math.sqrt(this.sc), dmg: this.d.dmg + (this.guard ? 1 : 0), color: '#b08cff', seek: 8.5 }); } }
    this.pos.y = floorAt(this.pos.x, this.pos.z) + 1.05 * this.sc + Math.sin(this.ph * 2) * .18; if (D < 2) this.touch(1, 1); this.b.rotation.x = st === 'chase' ? .15 : 0; this.b.rotation.z = Math.sin(this.ph * 1.6) * .08;
  }
  golem(dt, D) {
    const b = this.b, A = this.arms; let lift = 0, crouch = 0, walk = 0;
    if (this.st === 'sleep') { crouch = 1.5; if ((D < 20 || this.provoked) && P.alive) { this.st = 'rise'; this.t = 1.6; Snd.p('roar'); shake(.5); UI.toast(this.d.hint, 6000); } }
    else if (this.st === 'rise') { crouch = clamp(this.t / 1.6) * 1.5; if (this.t < 0) { this.st = 'walk'; this.t = 1.5; } }
    else if (this.st === 'walk') { this.turn(this.toP(), 1.7, dt); if (D > 4) { this.move(this.yaw, this.hp < this.max * .5 ? 3.6 : 2.7, dt); walk = 1; } if (this.t < 0) { if (D < 8.5) { this.st = 'wind'; this.t = 1; } else { this.st = 'throw'; this.t = 1; } Snd.p('growl'); } if (!P.alive || Math.hypot(P.pos.x - this.home.x, P.pos.z - this.home.z) > 62) { this.st = 'sleep'; this.hp = this.max; this.provoked = false; } }
    else if (this.st === 'wind') { lift = -2.8 * smooth(1, .2, this.t); if (this.t < 0) { this.st = 'rest'; this.t = 1.9; Snd.p('slam'); shake(.8); this.g.getWorldDirection(_a); waves.push(makeWave(_b.copy(this.pos).addScaledVector(_a, 2.6), 3)); FX.burst(_b.setY(this.pos.y + .5), 40, ['#b9b5a8', '#8d8a80'], 9, .45, .9, 14); } }
    else if (this.st === 'throw') { this.turn(this.toP(), 3, dt); lift = -2.6 * smooth(1, .3, this.t); if (this.t < 0) { this.st = 'rest'; this.t = 1.3; wpos(this.parts[2].n, _a); _a.y += 3; const T = clamp(D / 17, .6, 2), v = new V3((P.pos.x + P.vel.x * T * .5 - _a.x) / T, (P.pos.y + 1 - _a.y) / T + .5 * 16 * T, (P.pos.z + P.vel.z * T * .5 - _a.z) / T); shoot(_a, v, { r: .75, dmg: 3, grav: 16, rock: 1, color: '#8d8a80' }); Snd.p('dodge'); } }
    else { lift = -.1; crouch = .35; if (this.t < 0) { this.st = 'walk'; this.t = rand(1.2, 2.4); } }
    this.pos.y = heightAt(this.pos.x, this.pos.z); b.position.y = damp(b.position.y, 2.6 - crouch, 8, dt); b.rotation.x = damp(b.rotation.x, this.st === 'rest' ? .3 : this.st === 'sleep' ? .5 : lift * -.03, 6, dt); for (const a of A) a.rotation.x = damp(a.rotation.x, lift + (walk ? Math.sin(this.ph * 4 + (a === A[0] ? 0 : Math.PI)) * .4 : 0), 12, dt); this.legs.forEach((l, i) => { l.rotation.x = walk * Math.sin(this.ph * 4 + (i ? 0 : Math.PI)) * .45; }); this.glow.color.setHSL(.48, .85, .55 + Math.sin(this.ph * 5) * .12);
  }
  stun() { if (this.st === 'stun') return; this.st = 'stun'; this.t = 6; this.charging = false; this.fell = false; this.vel.set(0, 0, 0); Snd.p('roar'); }
  steer(t, spd, k, dt) { _b.subVectors(t, this.pos); if (_b.length() > .01) _b.setLength(spd); this.vel.lerp(_b, 1 - Math.exp(-k * dt)); this.pos.addScaledVector(this.vel, dt); }
  dragon(dt, D) {
    const s = this.sc, d = this.d, mad = this.hp < this.max * .45, g0 = floorAt(this.pos.x, this.pos.z), rest = g0 + 1.6 * s, hg = floorAt(this.home.x, this.home.z), cx = this.spawn.x, cz = this.spawn.z, tgt = _a; let fold = 0, flap = 5.5, jaw = 0, look = 0, pitch = 0, roll = 0, yaw0 = this.yaw;
    const out = Math.hypot(P.pos.x - this.home.x, P.pos.z - this.home.z), stay = d.stay || 0; this.gone = out > 88 && !(this.hp < this.hpWas) ? (this.gone || 0) + dt : 0; this.hpWas = this.hp;
    if (stay && this.st === 'home' && P.alive && !this.gone) { this.st = 'circle'; this.t = 2; this.an = Math.atan2(this.pos.z - cz, this.pos.x - cx); Snd.p('roar'); } // back in the fight, wounds and all
    if (!['sleep', 'home'].includes(this.st) && (!P.alive || this.gone > stay)) { this.st = 'home'; this.charging = false; this.provoked = false; }
    if (this.st === 'sleep') { fold = 1; flap = 0; this.pos.y = rest + Math.sin(this.ph * 1.3) * .08; if ((D < (d.wake || 32) || this.provoked) && P.alive) { this.st = 'circle'; this.t = 5; this.an = Math.atan2(this.pos.z - cz, this.pos.x - cx); Snd.p('roar'); shake(1); UI.toast(DRAGON_HINT, 7000); if (d.at === 'bay') { Snd.p('splash'); FX.burst(this.pos, 70, ['#dff6fb', '#8fd8f2'], 13, .7, 1.2, 14); } } }
    else if (this.st === 'home') { tgt.copy(this.spawn).setY(rest + .5); this.steer(tgt, 16, 2, dt); this.turn(Math.atan2(this.vel.x, this.vel.z), 3, dt); if (Math.hypot(this.pos.x - cx, this.pos.z - cz) < 3) { this.st = 'sleep'; this.hp = this.max; this.vel.set(0, 0, 0); } }
    else if (this.st === 'circle') { this.an += dt * (mad ? .62 : .48); tgt.set(cx + Math.cos(this.an) * d.R, hg + d.up + Math.sin(this.ph * .8) * 2.5, cz + Math.sin(this.an) * d.R); this.steer(tgt, mad ? 17 : 14, 1.7, dt); this.turn(Math.atan2(this.vel.x, this.vel.z), 3.4, dt); if (this.t < 0 && this.gone > 4) this.t = .5; /* waits for you */ if (this.t < 0) { if (Math.random() < .6 || this.last === 'swoop') { this.st = 'breath'; this.t = 2.1; this.n = 0; this.ba = Math.atan2(this.pos.x - P.pos.x, this.pos.z - P.pos.z); } else { this.st = 'swoop'; this.t = 4.5; this.dn = 0; Snd.p('screech'); } this.last = this.st; } }
    else if (this.st === 'breath') { // hover, breathe in (weak spot open), then a volley
      flap = 9; tgt.set(P.pos.x + Math.sin(this.ba) * 17, Math.max(P.pos.y + 6.5, g0 + 5 * s), P.pos.z + Math.cos(this.ba) * 17); this.steer(tgt, Math.min(16, tgt.distanceTo(this.pos) * 1.6), 2.6, dt); this.turn(this.toP(), 5, dt); look = 1; pitch = -.25;
      const was = this.charging; this.charging = this.t > .02 && this.t < 1.75; if (this.charging && !was) Snd.p('charge'); if (this.charging) { jaw = .55; wpos(this.throat, _b); const a = rand(TAU); FX.add(_b.x + Math.cos(a) * 2 * s, _b.y + rand(-1, 1), _b.z + Math.sin(a) * 2 * s, -Math.cos(a) * 5, 0, -Math.sin(a) * 5, d.look.glow, .3, .36); }
      if (this.t < 0) { jaw = .75; const n = d.shot.n + (mad ? 2 : 0); if (this.t < -this.n * .24) { this.n++; wpos(this.jaw, _b); _c.copy(P.pos).addScaledVector(P.vel, .35).setY(P.pos.y + .8).sub(_b).setLength(d.shot.speed); _c.x += rand(-1.6, 1.6); _c.z += rand(-1.6, 1.6); shoot(_b, _c, { r: .55 * s, dmg: d.dmg, color: d.shot.color, burn: d.shot.burn, chill: this.type === 'frost' }); Snd.p('fire'); } if (this.n >= n) { this.st = 'circle'; this.an = Math.atan2(this.pos.z - cz, this.pos.x - cx); this.t = mad ? rand(1.6, 3) : rand(3, 5); } }
    }
    else if (this.st === 'swoop') { if (!this.dn) { this.sw = this.toP(); this.dn = 1; } const far = this.dn === 2; if (!far) { this.sw = this.toP(); tgt.set(P.pos.x, P.pos.y + 1.3 * s, P.pos.z); if (D < 7 * s) { this.dn = 2; this.t = Math.min(this.t, 1.3); } } else tgt.set(this.pos.x + Math.sin(this.sw) * 20, this.pos.y + (this.t < .7 ? 9 : 0), this.pos.z + Math.cos(this.sw) * 20); this.steer(tgt, mad ? 27 : 23, far ? 4 : 2.6, dt); this.turn(Math.atan2(this.vel.x, this.vel.z), 6, dt); flap = 2; jaw = .4; _b.copy(P.pos).setY(P.pos.y + 1); if (this.pos.distanceTo(_b) < 2.1 * s) hurt(d.dmg, this.pos); if (d.shot.burn && this.pos.y < g0 + 6 && Math.random() < dt * 9) burnAt(this.pos.x, this.pos.z, 1.7, 3.5); if (this.t < 0) { this.st = 'circle'; this.an = Math.atan2(this.pos.z - cz, this.pos.x - cx); this.t = mad ? rand(1.2, 2.5) : rand(2.5, 4); } }
    else if (this.st === 'stun') { flap = this.fell ? 0 : 14; fold = this.fell ? .8 : 0; this.vel.y -= 26 * dt; this.pos.y += this.vel.y * dt; if (this.pos.y <= rest - .3) { this.pos.y = rest - .3; this.vel.y = 0; if (!this.fell) { this.fell = true; Snd.p('slam'); shake(.9); FX.burst(_b.copy(this.pos).setY(g0 + .5), 50, ['#e9e2cc', '#c9bfa6'], 10, .6, 1, 8); } } jaw = .3; roll = this.fell ? .18 : Math.sin(this.ph * 9) * .3; if (Math.random() < dt * 8) { wpos(this.parts[1].n, _b); FX.add(_b.x + rand(-1, 1), _b.y + 1.5, _b.z + rand(-1, 1), 0, .5, 0, '#ffe14a', .3, .7); } if (this.t < 0) { this.st = 'circle'; this.t = 3; this.vel.set(0, 9, 0); Snd.p('roar'); this.an = Math.atan2(this.pos.z - cz, this.pos.x - cx); } }
    if (!['sleep', 'stun'].includes(this.st)) this.pos.y = Math.max(this.pos.y, g0 + 1.5 * s);
    // pose
    const tr = angDiff(yaw0, this.yaw) / Math.max(dt, .001); this.fold = damp(this.fold, fold, 4, dt); this.fp = (this.fp || 0) + flap * dt; const air = 1 - this.fold, sp = Math.hypot(this.vel.x, this.vel.z); if (!pitch && air > .5) pitch = clamp(-this.vel.y / 22, -.7, .8);
    this.g.rotation.order = 'YXZ'; this.g.rotation.x = damp(this.g.rotation.x, pitch, 4, dt); this.g.rotation.z = damp(this.g.rotation.z, roll || clamp(-tr * .35, -.6, .6) * air, 4, dt);
    for (const [a, o, k] of this.wings) { a.rotation.z = k * (Math.sin(this.fp) * .6 * air + .12 - this.fold * .3); o.rotation.z = k * (Math.sin(this.fp - .9) * .55 * air - this.fold * .25); a.rotation.y = k * this.fold * .75; o.rotation.y = k * this.fold * 1.15; }
    const ly = look * clamp(angDiff(this.yaw, this.toP()), -1, 1), lp = look ? clamp(Math.atan2(this.pos.y + 1 - P.pos.y, D), -.4, 1.1) : 0; this.neck.forEach((n, i) => { const rest0 = this.st === 'sleep' || (this.st === 'stun' && this.fell) ? [.25, .2, .05, 0, -.1][i] : [-.5, -.32, .05, .35, .42][i]; n.rotation.x = damp(n.rotation.x, rest0 + Math.sin(this.ph * 1.7 - i * .6) * .05 + (i > 2 ? lp * .3 : 0), 5, dt); n.rotation.y = damp(n.rotation.y, ly / 5 + Math.sin(this.ph * 1.1 - i * .5) * .05 - clamp(tr * .06, -.12, .12) * -1, 5, dt); });
    this.head.rotation.x = lp * .35 - this.g.rotation.x * .5; this.jaw.rotation.x = damp(this.jaw.rotation.x, jaw, 9, dt); this.tail.forEach((n, i) => { n.rotation.y = Math.sin(this.ph * 1.8 - i * .55) * (.1 + air * .07) + this.fold * .14; n.rotation.x = Math.sin(this.ph * 1.3 - i * .45) * .06 * air + (this.fold > .5 ? (i < 2 ? -.12 : .03) : .03); }); this.legs.forEach((l, i) => { l.rotation.x = damp(l.rotation.x, air > .5 ? .9 : 0, 4, dt); });
    const ch = this.charging ? 1.1 + Math.sin(this.ph * 22) * .2 : 0; this.orb.visible = ch > 0; this.orb.scale.setScalar(ch || .01);
    if (this.type === 'ember' && Math.random() < dt * 14) FX.add(this.pos.x + rand(-2, 2), this.pos.y, this.pos.z + rand(-2, 2), 0, rand(1, 3), 0, pick(['#ff7a1f', '#ffd257']), .25, 1.2); if (this.type === 'frost' && Math.random() < dt * 14) FX.add(this.pos.x + rand(-3, 3), this.pos.y, this.pos.z + rand(-3, 3), 0, -1, 0, '#eafcff', .22, 1.6);
  }
  die() { this.alive = false; this.hp = 0; this.charging = false; if (this.orb) this.orb.visible = false; this.dt = this.d.boss ? 2.6 : .35; Snd.p(this.d.boss ? 'roar' : 'pop'); if (!(this.extra && this.d.boss)) onKill(this.type); }
  dying(dt) {
    this.dt -= dt; const g0 = floorAt(this.pos.x, this.pos.z);
    if (this.d.boss) { if (this.pos.y > g0 + .8) this.pos.y = Math.max(g0 + .8, this.pos.y - 11 * dt); this.g.rotation.z = damp(this.g.rotation.z, .5, 2, dt); if (Math.random() < dt * 40) FX.burst(_b.set(this.pos.x + rand(-3, 3), this.pos.y + rand(0, 2), this.pos.z + rand(-3, 3)), 3, ['#fff', '#ffd257', this.d.look ? this.d.look.glow : '#53f0e0'], 3, .4, 1, -3); if (this.dt < .6) this.g.scale.setScalar(this.sc * Math.max(.01, this.dt / .6)); }
    else this.g.scale.setScalar(this.sc * Math.max(.01, this.dt / .35));
    if (this.dt <= 0) { FX.burst(_b.copy(this.pos).setY(this.pos.y + .8), this.d.boss ? 80 : 22, ['#fff', '#d9c8f0', '#8a7bb0'], this.d.boss ? 12 : 5, .5, .8, 0); spill(this.pos, this.d.coins * (this.guard && !this.d.boss ? 5 : 1), this.d.boss || this.guard ? 4 : Math.random() < .35 ? 1 : 0, this.d.boss || this.guard || Math.random() < .09 ? 1 : 0); this.remove(); }
  }
  remove() { this.alive = false; scene.remove(this.g); this.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.mat.dispose(); const i = foes.indexOf(this); if (i >= 0) foes.splice(i, 1); }
}

// ---------- enemy shots, shockwaves, burning ground ----------
const shotGeo = ball(1, 2), rockGeo = ball(1, 0);
function shoot(from, vel, o) { const m = new THREE.Mesh(o.rock ? rockGeo : shotGeo, o.rock ? new THREE.MeshLambertMaterial({ color: o.color }) : new THREE.MeshBasicMaterial({ color: o.color })); m.position.copy(from); m.scale.setScalar(o.r); m.castShadow = !!o.rock; scene.add(m); shots.push({ m, vel: vel.clone(), life: 6, ...o }); }
function makeWave(p, dmg) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .06, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3c0', transparent: true })); m.position.copy(p); m.position.y = heightAt(p.x, p.z) + .3; scene.add(m); return { m, r: 1, dmg, hit: false }; }
const fireGeo = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
function burnAt(x, z, r, life) { if (heightAt(x, z) < 0 || hazards.length > 26) return; const m = new THREE.Mesh(fireGeo, new THREE.MeshBasicMaterial({ color: '#ff6a1f', transparent: true, opacity: .55, depthWrite: false })); m.position.set(x, heightAt(x, z) + .12, z); m.scale.setScalar(r); scene.add(m); hazards.push({ m, r, life }); }
function updateShots(dt) {
  const me = new V3().copy(P.pos).setY(P.pos.y + .95);
  for (let i = shots.length; i--;) { const s = shots[i], p = s.m.position; if (s.seek && s.life > 2.5) s.vel.lerp(_a.subVectors(me, p).setLength(s.seek), Math.min(1, dt * 1.7)); s.vel.y -= (s.grav || 0) * dt; p.addScaledVector(s.vel, dt); s.life -= dt; if (s.rock) s.m.rotation.x += dt * 6; else FX.add(p.x + rand(-.2, .2), p.y + rand(-.2, .2), p.z + rand(-.2, .2), 0, .4, 0, s.color, s.r * 1.1, .35);
    let end = s.life < 0; if (p.distanceTo(me) < s.r + .55) { hurt(s.dmg, p); if (s.chill) P.chill = 2.5; end = true; } else if (p.y < floorAt(p.x, p.z) + s.r * .3 || (inside && inside.blocked(p.x, p.y, p.z, 0)) || nearCircles(p.x, p.z, c => p.y < c.top && Math.hypot(p.x - c.x, p.z - c.z) < c.r)) { end = true; if (p.distanceTo(me) < 2.2 + s.r) hurt(Math.max(1, s.dmg - 1), p); if (s.burn) burnAt(p.x, p.z, 1.9, 3.5); }
    if (end) { FX.burst(p, 18, s.color, 6, .35, .5); Snd.p(s.rock ? 'slam' : 'land'); scene.remove(s.m); s.m.material.dispose(); shots.splice(i, 1); } }
  for (let i = waves.length; i--;) { const w = waves[i]; w.r += dt * 13; w.m.scale.set(w.r, 1 + w.r * .15, w.r); w.m.material.opacity = clamp(1.3 - w.r / 17); const d = Math.hypot(P.pos.x - w.m.position.x, P.pos.z - w.m.position.z); if (!w.hit && Math.abs(d - w.r) < .9 && P.pos.y < w.m.position.y + .7) { w.hit = true; hurt(w.dmg, w.m.position); } if (w.r > 20) { scene.remove(w.m); w.m.geometry.dispose(); w.m.material.dispose(); waves.splice(i, 1); } }
  for (let i = hazards.length; i--;) { const h = hazards[i]; h.life -= dt; h.m.material.opacity = clamp(h.life) * .55; const p = h.m.position; if (Math.random() < dt * 16) FX.add(p.x + rand(-h.r, h.r) * .7, p.y, p.z + rand(-h.r, h.r) * .7, 0, rand(1.5, 3.2), 0, pick(['#ffb13a', '#ff5a1f']), .4, .6); if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < h.r && P.pos.y < p.y + .8) hurt(1, p); if (h.life < 0) { scene.remove(h.m); h.m.material.dispose(); hazards.splice(i, 1); } }
  for (const [x, z, r] of lava) { if (Math.random() < dt * 2.5 && Math.hypot(P.pos.x - x, P.pos.z - z) < 90) FX.add(x + rand(-r, r) * .7, 42.3, z + rand(-r, r) * .7, 0, rand(1, 4), 0, pick(['#ffb13a', '#ff5a1f']), .4, 1.6); if (Math.hypot(P.pos.x - x, P.pos.z - z) < r && P.pos.y < 42.7) hurt(2, _a.set(x, 42, z)); }
}

// ---------- drops ----------
const coinGeo = merge([part(cyl(.2, .2, .06, 14), '#ffd257', [0, 0, 0], [Math.PI / 2, 0, 0]), part(cyl(.13, .13, .075, 10), '#e0a020', [0, 0, 0], [Math.PI / 2, 0, 0])]), heartGeo = merge([part(ball(.16), '#ff5b57', [.1, .06, 0]), part(ball(.16), '#ff5b57', [-.1, .06, 0]), part(cone(.23, .34, 8), '#ff5b57', [0, -.15, 0], [Math.PI, 0, 0])]);
const flaskGeo = merge([part(ball(.17), '#ff6b7d', [0, 0, 0]), part(cyl(.06, .07, .16, 7), '#dff3f0', [0, .2, 0]), part(cyl(.07, .07, .06, 7), '#8a6038', [0, .3, 0])]);
function spill(p, coins, hearts = 0, flasks = 0) { const n = Math.min(10, Math.max(1, Math.round(coins / 2))), add = (v, h) => { const m = new THREE.Mesh(h === 2 ? flaskGeo : h ? heartGeo : coinGeo, MAT); m.position.copy(p).setY(Math.max(p.y, floorAt(p.x, p.z)) + .8); scene.add(m); const a = rand(TAU), s = rand(1.5, 4.5); drops.push({ m, v: new V3(Math.cos(a) * s, rand(4, 7), Math.sin(a) * s), val: v, heart: h, t: 0 }); }; let left = coins; for (let i = 0; i < n; i++) { const v = i === n - 1 ? left : Math.floor(coins / n); left -= v; if (v) add(v); } for (let i = 0; i < hearts; i++) add(2, 1); for (let i = 0; i < flasks; i++) add(1, 2); }
let luck = 0; // part coins found by a lucky dog
function updateDrops(dt) {
  for (let i = drops.length; i--;) { const d = drops[i], p = d.m.position; d.t += dt; _a.copy(P.pos).setY(P.pos.y + .8); const D = p.distanceTo(_a); if (d.t > .7 && (D < 7 || d.t > 25)) { p.addScaledVector(_b.subVectors(_a, p).normalize(), Math.min(D, (6 + d.t * 5) * dt)); } else { d.v.y -= 16 * dt; p.addScaledVector(d.v, dt); const f = floorAt(p.x, p.z) + .35; if (p.y < f) { p.y = f; d.v.y *= -.4; d.v.x *= .6; d.v.z *= .6; } } d.m.rotation.y += dt * 4;
    if (d.t > .5 && D < .9) { if (d.heart === 2) { S.potions.heal++; Snd.p('heal'); UI.pop(p, 'Potion', 'good'); } else if (d.heart) { S.hp = Math.min(S.maxHp, S.hp + d.val); Snd.p('heal'); } else { S.coins += d.val; if (perk('lucky')) { luck += d.val * .25; const e = Math.floor(luck); S.coins += e; luck -= e; } Snd.p('coin'); } UI.refresh(); scene.remove(d.m); drops.splice(i, 1); } else if (d.t > 60) { scene.remove(d.m); drops.splice(i, 1); } }
}

// ---------- camps keep monsters where they belong ----------
const wanted = type => { const q = QUESTS.find(q => q.foe === type); return S.quests[q?.id]?.s === 1 || (S.bounty && S.bounty.foe === type); };
const camps = Object.keys(FOES).filter(k => FOES[k].at).map(type => ({ type, d: FOES[type], pl: PLACES[FOES[type].at], t: 0, full: false }));
function updateCamps(dt) {
  if (!trained() || inside) return;
  for (const c of camps) { const D = Math.hypot(P.pos.x - c.pl.x, P.pos.z - c.pl.z), mine = foes.filter(f => f.type === c.type && !f.extra), full = Math.ceil(c.d.n * (isNight() && !c.d.boss ? 1.6 : 1));
    if (D > 200) { mine.forEach(f => f.remove()); c.full = false; continue; }
    if (D > 150) continue; if (c.d.boss) { if (!mine.length && wanted(c.type) && D > 25) { const at = { golem: [105, -124], mire: [-22, 212], frost: [-130, -232], ember: [216, -192] }[c.type]; new Foe(c.type, ...at); } continue; }
    c.t -= dt; if (mine.length >= full || (c.full && c.t > 0)) { if (mine.length >= full) c.full = true; continue; }
    for (let k = 0; k < 20; k++) { const a = rand(TAU), r = rand(8, 26), x = c.pl.x + Math.cos(a) * r, z = c.pl.z + Math.sin(a) * r; if (Math.hypot(x - P.pos.x, z - P.pos.z) < 20 || heightAt(x, z) < 1) continue; const f = new Foe(c.type, x, z); if (c.type === 'bat') f.pos.y += 6; pushOut(f.pos, 1); break; } c.t = wanted(c.type) ? 14 : 40; }
}

// ---------- monsters of the far lands ----------
Object.assign(Foe.prototype, {
  stinger(dt, D) { // circles in, lifts its tail, strikes; spits venom from further off
    let run = 0, up = 0; const s = this.st, R = 3.1 * this.sc; if (s === 'idle') run = this.wander(dt, 1.7) ? .5 : 0;
    else if (s === 'chase') { this.turn(this.toP() + Math.sin(this.ph * 2.3) * .5, 6, dt); if (D > R * .8) { this.move(this.yaw, 5.3, dt); run = 1; } if (this.t < 0 && D < R) { this.st = 'wind'; this.t = .6; Snd.p('bones'); } else if (this.t < 0 && D > 9 && D < 22) { this.st = 'spit'; this.t = .8; } }
    else if (s === 'wind') { up = 1; this.turn(this.toP(), 5, dt); if (this.t < 0) { this.st = 'rest'; this.t = 1; this.hit = .18; Snd.p('dodge'); if (D < R * 1.25) hurt(this.d.dmg + (this.guard ? 1 : 0), this.pos); } }
    else if (s === 'spit') { up = .8; this.turn(this.toP(), 6, dt); if (this.t < 0) { this.st = 'rest'; this.t = 1.2; wpos(this.parts[2].n, _a); _c.copy(P.pos).addScaledVector(P.vel, D / 34).setY(P.pos.y + 1).sub(_a).setLength(17); shoot(_a, _c, { r: .24 * Math.sqrt(this.sc), dmg: this.d.dmg, color: '#c8f04a' }); Snd.p('shoot'); } }
    else if (this.t < 0) { this.st = 'chase'; this.t = rand(.8, 2); }
    this.hit = (this.hit || 0) - dt; const c = this.hit > 0 ? .95 : up ? .3 : .52; this.tail.forEach((q, i) => { q.rotation.x = damp(q.rotation.x, i ? c : this.hit > 0 ? .5 : up ? -.6 : -.25, this.hit > 0 ? 30 : 9, dt); q.rotation.y = Math.sin(this.ph * 2 + i * .5) * .07; });
    this.pos.y = floorAt(this.pos.x, this.pos.z); this.legs.forEach((l, i) => { l.rotation.z = Math.sin(this.ph * 20 + i * 1.9) * .26 * run; }); this.claws.forEach((a, i) => { a.rotation.y = Math.sin(this.ph * 3 + i) * .12 + (up ? (i ? .3 : -.3) : 0); });
  },
  yeti(dt, D) { // slow and heavy: pounds the ground up close, throws snowballs from afar
    let run = 0, up = 0, thr = 0; const s = this.st, R = 3.4 * this.sc; if (s === 'idle') run = this.wander(dt, 1.5) ? .5 : 0;
    else if (s === 'chase') { this.turn(this.toP(), 3.6, dt); if (D > R * .75) { this.move(this.yaw, 5, dt); run = 1; } if (this.t < 0 && D < R) { this.st = 'wind'; this.t = .75; Snd.p('growl'); } else if (this.t < 0 && D > 8 && D < 27) { this.st = 'throw'; this.t = .8; } }
    else if (s === 'wind') { up = 1; this.turn(this.toP(), 2.4, dt); if (this.t < 0) { this.st = 'rest'; this.t = 1.3; Snd.p('slam'); shake(.35); this.g.getWorldDirection(_a); _b.copy(this.pos).addScaledVector(_a, 1.6 * this.sc); FX.burst(_b.setY(this.pos.y + .3), 26, ['#ffffff', '#cfe4f2'], 7, .35, .7, 12); if (this.guard) waves.push(makeWave(_b, 3)); if (D < R * 1.3 && P.pos.y < this.pos.y + 1.4) hurt(this.d.dmg + (this.guard ? 1 : 0), this.pos); } }
    else if (s === 'throw') { thr = 1; this.turn(this.toP(), 4, dt); if (this.t < 0) { this.st = 'rest'; this.t = 1.1; _a.copy(this.pos).setY(this.pos.y + 2.9 * this.sc); const T = clamp(D / 18, .5, 1.6); _c.set((P.pos.x + P.vel.x * T * .5 - _a.x) / T, (P.pos.y + 1 - _a.y) / T + 8 * T, (P.pos.z + P.vel.z * T * .5 - _a.z) / T); shoot(_a, _c, { r: .45 * Math.sqrt(this.sc), dmg: 2, grav: 16, rock: 1, chill: 1, color: '#f4fafd' }); Snd.p('dodge'); } }
    else if (this.t < 0) { this.st = 'chase'; this.t = rand(1.1, 2.4); }
    this.pos.y = floorAt(this.pos.x, this.pos.z); const w = Math.sin(this.ph * 7) * run; this.legs[0].rotation.x = w * .6; this.legs[1].rotation.x = -w * .6; this.arms.forEach((a, i) => { a.rotation.x = damp(a.rotation.x, up ? -2.8 : thr && !i ? -2.6 : s === 'rest' ? -.5 : (i ? w : -w) * .7, up || thr ? 8 : 18, dt); }); this.b.rotation.x = damp(this.b.rotation.x, s === 'rest' ? .35 : up ? -.15 : run * .16, 9, dt); this.b.position.y = 1.15 + Math.abs(w) * .06;
  },
  panther(dt, D) { this.hound(dt * (this.st === 'crouch' ? 1.35 : 1.12), D); }
});

// ---------- animals: farm, wild, and the ones that live in the far lands (kinds in beasts.js) ----------
function addAnimal(kind, x, z) { const g = wildAnimal(kind); g.position.set(x, heightAt(x, z), z); g.visible = false; scene.add(g); animals.push({ g, w: WILD[kind], kind, hx: x, hz: z, t: rand(3), yaw: rand(TAU), go: 0, run: 0, ph: rand(9), alt: rand(3, 6), eat: 0 }); }
for (let i = 0; i < 6; i++) addAnimal('sheep', 115 + rand(-18, 18), 118 + rand(-9, 9)); for (let i = 0; i < 5; i++) addAnimal('chicken', rand(-14, 14), rand(8, 20));
(function populate() { // [kind, how many, x, z, spread]
  const herdAt = (kind, n, x, z, s, lo = 1.3, hi = 60) => { for (let i = 0; i < n; i++) for (let k = 0; k < 60; k++) { const a = rand(TAU), r = Math.sqrt(Math.random()) * s, ax = x + Math.cos(a) * r, az = z + Math.sin(a) * r, h = heightAt(ax, az); if (h < lo || h > hi || Math.hypot(...slopeAt(ax, az)) > .5 || nearCircles(ax, az, c => Math.hypot(c.x - ax, c.z - az) < c.r + .9)) continue; addAnimal(kind, ax, az); break; } };
  herdAt('cow', 5, 112, 88, 20); herdAt('cow', 3, -88, 98, 17); herdAt('cow', 3, 66, -72, 16); herdAt('pig', 4, -32, 48, 8); herdAt('goat', 4, 128, -88, 20); herdAt('goat', 3, -118, -92, 20);
  for (const [x, z] of [[52, 52], [-62, -62], [-78, 52], [150, 42], [-24, 112], [96, -52], [-150, 10], [70, 130]]) herdAt('rabbit', 3, x, z, 22);
  for (const [x, z] of [[-115, -25], [55, -135], [-70, 165], [175, -55], [200, 60]]) herdAt('deer', 3, x, z, 24); for (const [x, z] of [[-95, -70], [90, -90], [-160, 80], [160, 110]]) herdAt('fox', 1, x, z, 25);
  herdAt('camel', 5, 490, 92, 26); herdAt('camel', 3, 560, 110, 40); herdAt('fennec', 9, 520, 130, 170); herdAt('reindeer', 5, 0, -440, 38); herdAt('reindeer', 5, -70, -555, 70); herdAt('snowhare', 10, -60, -530, 150); herdAt('penguin', 5, 25, -490, 30); herdAt('penguin', 6, -60, -555, 240, 1.3, 9);
  herdAt('capybara', 6, -434, 108, 26); herdAt('monkey', 9, -520, 165, 110); herdAt('parrot', 9, -520, 165, 130);
})();
function updateAnimals(dt) {
  for (const n of animals) {
    const g = n.g, p = g.position, w = n.w, D = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); g.visible = D < 125 && !inside; if (!g.visible || D > 95) continue; n.t -= dt; if (n.run > 0) n.run -= dt;
    if (w.shy && D < w.shy * (P.spd > 5 ? 1 : .55) && n.run <= .4) { n.run = rand(1.6, 2.8); n.t = n.run; n.yaw = Math.atan2(p.x - P.pos.x, p.z - P.pos.z) + rand(-.5, .5); }
    if (n.t < 0) { n.t = rand(1.5, 5); n.go = w.fly || Math.random() < .5; n.eat = !n.go && w.graze && Math.random() < .7; n.yaw = Math.hypot(p.x - n.hx, p.z - n.hz) > w.roam ? Math.atan2(n.hx - p.x, n.hz - p.z) + rand(-.4, .4) : rand(TAU); if (Math.random() < .06 && D < 22 && w.voice) Snd.p(w.voice); }
    const go = n.run > 0 ? w.run : n.go ? w.fly ? 4 : w.hop ? 2.2 : w.waddle ? .7 : .9 : 0;
    if (go) { const x = p.x + Math.sin(n.yaw) * go * dt, z = p.z + Math.cos(n.yaw) * go * dt; if (!w.fly && (heightAt(x, z) < .7 || Math.abs(heightAt(p.x + Math.sin(n.yaw), p.z + Math.cos(n.yaw)) - heightAt(p.x, p.z)) > 1)) n.yaw += 2.2; else { p.x = x; p.z = z; if (!w.fly) pushOut(p, .4); } }
    n.ph += dt * (w.hop ? go ? 9 + go * .5 : 0 : go * (go > 4 ? 2.2 : 6)); const s = Math.sin(n.ph), y = heightAt(p.x, p.z); g.rotation.y += angDiff(g.rotation.y, n.yaw) * Math.min(1, dt * (n.run > 0 ? 10 : 5));
    if (w.fly) { p.y = Math.max(y, 0) + n.alt + Math.sin(n.ph * .13) * 1.2; g.wings[0].rotation.z = Math.sin(now * 13 + n.alt) * .75; g.wings[1].rotation.z = -g.wings[0].rotation.z; }
    else if (w.hop) { p.y = y + Math.abs(s) * (go ? .1 + go * .025 : 0); g.b.rotation.x = go ? -Math.cos(n.ph) * .22 * Math.sign(s) : 0; }
    else { p.y = y + Math.abs(s) * (go ? .03 : 0); if (w.waddle) g.rotation.z = go ? s * .16 : 0; const fast = go > 5; g.legs.forEach((l, i) => { l.rotation.x = go ? Math.sin(n.ph + (fast ? [0, .5, Math.PI, Math.PI + .5][i] : i % 3 ? Math.PI : 0)) * (fast ? .75 : .45) : 0; }); }
    if (g.head) g.head.rotation.x = damp(g.head.rotation.x, n.eat && n.run <= 0 ? .75 + Math.sin(now * 5 + n.alt) * .06 : 0, 4, dt); if (g.tail) g.tail.rotation.y = Math.sin(now * 2.2 + n.alt * 3) * .25;
  }
}
