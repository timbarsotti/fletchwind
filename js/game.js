'use strict';
// Game: player, camera, input, lessons, quests, main loop.
const canvas = $('view');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('play').textContent = 'Cannot start'; $('err').textContent = 'This browser could not start 3D graphics (WebGL 2). Turn on hardware acceleration in its settings, then reload.'; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const camera = new THREE.PerspectiveCamera(62, 1, .1, 1500);
let mode = 'title', stop = 0, shakeAmt = 0, now = 0, quality = isTouch ? 1 : 2;
const cam = { yaw: 0, pitch: -.12, dist: 5.6, side: .35, fov: 62, pos: new V3() };
const QUAL = [{ px: .75, grass: 14000, shadow: false }, { px: 1, grass: 30000, shadow: true }, { px: 1.5, grass: GRASS_MAX, shadow: true }];
function setQuality(q) { quality = q; const o = QUAL[q]; renderer.setPixelRatio(Math.min(devicePixelRatio, o.px)); grass.geometry.instanceCount = o.grass; sun.castShadow = o.shadow; resize(); }
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); FX.mat.uniforms.uS.value = innerHeight * renderer.getPixelRatio() * .8; }
addEventListener('resize', resize);
const shake = a => { if (!calm) shakeAmt = Math.min(1.2, shakeAmt + a); };
const cross = c => { const e = $('cross').classList; e.add('hit'); clearTimeout(cross.t); cross.t = setTimeout(() => e.remove('hit'), c ? 260 : 130); };

// ---------- player ----------
const P = { j: null, lift: 0, ride: null, lamp: false, pos: new V3(6, 0, 13), vel: new V3(), yaw: Math.PI, ground: true, alive: true, st: 100, tired: false, inv: 0, roll: 0, rollA: 0, draw: 0, glide: false, ph: 0, spd: 0, cool: 0, chill: 0, air: 0, safe: new V3(6, 10, 13), fallV: 0, climb: false, swim: false };
function onBow() { if (P.bow) { P.hand.remove(P.bow); } const b = bowNow(); P.bow = makeBow(b.color, b.tip, b.size, b.spikes); P.hand.add(P.bow); }
buildBody(); herd = HORSES.map(d => new Horse(d));
const input = { x: 0, y: 0, sprint: false, draw: false, aim: false, cancel: false };
const keys = new Set();

function hurt(d, from) {
  if (mode !== 'play' || !P.alive || P.inv > 0) return; if (P.roll > 0) { if (!P.dodged) { P.dodged = true; UI.pop(_c.copy(P.pos).setY(P.pos.y + 2), 'Dodged', 'good'); } return; }
  S.hp -= soften(d); P.inv = 1; P.draw *= .3; Snd.p('hurt'); shake(.45); P.hurtT = .45; const a = Math.atan2(P.pos.x - from.x, P.pos.z - from.z); if (P.ride) P.ride.spd *= .6; else { P.vel.set(Math.sin(a) * 7, 4.5, Math.cos(a) * 7); P.ground = false; P.glide = false; P.knock = .3; } UI.refresh(); if (S.hp > 0 && S.hp <= 4 && (S.potions.heal || S.potions.great)) tip('potion', 'Low on hearts. Press R to drink a healing potion.'); if (S.hp <= 0) fallDown();
}
function landHurt(v) { P.inv = 0; const d = soften(Math.min(8, Math.floor((v - 17) / 3.5)) * (gearFeet().fall || 1)); S.hp -= d; Snd.p('hurt'); shake(.6); P.hurtT = .4; UI.refresh(); if (S.hp <= 0) fallDown(); }
function fallDown() {
  if (P.ride) dismount();
  S.hp = 0; P.alive = false; UI.refresh(); Snd.p('down'); $('boss').hidden = true; const lost = Math.floor(S.coins * .1);
  setTimeout(() => { $('fallT').textContent = 'You fell'; $('fallP').textContent = lost ? `Someone carried you home to the inn. ${lost} coins slipped out of your pocket on the way.` : 'Someone carried you home to the inn.'; $('fall').hidden = false; setMode('dead'); $('fallB').onclick = () => { S.coins -= lost; $('fall').hidden = true; goHome(); setMode('play'); }; $('fallB').focus({ preventScroll: true }); }, 1500);
}
function goHome() { if (P.ride) dismount(); if (inside) setRoom(null); P.lamp = false; cam.py = undefined; S.hp = S.maxHp; P.alive = true; P.pos.set(-1, 0, 13); P.pos.y = heightAt(-1, 13); P.vel.set(0, 0, 0); P.st = S.maxSt; P.inv = 1; P.glide = false; P.draw = 0; P.g.rotation.set(0, 0, 0); for (const f of [...foes]) if (f.alive) f.remove(); for (const c of camps) c.full = false; for (const s of shots.splice(0)) scene.remove(s.m); for (const h of hazards.splice(0)) scene.remove(h.m); UI.refresh(); save(); }

function useSt(n) { P.st -= buffOn('hardy') ? n / 2 : n; P.stT = .5; if (P.st <= 0) { P.st = 0; P.tired = true; } }
const camF = out => out.set(-Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), -Math.cos(cam.yaw) * Math.cos(cam.pitch));
const canAct = () => mode === 'play' && P.alive;
function jump() {
  if (!canAct() || P.roll > 0) return; if (P.ride) return riseHorse();
  if (P.swim) return; if (P.ground) { P.vel.y = P.climb ? 6 : 8.6; P.ground = false; P.air = 0; Snd.p('jump'); if (P.climb) useSt(14); }
  else if (P.glide) P.glide = false; else if (trained() && !P.tired && P.air > .12) { P.glide = true; Snd.p('glide'); }
}
function dodge() { if (!canAct() || P.ride || !P.ground || P.roll > 0 || P.tired || P.swim) return; let a = P.yaw; if (input.x || input.y) a = Math.atan2(-Math.sin(cam.yaw) * input.y + Math.cos(cam.yaw) * input.x, -Math.cos(cam.yaw) * input.y - Math.sin(cam.yaw) * input.x); P.roll = .48; P.rollA = a; P.dodged = false; P.draw = 0; useSt(13); Snd.p('dodge'); }
function cycleArrow(n) { const own = AK.filter(k => k === 'wood' || S.ammo[k] > 0); S.arrow = n !== undefined ? (S.ammo[AK[n]] > 0 || n === 0 ? AK[n] : S.arrow) : own[(own.indexOf(S.arrow) + 1) % own.length]; UI.refresh(); Snd.p('step'); }

function aimAt() { // where the crosshair points: first monster, mark or ground along the view ray
  const d = camF(new V3()), o = cam.pos, near = P.pos.distanceTo(o) + 1.2, start = o.clone().addScaledVector(d, near); let t = 95; const f = castFoes(start, d, 110, .1); if (f) t = Math.min(t, f.t);
  for (const m of marks) if (!m.off) { const k = segSphere(start, d, 110, m.at(_b), m.disc ? .95 : m.r); if (k >= 0) t = Math.min(t, k); } for (let k = 2; k < t; k += 1.5) { _b.copy(start).addScaledVector(d, k); if (_b.y < heightAt(_b.x, _b.z) || (inside && inside.blocked(_b.x, _b.y, _b.z, 0))) { t = k; break; } }
  if (lead.on) { const k = _b.copy(lead.A).sub(start).dot(d); if (k > 0 && !(f && f.t < k - 3) && _c.copy(start).addScaledVector(d, k).distanceTo(lead.A) < lead.r + 1.5) t = k; } // judge depth by the lead marker
  return start.addScaledVector(d, Math.max(t, 3));
}
const bowPos = out => out.set(P.pos.x - Math.sin(cam.yaw) * .55 + Math.cos(cam.yaw) * .12, P.pos.y + 1.45 + P.lift, P.pos.z - Math.cos(cam.yaw) * .55 - Math.sin(cam.yaw) * .12);
// lead marker: where to aim so the arrow meets a moving target, drop included
const lead = { on: false, A: new V3(), C: new V3(), r: 1, key: null, hot: false };
const leadPart = f => (f.charging && f.parts.find(p => p.throat)) || (f.d.dragon ? f.parts.find(p => p.r === 1.45) : f.parts[0]);
function trackFoes(dt) { for (const f of foes) { if (!f.trkPos) { f.trkPos = f.pos.clone(); f.trkVel = new V3(); f.trkAcc = new V3(); continue; } const v = f.pos.clone().sub(f.trkPos).divideScalar(dt); f.trkPos.copy(f.pos); const k = 1 - Math.exp(-14 * dt), was = f.trkVel.clone(); f.trkVel.lerp(v, k); f.trkAcc.lerp(was.subVectors(f.trkVel, was).divideScalar(dt), 1 - Math.exp(-6 * dt)).clampLength(0, 22); } }
function updateLead(dt) {
  if (dt > 0) trackFoes(dt); const el = $('lead'), was = lead.key; lead.on = false; lead.key = null;
  if (opt.lead && P.aiming && mode === 'play') {
    const d = camF(new V3()), c = new V3(); let best = .88, ahead = null;
    const consider = (key, r, fn) => { fn(0, c); const far = c.distanceTo(cam.pos), s = _c.copy(c).sub(cam.pos).normalize().dot(d) + (key === was ? .015 : 0); if (far < 95 && s > best) { best = s; ahead = fn; lead.key = key; lead.r = r; lead.C.copy(c); } };
    for (const m of marks) if (!m.off && m.ahead) consider(m, m.r, m.ahead);
    for (const f of foes) { if (!f.alive || !f.trkVel || f.st === 'sleep' || (!f.d.dragon && f.type !== 'bat' && f.trkVel.length() < 1.5)) continue; const p = leadPart(f), at = wpos(p.n, new V3()); consider(f, p.r * f.sc, (T, o) => o.copy(at).addScaledVector(f.trkVel, T).addScaledVector(f.trkAcc, .5 * T * T)); }
    if (ahead) {
      const o = bowPos(new V3()), v = launchSpeed(bowNow(), P.draw > 0 ? P.draw : 1), A = lead.A; let T = lead.C.distanceTo(o) / v; for (let i = 0; i < 8; i++) { ahead(T, A); A.y += .5 * ARROW_G * T * T; T = A.distanceTo(o) / v; }
      lead.on = true; const k = _b.copy(A).sub(cam.pos).dot(d); lead.hot = k > 0 && _b.copy(cam.pos).addScaledVector(d, k).distanceTo(A) < lead.r * .85;
      camera.updateMatrixWorld(); const [x, y, ok] = UI.project(A), [x0, y0, ok0] = UI.project(lead.C); if (ok && ok0) { const l = Math.hypot(x - x0, y - y0), q = Math.max(0, 1 - 15 / (l || 1)); $('leadL').setAttribute('d', l > 17 ? `M${x0} ${y0}L${x0 + (x - x0) * q} ${y0 + (y - y0) * q}` : ''); $('leadM').setAttribute('transform', `translate(${x} ${y})`); el.classList.toggle('hot', lead.hot); } else lead.on = false;
    }
  }
  el.style.display = lead.on ? 'block' : 'none';
}
function release() {
  if (P.draw <= 0 || !canAct()) { P.draw = 0; return; } const b = bowNow(), free = !trained() || trial.on; let k = S.arrow; if (!free && S.ammo[k] <= 0) k = S.arrow = 'wood'; if (!free && S.ammo[k] <= 0) { UI.toast("Out of arrows. The barrel at Wren's range refills plain ones for free."); Snd.p('no'); P.draw = 0; return; }
  const from = bowPos(new V3()), dir = aimAt().sub(from).normalize(); for (let i = 0; i < b.n; i++) { const d = dir.clone().applyAxisAngle(UP, (i - (b.n - 1) / 2) * .035); looseArrow(k, from, d, b, P.draw); } if (!free) S.ammo[k]--; if (S.ammo[k] <= 0 && k !== 'wood') { S.arrow = 'wood'; if (!free) UI.toast(`That was the last ${ARROWS[k].name.toLowerCase()} arrow.`); } Snd.p('shoot'); P.draw = 0; P.cool = .1; P.kick = .12; UI.refresh();
}
// arrow arc preview
const guide = (function () { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(90), 3)); const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.arc(16, 16, 14, 0, TAU); cx.fill(); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff', map: new THREE.CanvasTexture(cv), size: .14, transparent: true, opacity: .75, depthWrite: false })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();
function drawGuide() { guide.visible = P.draw > .2 && (opt.guide || !trained()) && mode === 'play'; if (!guide.visible) return; const p = bowPos(new V3()), b = bowNow(), v = aimAt().sub(p).normalize().multiplyScalar(launchSpeed(b, P.draw)), a = guide.geometry.attributes.position, dt = 1.3 / v.length(); for (let i = 0; i < 30; i++) { for (let k = 0; k < 2; k++) { v.y -= ARROW_G * dt; p.addScaledVector(v, dt); } a.setXYZ(i, p.x, p.y, p.z); } a.needsUpdate = true; }

function updatePlayer(dt, rdt) {
  if (P.ride) return updateRide(dt, rdt);
  const g0 = heightAt(P.pos.x, P.pos.z), drawing = input.draw && canAct() && !P.swim && P.roll <= 0 && P.cool <= 0, aiming = (drawing || (input.aim && canAct())) && !P.swim; P.aiming = aiming; P.cool -= rdt; P.inv -= dt; P.stT = (P.stT || 0) - dt; P.chill -= dt; P.hurtT = (P.hurtT || 0) - dt; P.knock = (P.knock || 0) - dt;
  if (drawing) { if (P.draw === 0) Snd.p('draw'); P.draw = Math.min(1, P.draw + rdt / bowNow().draw); if (P.glide) P.glide = false; }
  P.slowmo = aiming && !P.ground && P.air > .1 && !P.tired && !P.swim && P.pos.y - g0 > 1; if (P.slowmo) useSt(20 * rdt);
  let ix = canAct() ? input.x : 0, iy = canAct() ? input.y : 0; const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; } const mx = Math.cos(cam.yaw) * ix - Math.sin(cam.yaw) * iy, mz = -Math.sin(cam.yaw) * ix - Math.cos(cam.yaw) * iy, ml = Math.min(1, l), [sx, sz] = slopeAt(P.pos.x, P.pos.z), steep = Math.hypot(sx, sz);
  let sprint = input.sprint && ml > .3 && !aiming && !P.tired, sp = (sprint ? 10.4 : aiming ? 3 : 6.2) * (gearFeet().run || 1) * (buffOn('quick') ? 1.15 : 1); if (P.chill > 0) sp *= .6; P.climb = false; P.swim = g0 < -1.15 && P.pos.y < -.9;
  if (P.swim) { sp = sprint ? 5 : 3.2; useSt(dt * (ml > .1 ? 7 : 3) * (sprint ? 1.8 : 1)); if (P.tired) { S.hp = Math.max(1, S.hp - 2); UI.refresh(); UI.toast('You ran out of breath and washed back ashore.'); P.pos.copy(P.safe); P.vel.set(0, 0, 0); P.st = S.maxSt * .5; P.tired = false; Snd.p('splash'); return; } }
  else if (P.ground && ml > .1) { const up = (sx * mx + sz * mz) / (ml || 1); if (up > 1.12) { if (!P.tired) { P.climb = true; sp = P.chill > 0 ? 1.7 : 2.9; useSt(dt * 15); sprint = false; } else sp = 0; } else if (up > 0) sp *= 1 - up * .38; }
  if (sprint && P.ground && !P.swim) useSt(dt * 13); P.sprint = sprint;
  if (P.roll > 0) { P.roll -= dt; P.vel.x = Math.sin(P.rollA) * 11.5; P.vel.z = Math.cos(P.rollA) * 11.5; P.yaw = P.rollA; }
  else if (P.knock <= 0) { const k = P.ground || P.swim ? 12 : P.glide ? 2.2 : 3.5, ts = P.glide ? 10.5 : sp; P.vel.x = damp(P.vel.x, mx * ts, k, dt); P.vel.z = damp(P.vel.z, mz * ts, k, dt); if (P.glide && ml < .1) { P.vel.x = damp(P.vel.x, Math.sin(P.yaw) * 6, 1.5, dt); P.vel.z = damp(P.vel.z, Math.cos(P.yaw) * 6, 1.5, dt); } }
  if (P.ground && P.tired && steep > 1.15) { P.vel.x -= sx * 22 * dt; P.vel.z -= sz * 22 * dt; }
  if (!P.alive) { P.vel.x *= .9; P.vel.z *= .9; }
  P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt; pushOut(P.pos, .38);
  // training keeps you at the range, the sea keeps you on the island
  const R = Math.hypot(P.pos.x, P.pos.z); if (!trained() && !inside && R > 50) { P.pos.x *= 50 / R; P.pos.z *= 50 / R; if (now > (P.warn || 0)) { P.warn = now + 5; UI.toast('Finish your training with Wren before you head out.'); } } if (!inside && (!trained() || trial.on) && P.pos.x > 31.4) P.pos.x = 31.4; if (!inside) keepIn(P.pos);
  const g = heightAt(P.pos.x, P.pos.z);
  if (P.swim || (g < -1.15 && P.pos.y <= -1)) { if (!P.wet) { P.wet = true; Snd.p('splash'); FX.burst(_a.copy(P.pos).setY(.1), 24, '#dff6fb', 5, .3); } P.pos.y = damp(P.pos.y, -1.05 + Math.sin(now * 2) * .05, 6, dt); P.vel.y = 0; P.ground = false; P.glide = false; P.air = 0; if (g > -1.1) { P.pos.y = g; P.ground = true; P.swim = false; } }
  else {
    P.wet = false;
    if (P.ground) { if (g > P.pos.y - .75 || steep > 1) { P.pos.y = g; P.vel.y = 0; } else { P.ground = false; P.air = 0; } }
    if (!P.ground) {
      P.air += dt; if (P.glide) { P.vel.y = damp(P.vel.y, -2.1, 5, dt); useSt(dt * 6.5); if (P.tired) P.glide = false; } else P.vel.y = Math.max(-42, P.vel.y - 22 * dt); P.pos.y += P.vel.y * dt; if (inside) { const top = inside.ceil(P.pos.x, P.pos.z) - 1.9; if (P.pos.y > top) { P.pos.y = Math.max(g, top); P.vel.y = Math.min(0, P.vel.y); } }
      if (P.pos.y <= g) { const v = -P.vel.y; P.pos.y = g; P.vel.y = 0; P.ground = true; if (P.air > .25) { Snd.p('land'); FX.burst(_a.copy(P.pos), 6, '#e6dcc0', 2, .25, .4, 1); } P.glide = false; P.air = 0; if (v > 21 && canAct()) landHurt(v); }
    }
    if (P.ground && g > .6 && steep < .7) P.safe.copy(P.pos);
  }
  if (P.stT <= 0 && (P.ground || P.swim === false) && !P.glide && P.ground) { P.st = Math.min(S.maxSt, P.st + 34 * dt); if (P.tired && P.st > S.maxSt * .35) P.tired = false; }

  // facing and animation
  const hs = Math.hypot(P.vel.x, P.vel.z); P.spd = hs; if (aiming) P.yaw += angDiff(P.yaw, cam.yaw + Math.PI) * (1 - Math.exp(-16 * rdt)); else if (hs > .6 && P.knock <= 0) P.yaw += angDiff(P.yaw, Math.atan2(P.vel.x, P.vel.z)) * (1 - Math.exp(-11 * dt));
  const j = P.j, was = P.ph; P.ph += hs * dt * (P.climb ? 3.2 : 1.45); if (P.ground && Math.floor(P.ph / Math.PI) !== Math.floor(was / Math.PI) && hs > 1) { Snd.p('step'); if (sprint) FX.burst(P.pos, 3, '#e6dcc0', 1.2, .22, .4, 0); }
  walkPose(j, P.ph, clamp(hs / 8, 0, 1.1) * (P.ground || P.swim ? 1 : .2), now); P.g.position.copy(P.pos); P.g.rotation.set(0, P.yaw, 0, 'YXZ'); P.scarf.rotation.x = .15 + clamp(hs / 11) * 1.1 + Math.sin(now * 9) * .07 * clamp(hs / 5) + (P.glide ? .3 : 0); P.glider.visible = P.glide;
  if (P.roll > 0) { const k = 1 - P.roll / .48; P.g.rotation.x = k * TAU; P.g.position.y += .75 * Math.sin(k * Math.PI); const c = .8; P.g.position.y += c * (1 - Math.cos(k * TAU)) * .5; j.legL.rotation.x = j.legR.rotation.x = -1.7; j.shinL.rotation.x = j.shinR.rotation.x = 2; j.torso.rotation.x = .8; }
  else if (P.swim) { P.g.rotation.x = .9 * clamp(hs / 3); j.armL.rotation.x = -2.2 + Math.sin(now * 5) * .8; j.armR.rotation.x = -2.2 - Math.sin(now * 5) * .8; j.legL.rotation.x = Math.sin(now * 9) * .4; j.legR.rotation.x = -Math.sin(now * 9) * .4; }
  else if (P.glide) { j.armL.rotation.set(-2.95, 0, .2); j.armR.rotation.set(-2.95, 0, -.2); j.foreL.rotation.x = j.foreR.rotation.x = -.15; P.g.rotation.x = .22; j.legL.rotation.x = .35 + Math.sin(now * 2) * .1; j.legR.rotation.x = .2; j.shinL.rotation.x = .5; j.shinR.rotation.x = .7; }
  else if (!P.ground) { j.legL.rotation.x = -.7; j.legR.rotation.x = .3; j.shinL.rotation.x = 1.1; j.shinR.rotation.x = .7; j.armL.rotation.set(-.5, 0, .7); j.armR.rotation.set(-.5, 0, -.7); }
  else if (P.climb) { P.g.rotation.x = -.25; j.armL.rotation.x = -2.4 + Math.sin(P.ph) * .6; j.armR.rotation.x = -2.4 - Math.sin(P.ph) * .6; j.head.rotation.x = -.4; }
  finishPose(dt, rdt, 0);
}
function finishPose(dt, rdt, twist) { // bow arm, flicker and tint, shared by walking and riding; twist turns the torso toward the aim
  const j = P.j, aiming = P.aiming;
  P.pose = damp(P.pose || 0, aiming ? 1 : 0, 14, rdt); P.kick = Math.max(0, (P.kick || 0) - rdt);
  if (P.pose > .02) { const w = P.pose, tw = -.95 * w, mixR = (o, x, y, z) => { o.rotation.x = lerp(o.rotation.x, x, w); o.rotation.y = lerp(o.rotation.y, y, w); o.rotation.z = lerp(o.rotation.z, z, w); }; j.torso.rotation.set(0, tw + twist * w, 0); mixR(j.armL, -Math.PI / 2 - cam.pitch, .5, 0); mixR(j.foreL, 0, 0, 0); mixR(j.armR, -1.42 - cam.pitch * .6, .75 - P.draw * 2.1, 0); mixR(j.foreR, -.5 - P.draw * 1.75, 0, 0); mixR(j.head, -cam.pitch * .7, .95, 0); }
  P.bow.pull(P.draw); for (const k of AK) { const m = P.nock[k]; m.visible = P.pose > .5 && k === S.arrow && P.cool <= 0; if (m.visible) m.position.set(0, .16 + P.draw * .46 - .4, 0); }
  if (P.nock[S.arrow].visible) P.nock[S.arrow].rotation.x = Math.PI / 2;
  P.g.visible = P.inv > 0 && P.alive && mode === 'play' && P.hurtT < .1 ? Math.floor(now * 14) % 2 === 0 : true; if (!P.alive) { P.g.rotation.x = -Math.min(1.5, (P.dead = (P.dead || 0) + dt * 4)); } else P.dead = 0; j.mat.emissive.set(P.hurtT > .25 ? '#a02020' : P.chill > 0 ? '#1c4a68' : '#000');
}

function updateCamera(rdt) {
  if (mode === 'design') return Design.camera();
  if (mode === 'title') { const a = now * .045 + 2.2; cam.pos.set(Math.cos(a) * 46, 27 + Math.sin(now * .1) * 2, Math.sin(a) * 46); camera.position.copy(cam.pos); camera.lookAt(0, 14, 0); if (camera.fov !== 55) { camera.fov = 55; camera.updateProjectionMatrix(); } return; }
  const z = P.pose || 0; cam.dist = damp(cam.dist, z > .4 ? (P.ride ? 3.7 : 2.95) : P.glide ? 7.5 : P.ride ? 7.2 : inside ? 4.4 : 5.4, 9, rdt); cam.side = damp(cam.side, z > .4 ? .95 : .3, 9, rdt); const fov = P.draw > .05 ? lerp(56, 44, P.draw) : P.aiming ? 50 : P.sprint ? 67 : 62; cam.fov = damp(cam.fov, fov, 9, rdt); if (Math.abs(camera.fov - cam.fov) > .02) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
  const f = camF(_a), rx = Math.cos(cam.yaw) * cam.side, rz = -Math.sin(cam.yaw) * cam.side; cam.py = !(Math.abs(cam.py - P.pos.y) < 6) ? P.pos.y : damp(cam.py, P.pos.y, 18, rdt); const px = P.pos.x + rx, py = cam.py + (P.swim ? 1.9 : 1.58) + P.lift, pz = P.pos.z + rz; let d = .4;
  for (; d < cam.dist; d += .2) { const x = px - f.x * d, y = py - f.y * d, zz = pz - f.z * d; if (y < Math.max(heightAt(x, zz), 0) + .28 || (inside && inside.blocked(x, y, zz, .4)) || (d > .9 && boxes.some(b => { if (b.soft) return false; const dx = x - b.x, dz = zz - b.z; return y < b.top - .5 && Math.abs(dx * b.c - dz * b.s) < b.hw + .25 && Math.abs(dx * b.s + dz * b.c) < b.hd + .25; }))) { d -= .2; break; } } d = clamp(d, .35, cam.dist);
  cam.pos.set(px - f.x * d, py - f.y * d, pz - f.z * d); camera.position.copy(cam.pos); if (shakeAmt > 0) { shakeAmt = Math.max(0, shakeAmt - rdt * 1.9); const k = shakeAmt * shakeAmt * .28; camera.position.x += rand(-k, k); camera.position.y += rand(-k, k); camera.position.z += rand(-k, k); }
  camera.lookAt(_b.copy(camera.position).add(f)); if (d < 1.1) P.g.visible = false;
}

// ---------- lessons at the range ----------
const trial = { on: false, t: 0, n: 0 };
const praise = r => r < .22 ? ['Bullseye!', 'crit'] : r < .5 ? ['Good shot', 'good'] : ['Hit', ''];
function clearMarks() { for (const m of marks.splice(0)) scene.remove(m.g); }
function addTarget(x, z, slide = 0, speed = 0) {
  const g = makeTarget(); g.position.set(x, heightAt(x, z), z); g.rotation.y = -Math.PI / 2; scene.add(g); if (slide) { const r = mesh([part(box(slide * 2 + 1.6, .12, .3), '#6b4a35', [0, .06, 0])]); r.position.set(x, heightAt(x, z), z); r.rotation.y = Math.PI / 2; scene.add(r); marks.push({ g: r, off: true, tick() { } }); }
  const m = { g, disc: 1, r: .98, off: false, fall: 0, ph: rand(TAU), at: o => wpos(g.face, o), ahead: slide ? (T, o) => { wpos(g.face, o); o.z += (Math.sin(m.ph + T * speed) - Math.sin(m.ph)) * slide; return o; } : null, stick: a => { g.face.attach(a); }, tick(dt) { if (slide && !m.off) { m.ph += dt * speed; g.position.z = z + Math.sin(m.ph) * slide; } if (m.off && m.fall < 1) { m.fall = Math.min(1, m.fall + dt * 2); g.face.rotation.x = -1.35 * smooth(0, 1, m.fall); } g.updateMatrixWorld(true); }, hit(r, p) { m.off = true; const [t, c] = praise(r); UI.pop(p, t, c); Snd.p(r < .22 ? 'crit' : 'thunk'); cross(r < .22); FX.burst(p, 14, ['#dcb653', '#f7efdc'], 4, .16); if (r < .22) { S.coins += 2; Snd.p('coin'); UI.refresh(); } score(); } }; marks.push(m);
}
const BC = ['#e8505b', '#2f8fc4', '#f08bb4', '#4fb7b0'];
function addBogey(speed, wild = 0) {
  const path = (a, rise, o) => o.set(57 + Math.sin(a * m.w + 1) * 13, 10 + (11.5 + m.hy + Math.sin(a * 2.3) * (1.4 + wild * 2.4)) * smooth(0, 1, rise), 6 + Math.cos(a) * 21), g = makeBogey(pick(BC)), m = { g, r: .95, ahead: (T, o) => path(m.a + T * m.sp / 16, Math.min(1, (m.rise || 0) + T * .6), o), off: false, a: rand(TAU), t: 0, sp: speed * rand(.85, 1.15), w: rand(.8, 1.3), hy: rand(-2, 3.5), at: o => o.copy(g.position), tick(dt) { if (m.off) { m.t -= dt; if (m.t < 0 && m.again()) { m.off = false; g.visible = true; m.a += 2; m.rise = 0; } return; } m.a += dt * m.sp / 16; m.rise = Math.min(1, (m.rise || 0) + dt * .6); const { x, y, z } = path(m.a, m.rise, _a); _a.sub(g.position); if (_a.lengthSq() > 1e-6) g.rotation.set(clamp(-_a.y * 2, -.5, .5), Math.atan2(_a.x, _a.z), Math.sin(m.a * 2) * .25, 'YXZ'); g.position.set(x, y, z); const f = Math.sin(now * 13 + m.w * 9) * .7; g.wings[0].rotation.z = f; g.wings[1].rotation.z = -f; }, again: () => trial.on || S.stage === 'l3', hit(r, p) { m.off = true; m.t = 1; g.visible = false; FX.burst(p, 34, ['#e3bf62', '#f7efdc', '#e8505b'], 6, .26, 1.1, 5); Snd.p('pop'); cross(1); UI.pop(p, 'Bogey down!', 'crit'); if (trial.on) { trial.n++; } else score(); } }; g.position.set(57, 10, 6); scene.add(g); marks.push(m);
}
const NEED = { l1: 5, l2: 3, l3: 6 };
function startLesson(st) {
  S.stage = st; S.hits = 0; clearMarks();
  if (st === 'l1') for (const [x, z] of [[42, 5], [48, -5], [54, 14], [62, 1], [70, 9]]) addTarget(x, z); else if (st === 'l2') { addTarget(45, 6, 5, 1); addTarget(53, 6, 9, .85); addTarget(63, 6, 11, 1.1); } else if (st === 'l3') { addBogey(5); addBogey(6); addBogey(7.5); } save();
}
function score() {
  S.hits++; if (S.hits < NEED[S.stage]) return; Snd.p('quest'); const st = S.stage; S.stage = st + 'x'; setTimeout(() => { S.stage = st; const go = () => { if (mode !== 'play') return setTimeout(go, 400); lessonDone(st); }; go(); }, 1300);
}
function lessonDone(st) {
  if (st === 'l1') Talk.say(NPCS.wren.name, ['Five for five. You have an eye, and better, you have patience.', 'But nothing in this world stands still and waits for you. Those next targets run on rails.', 'Draw, and you will see a ring float ahead of the target. That is where it is going to be. Aim at the ring, not the target.'], [{ t: 'Send them out', f: () => startLesson('l2') }]);
  else if (st === 'l2') Talk.say(NPCS.wren.name, ['Ha! You have the knack of leading a shot.', 'Now, look up. Bogeys! Straw birds, my own design. They swoop, they climb, and they have no manners at all.', 'The ring works on them too. Follow the ring, not the bird, and loose when it turns green. Six down and you graduate.'], [{ t: 'Bogeys away!', f: () => startLesson('l3') }]);
  else graduate();
}
function graduate() {
  clearMarks(); Snd.p('fanfare'); FX.burst(_a.copy(P.pos).setY(P.pos.y + 3), 90, ['#ffd257', '#e8505b', '#8fd8f2', '#fff'], 9, .3, 2, 4);
  Talk.say(NPCS.wren.name, ['Six bogeys down. That is that, then. You are an archer of Fletchwind.', 'The cottage with the blue roof and the heart on its sign is yours. Sleep there and you wake up whole, and grow what you like in the garden beside it. Get home by dark, too. The nights here have teeth.', 'Take this glider. Leap from somewhere high and press jump again. Draw your bow in mid-air and time itself seems to slow. I never worked out why.', 'And here are 40 coins and a full quiver. Folk here have troubles, and they pay. Start with Bess the miller, by the west road.', 'Spend it at Pella\'s stall on better bows and arrows. Then ship out, and come back in one piece.'], [{ t: 'Thank you, Wren', f: () => { S.stage = 'free'; S.coins += 40; S.ammo.wood = Math.max(30, S.ammo.wood); UI.refresh(); save(); UI.place('Archer of Fletchwind', 'Your training is complete'); UI.toast('You got the glider. Jump, then jump again in the air.', 7000); } }]);
}
function startTrial() { if (P.ride) dismount(); clearMarks(); trial.on = true; trial.t = 60; trial.n = 0; for (let i = 0; i < 5; i++) addBogey(6 + i * 1.6, 1); P.pos.set(29, heightAt(29, 5), 5); cam.yaw = -Math.PI / 2; UI.place('Bogey trial', 'One minute. Free arrows. Go!'); }
function endTrial() { trial.on = false; clearMarks(); const pay = trial.n * 3, best = trial.n > S.best; if (best) S.best = trial.n; S.coins += pay; UI.refresh(); save(); Snd.p('quest'); Talk.say(NPCS.wren.name, [`Time! ${trial.n} bogeys. ${best && trial.n ? 'That is your best yet.' : `Your best is ${S.best}.`} ${pay ? `Here, ${pay} coins.` : 'Warm up your arm and try again.'}`]); }

// ---------- villagers and quests ----------
const people = {}; const gem = new THREE.OctahedronGeometry(.22);
for (const [id, n] of Object.entries(NPCS)) { const j = makeHuman(n.look), y = heightAt(n.x, n.z); j.g.position.set(n.x, y, n.z); j.g.rotation.y = n.face; scene.add(j.g); const m = new THREE.Mesh(gem, new THREE.MeshBasicMaterial({ color: '#ffd257' })); m.position.set(n.x, y + 2.4, n.z); scene.add(m); people[id] = { j, m, n, y, ph: rand(9) }; addCircle(n.x, n.z, .35, 1.8); }
if (people.wren) { const h = joint(people.wren.j.foreL, 0, -.27, 0); h.add(makeBow('#6b4a35', '#ffd257', 1.05)); }
const IDLE = { bess: ['The mill turns, the bread rises, and nobody sits on my wheat. Lovely.'], tam: ['Every sheep has a name. They are all called Button.'], ivo: ['Moonmint tea? It tastes of fog, but it does wonders.'], greta: ['Measure twice, cut once, and check whether the stone is breathing.'], odo: ['If the wind smells of tin, go home. That is all I know about weather.'], sela: ['Stay for supper. Nobody fights a dragon on an empty stomach.'], maro: ['I have seen eighty winters. The last one had teeth.'] };
function talkTo(id) {
  const n = NPCS[id], p = people[id]; p.j.g.rotation.y = Math.atan2(P.pos.x - n.x, P.pos.z - n.z);
  if (id === 'wren') return talkWren(); if (id === 'pella') return trained() ? Talk.say(n.name, ['Bows, arrows, potions, and honest prices. Three out of four is not bad. What do you need?'], [{ t: 'Show me your wares', f: () => Shop.open() }, { t: 'Just looking' }]) : Talk.say(n.name, ['See Wren first, at the range. I do not sell to anyone who holds the bow backwards.']);
  if (id === 'juno') return trained() ? Talk.say(n.name, [Object.keys(S.dogs).length ? pick(['Look who is wagging! They have been good. Mostly.', 'They missed you. The biscuits also went missing.']) : 'Welcome, {name}! Every dog here is looking for a person, and you look like a person.', 'A good dog follows you anywhere, bites what bites you, and never complains about the walk.'], [{ t: 'Meet the dogs', f: () => Shop.open('dogs') }, { t: 'Just looking' }]) : Talk.say(n.name, ['Come back when Wren is done with you, {name}. A dog needs someone who shoots straight.']);
  if (n.trader) return talkTrader(id);
  if (id === 'bram') return Talk.say(n.name, [pick(['Eat something, you look like a fence post. Bread, cheese, fish, all fresh.', 'An army marches on its stomach. So does one archer with a bad dragon habit.']), S.books.length ? 'There is a pot on the fire right there, and another on the hearth in your cottage.' : 'Buy a recipe book and you can cook. Same ingredients, far more hearts. There is a pot on the fire right there.', ...(S.tips.garden ? [] : ['I have seeds, too. That garden beside your cottage has been empty far too long.'])], [{ t: 'Show me the food', f: () => Shop.open('food') }, { t: 'Just looking' }]);
  if (id === 'linnet') return Talk.say(n.name, [pick(['Armour, hats, boots. If it fits, it saves your life. If it does not, I take it in.', 'You are going out there in that? Oh no. No, no. Come here.']), `What you have on stops ${defence()}% of the damage you take.`, 'Going far? Fur for the northern mountains, robes for the eastern desert, linen for the western jungle. The weather out there kills faster than the monsters.'], [{ t: 'Show me the clothes and armour', f: () => Shop.open('wear') }, { t: 'Just looking' }]);
  const i = QUESTS.findIndex(q => q.by === id), q = QUESTS[i], st = S.quests[q.id];
  if (!trained()) return Talk.say(n.name, ['You are the new archer? Old Wren is waiting for you at the range, east side of the village.']);
  if (st?.s === 1) return Talk.say(n.name, q.wait); if (st?.s === 2) return Talk.say(n.name, q.done, [{ t: `Take ${q.pay} coins`, f: () => payQuest(q) }]); if (st?.s === 3) return Talk.say(n.name, IDLE[id]);
  if (questOpen(i)) return Talk.say(n.name, q.ask, [{ t: 'I will do it', f: () => { S.quests[q.id] = { s: 1, n: 0 }; Snd.p('quest'); UI.toast('New hunt: ' + q.title); save(); } }, { t: 'Not yet' }]);
  Talk.say(n.name, ['There may be work for you soon. ' + NPCS[(QUESTS.find((_, k) => questOpen(k)) || QUESTS.find(x => S.quests[x.id]?.s < 3) || q).by].name + ' needs help first.']);
}
function talkTrader(id) { // one in each far land: a hunt, and enough goods to keep you going
  const n = NPCS[id], i = QUESTS.findIndex(q => q.by === id), q = QUESTS[i], s = S.quests[q.id]?.s, goods = [{ t: 'Clothes', f: () => Shop.open('wear') }, { t: 'Food', f: () => Shop.open('food') }, { t: 'Arrows and potions', f: () => Shop.open('bow') }, { t: 'Goodbye' }]; if (!trained()) return Talk.say(n.name, ['You are a long way from home, little one.']);
  if (s === 2) return Talk.say(n.name, q.done, [{ t: `Take ${q.pay} coins`, f: () => payQuest(q) }]); if (s === 1) return Talk.say(n.name, q.wait, goods); if (s === 3) return Talk.say(n.name, [pick(['Sit by the fire, {name}. The weather cannot reach you here.', 'Back again? Good. You bring the luck with you.'])], goods);
  Talk.say(n.name, q.ask, [{ t: 'I will do it', f: () => { S.quests[q.id] = { s: 1, n: 0 }; Snd.p('quest'); UI.toast('New hunt: ' + q.title); save(); } }, ...goods]);
}
function payQuest(q) {
  S.quests[q.id].s = 3; S.coins += q.pay; Snd.p('fanfare'); UI.pop(_a.copy(P.pos).setY(P.pos.y + 2.2), `+${q.pay} coins`, 'crit'); FX.burst(_a, 40, ['#ffd257', '#fff3b8'], 6, .25, 1.2, 6); UI.refresh(); save();
  if (q.id === 'q3') UI.toast('The bounty board by the well now has hunts for you.', 6000); if (q.id === 'q7') { S.ended = true; save(); setTimeout(() => { $('fallT').textContent = 'The island is at peace'; $('fallP').textContent = `You took Fletchwind from straw targets to dragons. ${S.bounties ? S.bounties + ' bounties paid along the way. ' : ''}The bounty board, the bogey trial and the hidden chests are still yours to finish.`; $('fallB').onclick = () => { $('fall').hidden = true; setMode('play'); }; $('fall').hidden = false; setMode('dead'); Snd.p('fanfare'); }, 900); }
}
function talkWren() {
  const n = NPCS.wren.name;
  if (S.stage === 'intro') return Talk.say(n, ['Ah, {name}, there you are! Come to learn the bow? Good. The village could use a steady hand.', 'Hold the button to draw. Wait for the ring to close, then let go. A half-drawn bow throws a half-hearted arrow.', 'Arrows drop a little as they fly, so aim a touch high at the far ones. The dots show you the path for now. Five targets. In your own time.'], [{ t: 'Ready', f: () => { startLesson('l1'); cam.yaw = -Math.PI / 2; cam.pitch = -.02; } }]);
  if (S.stage === 'l1') return Talk.say(n, ['Draw fully, breathe out, let go. Aim above the far ones. Gold in the middle pays you 2 coins.']); if (S.stage === 'l2') return Talk.say(n, ['Aim at the ring that floats ahead of the target. When it turns green, let go.']); if (S.stage === 'l3') return Talk.say(n, ['Never aim at the bird. Aim at the ring ahead of it, and loose when the ring turns green.']);
  if (!trained()) return Talk.say(n, ['Good. Very good. One moment.']);
  Talk.say(n, ['Back to keep your arm loose? I pay 3 coins a bogey if you can manage a minute under pressure.'], [{ t: 'Start the bogey trial', f: startTrial }, { t: 'Any advice?', f: () => Talk.say(n, ['Hounds crouch before they leap. Dragons breathe in before they breathe out. Everything tells you what it is about to do.', 'Jump off a rise, draw in the air, and take your time. Glide away when you run out of breath.', 'Wild horses graze outside the village. Bring apples and walk slowly. A friend with four legs beats any road.', 'There are eight caves out there. Each has a great chest at the far end, and something sitting on it. Bring potions.', 'Three far lands lie past our hills, {name}. Snow mountains to the north, desert to the east, jungle to the west. See Linnet about clothes first.', 'And get a dog. Juno has a yard full of them.']) }, { t: 'Not now' }]);
}
function talkBoard() {
  const b = S.bounty, name = 'Bounty board'; if (b) return Talk.say(name, [`Open bounty: ${FOES[b.foe].plural}, ${b.n} of ${b.need}, for ${b.pay} coins. Hunt them at ${PLACES[FOES[b.foe].at].name}.`], [{ t: 'Keep it' }, { t: 'Tear it down', f: () => { S.bounty = null; save(); } }]);
  const done = QUESTS.filter(q => S.quests[q.id]?.s === 3); if (done.filter(q => !q.side).length < 3) return Talk.say(name, ['A few old notices, mostly about a lost goat. Help the villagers first and more will go up.']);
  const offers = [...done].sort(() => Math.random() - .5).slice(0, 3).map(q => { const d = FOES[q.foe], need = d.boss ? 1 : 4 + Math.floor(Math.random() * 4); return { foe: q.foe, need, n: 0, pay: d.boss ? Math.round(q.pay * .055) * 10 : Math.round(need * (d.coins * 1.7 + 6) / 5) * 5 }; });
  Talk.say(name, ['Fresh notices, pinned in three different hands. Payment on the kill.'], [...offers.map(o => ({ t: `${FOES[o.foe].boss ? FOES[o.foe].name : o.need + ' ' + FOES[o.foe].plural}, ${o.pay} coins`, f: () => { S.bounty = o; Snd.p('quest'); save(); } })), { t: 'Leave' }]);
}
function onKill(type) {
  const q = QUESTS.find(q => q.foe === type), st = q && S.quests[q.id]; if (st?.s === 1) { st.n++; if (st.n >= q.need) { st.s = 2; Snd.p('fanfare'); UI.toast(`Hunt complete. ${NPCS[q.by].name} is waiting with your ${q.pay} coins.`, 7000); } else UI.toast(`${q.title}: ${st.n} of ${q.need}`); save(); }
  const b = S.bounty; if (b && b.foe === type) { b.n++; if (b.n >= b.need) { S.bounty = null; S.bounties++; S.coins += b.pay; Snd.p('fanfare'); UI.toast(`Bounty paid: ${b.pay} coins`, 6000); UI.refresh(); } save(); }
}
function objective() {
  const at = id => ({ x: NPCS[id].x, y: people[id].y + 2.6, z: NPCS[id].z }), pl = k => ({ x: PLACES[k].x, y: heightAt(PLACES[k].x, PLACES[k].z) + 4, z: PLACES[k].z }), st = S.stage;
  if (inside) { if (inside.kind === 'home') return { t: 'Your cottage', s: 'Sleep in the bed, or cook at the hearth' }; const c = inside.chests.find(c => c.big); return c.full() ? { t: inside.name, s: 'Find the great chest at the far end' } : { t: inside.name, s: 'Great chest emptied. It fills again in a few days', pos: inside.door }; }
  if (trial.on) return { t: `${trial.n} bogeys`, s: `${Math.ceil(trial.t)} seconds left` }; if (st === 'intro') return { t: 'Learn the bow', s: 'Talk to Old Wren at the range', pos: at('wren') };
  if (st[0] === 'l') { const k = st.slice(0, 2), n = Math.min(S.hits, NEED[k]); return { t: { l1: 'Standing targets', l2: 'Moving targets', l3: 'Bogeys in the air' }[k], s: `${n} of ${NEED[k]} hit. ${{ l1: 'Aim a touch high at the far ones', l2: 'Aim at the ring ahead', l3: 'Aim at the ring ahead' }[k]}` }; }
  for (const q of QUESTS) { const o = S.quests[q.id]; if (o?.s === 2) return { t: q.title, s: `Return to ${NPCS[q.by].name}`, pos: at(q.by) }; } for (const q of QUESTS) { const o = S.quests[q.id], d = FOES[q.foe]; if (o?.s === 1) return { t: q.title, s: d.boss ? `Defeat ${d.name}` : `${o.n} of ${q.need} ${d.plural}`, pos: pl(d.at) }; }
  if (S.bounty) { const d = FOES[S.bounty.foe]; return { t: 'Bounty', s: `${S.bounty.n} of ${S.bounty.need}: ${d.plural}`, pos: pl(d.at) }; }
  const i = QUESTS.findIndex((q, k) => questOpen(k)); if (i >= 0) return { t: 'Someone needs help', s: `Talk to ${NPCS[QUESTS[i].by].name}`, pos: at(QUESTS[i].by) }; return { t: 'Free archer', s: 'Pick a hunt at the bounty board', pos: { x: 9, y: heightAt(9, -10) + 3.4, z: -10 } };
}

// ---------- things you can use ----------
const uses = Object.entries(NPCS).map(([id, n]) => ({ x: n.x, z: n.z, r: id === 'pella' || id === 'bram' ? 4.2 : 3.3, t: 'Talk to ' + n.name, on: () => !inside, f: () => talkTo(id) }));
uses.push({ x: 9, z: -10, r: 3, t: 'Read the bounty board', f: talkBoard }, { x: 29.5, z: 10.5, r: 2.3, t: 'Fill your quiver', on: () => trained() && S.ammo.wood < 30, f: () => { S.ammo.wood = 30; Snd.p('coin'); UI.refresh(); UI.toast('30 plain arrows. Wren leaves the barrel out for you.'); } });
const chests = CHESTS.map(([x, z, v], i) => { const g = makeChest(); place(g, x, z, i); addCircle(x, z, .6, .9); const c = { g, v, x, z, open: false }; uses.push({ x, z, r: 2.2, t: 'Open the chest', on: () => !S.chests.includes(i), f: () => { S.chests.push(i); Snd.p('open'); spill(_a.set(x, heightAt(x, z) + .6, z).clone(), v, 1); const k = pick(['fire', 'ice', 'bomb']); S.ammo[k] += k === 'bomb' ? 3 : 5; UI.toast(`Found ${v} coins and ${k === 'bomb' ? 3 : 5} ${ARROWS[k].name.toLowerCase()} arrows. ${S.chests.length} of ${CHESTS.length} chests.`); UI.refresh(); save(); } }); return c; });
for (const c of CAVES) { const m = mouth(c); uses.push({ x: m.x, z: m.z, r: 3.4, t: 'Enter ' + c.name, on: () => !inside && trained(), f: () => enterRoom(c.id, m) }); }
{ const d = homeDoor(); uses.push({ x: d.x, z: d.z, r: 2.6, t: 'Enter your cottage', on: () => !inside, f: () => enterRoom('home', d) }); }
for (const t of orchard) uses.push({ x: t.x, z: t.z, r: 2.6, t: 'Pick apples', on: () => ripe(t.i), f: () => pickApples(t) });
for (const h of herd) uses.push({ get x() { return h.pos.x; }, get z() { return h.pos.z; }, r: 3.4, horse: h, get t() { return h.rec.tame ? 'Ride ' + h.d.name : S.apples ? 'Offer ' + h.d.name + ' an apple' : h.d.name + ' wants an apple'; }, on: () => !inside && trained() && h.spook <= 0, f: () => h.rec.tame ? mount(h) : h.feed() });
uses.push(...foodUses());
const offHorse = { t: 'Get off', f: dismount };
let near = null;
function findUse() { near = null; if (!canAct() || trial.on) return; if (P.ride) { near = offHorse; return; } let b = 1e9; for (const u of uses) { const d = Math.hypot(P.pos.x - u.x, P.pos.z - u.z); if (d < u.r && d < b && (!u.on || u.on())) { b = d; near = u; } } }
function interact() { if (mode === 'talk') return Talk.waiting() ? Talk.choose(0) : Talk.next(); if (canAct() && near && P.draw < .1) { const u = near; near = null; $('prompt').hidden = true; u.f(); } }

// ---------- modes, saving ----------
let locked = false, wantLock = false, noLock = isTouch, everLocked = false;
const lockFailed = () => { if (!everLocked) noLock = true; }; // blocked outright: fall back to free-mouse look
function lock() { if (noLock || locked) return; wantLock = true; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(lockFailed); } catch (e) { lockFailed(); } }
function unlock() { wantLock = false; if (document.pointerLockElement) document.exitPointerLock(); }
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (locked) { everLocked = true; noLock = false; if (!wantLock) return document.exitPointerLock(); } if (was && !locked && wantLock && mode === 'play') pause(true); });
document.addEventListener('pointerlockerror', lockFailed);
function setMode(m) { mode = m; document.body.classList.toggle('title', m === 'title'); input.draw = input.aim = false; if (m !== 'play') { P.draw = 0; keys.clear(); readKeys(); } if (m === 'play') { canvas.focus?.(); lock(); } else if (m !== 'talk' && m !== 'fade') unlock(); }
function pause(on) { if (on && mode === 'play') { setMode('pause'); $('pause').hidden = false; save(); } else if (!on && mode === 'pause') { $('pause').hidden = true; setMode('play'); } }
function save() { const o = outPos(); S.pos = [o.x, o.z]; if (P.ride) { const r = P.ride.rec; r.x = P.pos.x; r.z = P.pos.z; } store.set(SAVE, S); }
const saved = store.get(SAVE);
Object.assign(opt, store.get(SAVE + '.opt') || {});
function begin(state) {
  if (inside) setRoom(null);   S = Object.assign(fresh(), state || {}); S.ammo = Object.assign(fresh().ammo, S.ammo); if (S.hp <= 0) S.hp = S.maxHp; if (S.stage[0] === 'l') S.stage = S.stage.slice(0, 2); trial.on = false; P.lamp = false; wasNight = null; clearMarks(); for (const f of [...foes]) f.remove(); for (const d of drops.splice(0)) scene.remove(d.m);
  const [x, z] = S.pos && trained() && heightAt(S.pos[0], S.pos[1]) > 0 ? S.pos : [6, 13]; P.pos.set(x, heightAt(x, z), z); P.vel.set(0, 0, 0); P.st = S.maxSt; P.alive = true; P.yaw = Math.PI / 2; cam.yaw = -Math.PI / 2 + .25; cam.pitch = -.12; resetHerd(); buildBody(); setDog(S.dog); Object.assign(Climate, { e: 0, t: 0, m: 0, said: 0 }); fightL = fightT = 0; land = 'green'; if (S.stage[0] === 'l') startLesson(S.stage);
  Snd.init(); setMode('play'); UI.refresh(); lastPlace = ''; UI.place('Fletchwind', S.stage === 'intro' ? 'A small village with a good bowyer' : 'Welcome back'); if (!S.look || !S.name) { $('place').classList.remove('on'); S.name ? Design.open(true) : Naming.open(!S.look); }
}
$('play').onclick = () => begin(store.get(SAVE)); let sure = false; $('fresh').onclick = () => { if (!sure) { sure = true; $('fresh').textContent = 'Erase progress and start over?'; return; } store.del(SAVE); begin(null); };
$('resume').onclick = () => pause(false); $('mapHome').onclick = () => { if (S.stage !== 'intro' && !trained()) return MapUI.close(); $('map').hidden = true; goHome(); setMode('play'); UI.place('Fletchwind', 'Home again'); };
for (const [id, k] of [['sens', 'sens'], ['vol', 'vol'], ['mus', 'mus'], ['inv', 'inv'], ['guide', 'guide'], ['leadOn', 'lead']]) { const e = $(id), c = e.type === 'checkbox'; if (c) e.checked = opt[k]; else e.value = opt[k]; e.oninput = () => { opt[k] = c ? e.checked : +e.value; Snd.vol = opt.vol; Snd.mus = opt.mus; Snd.set(); store.set(SAVE + '.opt', opt); }; } Snd.vol = opt.vol; Snd.mus = opt.mus;

// ---------- input ----------
function readKeys() { const h = (...k) => k.some(x => keys.has(x)) ? 1 : 0; input.x = h('KeyD') - h('KeyA'); input.y = h('KeyW') - h('KeyS'); input.sprint = !!h('ShiftLeft', 'ShiftRight'); }
function openBag() { if (canAct()) Shop.open('bag'); }
function toggleLamp() { if (!canAct() || !trained()) return; if (inside && inside.kind === 'home') return; P.lamp = !P.lamp; Snd.p('step'); }
function look(dx, dy, k = 1) { const s = .0023 * opt.sens * k * (camera.fov / 62); cam.yaw -= dx * s; cam.pitch = clamp(cam.pitch - dy * s * (opt.inv ? -1 : 1), -1.25, 1.35); }
addEventListener('keydown', e => {
  if (mode === 'title' || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(c) && mode === 'play') e.preventDefault(); if (e.repeat) return;
  if (c === 'Escape' || c === 'KeyP') { if (mode === 'play') pause(true); else if (mode === 'pause') pause(false); else if (mode === 'shop') Shop.close(); else if (mode === 'map') MapUI.close(); return; }
  if (c === 'KeyM') { if (mode === 'play') MapUI.open(); else if (mode === 'map') MapUI.close(); return; } if (mode === 'talk') { if (c === 'KeyE' || c === 'Enter' || c === 'Space') { e.preventDefault(); interact(); } else if (/^Digit[1-9]$/.test(c)) Talk.choose(+c[5] - 1); return; } if (mode === 'shop' && (c === 'KeyE' || (c === 'KeyG' && Shop.kind === 'bag'))) return Shop.close(); if (mode !== 'play') return;
  keys.add(c); readKeys(); if (c === 'Space') jump(); else if (c === 'KeyC') dodge(); else if (c === 'KeyR') drink(); else if (c === 'KeyF') toggleLamp(); else if (c === 'KeyH') horseKey(); else if (c === 'KeyG') openBag(); else if (c === 'KeyT') whistle(); else if (c === 'KeyE') interact(); else if (c === 'KeyQ' || c === 'Tab') cycleArrow(); else if (/^Digit[1-4]$/.test(c)) cycleArrow(+c[5] - 1);
});
addEventListener('keyup', e => { keys.delete(e.code); readKeys(); }); addEventListener('blur', () => { keys.clear(); readKeys(); input.draw = input.aim = false; P.draw = 0; });
addEventListener('contextmenu', e => e.preventDefault()); const mouse = { x: innerWidth / 2, y: innerHeight / 2, in: false };
canvas.tabIndex = 0;
canvas.addEventListener('mousedown', e => { if (isTouch) return; if (mode === 'talk') { if (!Talk.waiting()) Talk.next(); return; } if (mode !== 'play') return; if (!locked && !noLock) { lock(); return; } if (e.button === 0) input.draw = true; else if (e.button === 2) { if (P.draw > 0) { P.draw = 0; input.draw = false; } else input.aim = true; } });
addEventListener('mouseup', e => { if (e.button === 0 && input.draw) { input.draw = false; release(); } else if (e.button === 2) input.aim = false; });
addEventListener('pointermove', e => { if (mode === 'design' && e.buttons && e.target === canvas) Design.spin += e.movementX * .012; }); addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; if (mode === 'play' && !isTouch && (locked || noLock)) look(clamp(e.movementX, -250, 250), clamp(e.movementY, -250, 250)); }); document.addEventListener('mouseleave', () => { mouse.in = false; }); addEventListener('wheel', () => { if (mode === 'play') cycleArrow(); }, { passive: true });
$('prompt').onclick = interact; $('quiver').onclick = () => cycleArrow();
if (isTouch) {
  document.body.classList.add('touch'); const st = $('stick'), nub = st.firstElementChild, id = { s: null, l: null }; let lx = 0, ly = 0;
  const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 48, y = (e.clientY - r.top - r.height / 2) / 48; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } input.x = x; input.y = -y; input.sprint = d > 1.45; nub.style.transform = `translate(${x * 36}px,${y * 36}px)`; };
  st.addEventListener('pointerdown', e => { id.s = e.pointerId; st.setPointerCapture(e.pointerId); mv(e); }); st.addEventListener('pointermove', e => { if (e.pointerId === id.s) mv(e); }); for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, () => { id.s = null; input.x = input.y = 0; input.sprint = false; nub.style.transform = ''; });
  const drag = (el, down, up) => { el.addEventListener('pointerdown', e => { if (mode !== 'play' && el === canvas) return; id.l = e.pointerId; lx = e.clientX; ly = e.clientY; el.setPointerCapture(e.pointerId); down && down(); }); el.addEventListener('pointermove', e => { if (e.pointerId !== id.l) return; look(e.clientX - lx, e.clientY - ly, 2.6); lx = e.clientX; ly = e.clientY; }); for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, e => { if (e.pointerId === id.l) id.l = null; up && up(); }); };
  drag(canvas); drag($('tDraw'), () => { input.draw = true; }, () => { if (input.draw) { input.draw = false; release(); } }); $('tJump').addEventListener('pointerdown', jump); $('tDodge').addEventListener('pointerdown', dodge); $('tDrink').onclick = drink; $('tLamp').onclick = toggleLamp; $('tHorse').onclick = horseKey; $('tFood').onclick = openBag; $('tMap').onclick = () => { if (mode === 'play') MapUI.open(); }; $('tPause').onclick = () => pause(true);
}

// ---------- main loop ----------
let land = 'green', fightL = 0, fightT = 0; // fightL: 0 calm, 1 fight, 2 boss; it lingers a few seconds after the last blow
let lastPlace = '', tSave = 0, tHud = 0, slow = 0, frames = 0, spent = 0;
const seeTmp = new V3(), glowDay = new THREE.Color('#4d4238'), glowNight = new THREE.Color('#ffc765');
function step(rdt) {
  now += rdt; const live = mode === 'play' || mode === 'talk' || mode === 'title' || !P.alive; if (stop > 0) { stop -= rdt; } const sim = !live ? 0 : stop > 0 ? 0 : P.slowmo && mode === 'play' ? rdt * .26 : rdt;
  if (mode === 'play') { if (noLock && !isTouch && mouse.in) { const e = 60; look((mouse.x < e ? -1 : mouse.x > innerWidth - e ? 1 : 0) * 900 * rdt, (mouse.y < e ? -1 : mouse.y > innerHeight - e ? 1 : 0) * 500 * rdt); } if (!P.alive) input.draw = false; }
  if (sim > 0) {
    if (mode !== 'title') { tickClock(sim); updateFood(sim); updatePlayer(sim, rdt); updateClimate(sim); if (dog) dog.update(sim); updateYard(sim); }
    if (mode === 'play') { for (const f of [...foes]) if (f.far() < (f.d.stay ? 260 : 130)) f.update(sim); updateShots(sim); updateCamps(sim); updateNight(sim); if (trial.on) { trial.t -= sim; if (trial.t <= 0) endTrial(); } } for (const m of marks) m.tick(sim); updateArrows(sim); updateDrops(sim); updateAnimals(sim); for (const h of herd) if (h !== P.ride) h.update(sim); FX.update(sim); sails.rotation.z -= sim * .5;
  }
  const focus = mode === 'title' ? seeTmp.set(0, 10, 0) : P.pos; U.uT.value = now; U.uP.value.copy(focus); setTime(mode === 'title' ? .69 : mode === 'design' && !inside ? .4 : S.tod, focus); updateLights(rdt); for (const t of orchard) t.g.fruit.visible = ripe(t.i); glowMat.color.copy(glowDay).lerp(glowNight, clamp(U.uNight.value * 1.6)); lavaMat.color.setHSL(.06 + Math.sin(now * 1.3) * .012, 1, .52); Snd.night = U.uNight.value > .5;
  for (const [id, p] of Object.entries(people)) { const d = Math.hypot(p.n.x - P.pos.x, p.n.z - P.pos.z), i = QUESTS.findIndex(q => q.by === id), s = i >= 0 ? S.quests[QUESTS[i].id]?.s : 0; p.m.visible = mode !== 'title' && (id === 'wren' ? S.stage === 'intro' : i >= 0 && (questOpen(i) || s === 2)); p.m.position.y = p.y + 2.45 + Math.sin(now * 2.5) * .1; p.m.rotation.y = now * 1.6; p.j.g.visible = d < 150 || mode === 'title'; if (d > 70 && mode !== 'title') continue; walkPose(p.j, 0, 0, now + p.ph); p.j.armL.rotation.z = .12 + Math.sin(now * 1.4 + p.ph) * .03; p.j.armR.rotation.z = -p.j.armL.rotation.z; const to = d < 9 ? Math.atan2(P.pos.x - p.n.x, P.pos.z - p.n.z) : p.n.face; p.j.g.rotation.y += angDiff(p.j.g.rotation.y, to) * Math.min(1, rdt * 4); if (mode === 'talk' && Talk.name === p.n.name) { p.j.armR.rotation.x = -.7 + Math.sin(now * 5) * .25; p.j.head.rotation.x = Math.sin(now * 6) * .05; } }
  chests.forEach((c, i) => { c.g.lid.rotation.x = damp(c.g.lid.rotation.x, S.chests.includes(i) ? -1.9 : 0, 6, rdt); });
  updateCamera(rdt); if ((tCull -= rdt) < 0) { tCull = .35; cullScenery(camera.position); } if (mode === 'title') return;
  // weather that belongs to a place
  if (sim && !inside) { weather(sim); const dS = Math.hypot(P.pos.x + 130, P.pos.z + 225), dV = Math.hypot(P.pos.x - 215, P.pos.z + 190); if (dS < 110 && Math.random() < sim * 60) FX.add(P.pos.x + rand(-16, 16), P.pos.y + rand(5, 11), P.pos.z + rand(-16, 16), 1.5, -2.4, .8, '#ffffff', .13, 4); if (dV < 110 && Math.random() < sim * 22) FX.add(P.pos.x + rand(-16, 16), P.pos.y + rand(0, 5), P.pos.z + rand(-16, 16), rand(-1, 1), rand(.5, 2), rand(-1, 1), pick(['#ff8a3a', '#ffd257']), .1, 2.5); if (U.uNight.value > .5 && dS > 120 && dV > 120 && Math.random() < sim * 9) FX.add(P.pos.x + rand(-18, 18), P.pos.y + rand(.4, 2.5), P.pos.z + rand(-18, 18), rand(-.4, .4), rand(-.1, .4), rand(-.4, .4), '#e6ff8a', .11, 3); }
  updateLead(sim); drawGuide(); hud(rdt);
}
function hud(rdt) {
  UI.frame(rdt); findUse(); const pr = $('prompt'), show = !!near && mode === 'play' && !P.aiming && !(P.ride && P.spd > 1.5); if (pr.hidden === show) pr.hidden = !show; if (show && $('promptT').textContent !== near.t) $('promptT').textContent = near.t; const hz = near?.horse || (P.ride && near && P.ride), fd = show && hz && hz.rec.tame && S.apples > 0 && hz.rec.en < 97; if ($('promptH').hidden === !!fd) $('promptH').hidden = !fd; $('lampI').classList.toggle('on', P.lamp); const ck = clockText(); if (UI.ck !== ck) { UI.ck = ck; $('clockT').textContent = ck; $('clock').classList.toggle('night', isNight()); } const bt = S.buff ? FOODS[S.buff.id].buff.map(b => BUFFS[b][0]).join(' and ') + ` ${Math.floor(S.buff.t / 60)}:${String(Math.floor(S.buff.t % 60)).padStart(2, '0')}` : ''; if (UI.bt !== bt) { UI.bt = bt; $('buff').textContent = bt; $('buff').hidden = !bt; }
  const c = $('cross'); c.classList.toggle('aim', !!P.aiming); c.classList.toggle('full', P.draw >= 1); $('drawRing').style.strokeDasharray = `${P.draw * 100} 100`; const sm = $('stam'), k = P.ride ? P.ride.rec.en / 100 : P.st / S.maxSt; sm.classList.toggle('horse', !!P.ride); sm.style.opacity = k < .995 && mode === 'play' ? 1 : 0; sm.classList.toggle('low', (P.ride ? P.ride.tired : P.tired) || k < .2); $('stamF').style.strokeDasharray = `${k * 100} 100`; $('vig').style.opacity = Math.max(clamp(P.hurtT) * 1.6, S.hp <= 2 && P.alive ? .3 + Math.sin(now * 5) * .1 : 0);
  const boss = foes.find(f => (f.d.boss || f.guard) && f.alive && !['sleep', 'home', 'idle'].includes(f.st)); $('boss').hidden = !boss; const lv = !P.alive ? 0 : boss ? 2 : foes.some(f => f.alive && f.far() < 46 && !['idle', 'sleep', 'home'].includes(f.st)) ? 1 : 0; if (lv >= fightL || !P.alive) { fightL = lv; fightT = 4.5; } else if ((fightT -= rdt) < 0) { fightL = lv; fightT = 4.5; } Snd.battle = fightL; if (boss) { $('bossN').textContent = boss.name; $('bossF').style.transform = `scaleX(${boss.hp / boss.max})`; $('bossH').textContent = boss.charging ? 'Throat open. Shoot!' : boss.st === 'stun' ? 'Down! Hit it now' : ''; }
  const g = objective(); UI.goal(g.t, g.s); const w = $('way'); if (g.pos && mode === 'play') { const p = seeTmp.set(g.pos.x, g.pos.y, g.pos.z), d = p.distanceTo(P.pos); let [x, y, ok] = UI.project(p); w.hidden = d < 7 || !ok; if (ok) { x = clamp(x, 40, innerWidth - 40); y = clamp(y, 90, innerHeight - 90); w.style.transform = `translate(${x}px,${y}px)`; $('wayD').textContent = Math.round(d) + ' m'; } } else w.hidden = true;
  tHud -= rdt; if (tHud < 0) { tHud = .07; drawDogChip(); drawClimate(); if (!inside) { const b = bioName(P.pos.x, P.pos.z); if (b !== land) { land = b; const d = BIOMES.find(q => q.id === b); if (d) { UI.place(d.name, d.sub); lastPlace = b; } } } UI.mini(P.pos.x, P.pos.z, cam.yaw, g.pos, foes.filter(f => f.alive).map(f => [f.pos.x, f.pos.z])); if (!inside) for (const c of CAVES) { const m = Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 17, k = 'c-' + c.id; if (m && lastPlace !== k) { lastPlace = k; UI.place(c.name, c.sub); if (!S.seen.includes(k)) { S.seen.push(k); save(); } } } if (!inside) for (const [k, p] of Object.entries(PLACES)) if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < p.r) { if (lastPlace !== k) { if (lastPlace || k !== 'village') UI.place(p.name, p.sub); lastPlace = k; if (!S.seen.includes(k)) { S.seen.push(k); save(); } } } }
  tSave += rdt; if (tSave > 15 && mode === 'play' && P.alive) { tSave = 0; save(); } Snd.tick(P.spd, P.pos.y);
}
let last = 0, tCull = 0;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; const rdt = clamp(raw, .001, .05); step(rdt); renderer.render(scene, camera);
  if (raw < .5 && !document.hidden) { frames++; spent += raw; if (frames >= 90) { const ms = spent / frames * 1000; slow = ms > 27 ? slow + 1 : 0; frames = spent = 0; if (slow >= 2 && quality > 0) { setQuality(quality - 1); slow = 0; } } }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); Snd.quiet(true); } else Snd.quiet(false); });

onBow(); setQuality(quality); UI.refresh();
const boot = d => { const s = d && d.S ? d.S : null; if (s) store.set(SAVE, s); const has = s || saved; $('play').disabled = false; $('play').textContent = has ? 'Continue' : 'Play'; $('fresh').hidden = !has; requestAnimationFrame(frame); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S: mode === 'title' ? store.get(SAVE) : S })); hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
