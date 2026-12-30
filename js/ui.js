'use strict';
// UI: HUD, dialogue, shop, maps. Reads S (state) and calls hooks that game.js defines.
const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;
const HEART = 'M14 24 3.2 13.4C.4 10.5.6 5.700 3.700 3.200 6.900.700 11.300 1.500 14 5.100 16.700 1.500 21.100.700 24.300 3.200 27.400 5.700 27.600 10.500 24.800 13.400Z';
const icon = {
  arrow: c => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 32 30 10" stroke="#d9bd86" stroke-width="3" stroke-linecap="round"/><path d="M36 4 24 9l7 7z" fill="${c}"/><path d="M4 30l6-6 2 4 4 2-6 6-1-5z" fill="${c}"/></svg>`,
  bow: b => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 4C30 7 33 10 36 31" fill="none" stroke="${b.color}" stroke-width="${b.id === 'dragon' ? 6 : 4}" stroke-linecap="round"/><path d="M9 4 36 31" stroke="#fdf7e6" stroke-width="1.200"/>${b.n > 1 ? '<path d="M8 32 24 16M4 26 20 12M14 36 28 22" stroke="#e9d8a6" stroke-width="2"/>' : '<path d="M8 32 27 13" stroke="#e9d8a6" stroke-width="2"/>'}</svg>`,
  heart: '<svg viewBox="0 0 28 26" aria-hidden="true"><path d="' + HEART + '" fill="#ff5b57"/></svg>',
  wear: g => { const c = g.color, k = 'stroke="rgba(0,20,30,.45)" stroke-width="1.500" stroke-linejoin="round"'; return `<svg viewBox="0 0 40 40" aria-hidden="true">${g.slot === 'coat' ? `<path d="M14 5 5 13l3 9 4-2-3 16h22l-3-16 4 2 3-9-9-8c-2 3-10 3-12 0z" fill="${c}" ${k}/><path d="M20 9v27" stroke="rgba(0,20,30,.35)" stroke-width="2"/>${g.warm > 0 ? `<path d="M13 5c1 5 13 5 14 0" stroke="#fbf7ec" stroke-width="${g.warm * 2.5}" fill="none" stroke-linecap="round"/>` : `<path d="M11 21h18" stroke="${g.warm < -1 ? '#c4553a' : '#e6dcbc'}" stroke-width="4"/>`}` : g.slot === 'body' ? `<path d="M13 5 4 11l3 8 4-2v18h18V17l4 2 3-8-9-6c-2 4-12 4-14 0z" fill="${c}" ${k}/><path d="M11 26h18" stroke="rgba(0,20,30,.35)" stroke-width="3"/>` : g.slot === 'head' ? `<path d="M6 27C6 12 12 7 20 7s14 5 14 20z" fill="${c}" ${k}/><path d="M4 27h32v5H4z" fill="${g.id === 'dragon' ? '#e8b84a' : c}" ${k}/>${g.id === 'dragon' ? '<path d="M9 13 3 2l11 7M31 13 37 2 26 9" fill="#e8b84a"/>' : ''}` : `<path d="M11 5h11v17l12 5v7H9z" fill="${c}" ${k}/><path d="M11 10h11" stroke="${g.id === 'strider' ? '#ffd257' : 'rgba(0,20,30,.35)'}" stroke-width="3"/>`}</svg>`; },
  potion: c => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M16 5h8v9l8 15a5 5 0 0 1-4 7H12a5 5 0 0 1-4-7l8-15z" fill="#dff3f0" opacity=".5"/><path d="M12 22h16l4 7a4 4 0 0 1-4 6H12a4 4 0 0 1-4-6z" fill="${c}"/><path d="M15 3h10v4H15z" fill="#a87747"/></svg>`,
  apple: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 13C12 7 5 12 6 21c1 9 7 15 11 14 2-.5 4-.5 6 0 4 1 10-5 11-14 1-9-6-14-14-8z" fill="#e23b3b"/><path d="M20 13c0-4 1-7 4-9" stroke="#7b4f2f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M22 9c3-4 7-4 10-3-2 4-6 5-10 3z" fill="#8fbf4a"/></svg>',
  lamp: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 16h13v9H5z" fill="#8a6038"/><path d="M18 13l7-3v21l-7-3z" fill="#c9d6d8"/><path d="M28 12l8-4M29 20h9M28 28l8 4" stroke="#ffd257" stroke-width="3" stroke-linecap="round"/></svg>',
  stam: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="13" fill="none" stroke="#8fe06a" stroke-width="7"/></svg>',
  brew: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M16 5h8v9l8 15a5 5 0 0 1-4 7H12a5 5 0 0 1-4-7l8-15z" fill="#dff3f0" opacity=".5"/><path d="M12 23h16l4 7a4 4 0 0 1-4 5H12a4 4 0 0 1-4-5z" fill="#ff7a8a"/></svg>'
};
const KEYS = [['W A S D', 'Move'], ['Mouse', 'Look'], ['Hold click', 'Draw, release to shoot'], ['Right click', 'Aim, or cancel a draw'], ['Shift', 'Sprint'], ['Space', 'Jump, again to glide'], ['C', 'Dodge roll'], ['E', 'Talk, open, ride'], ['R', 'Drink a potion'], ['F', 'Headlamp'], ['H', 'Call or feed your horse'], ['T', 'Pet or call your dog'], ['G', 'Bag: food and clothes'], ['1 2 3 4', 'Arrow type'], ['M', 'Map'], ['Esc or P', 'Pause']];
for (const k of ['keys1', 'keys2']) $(k).innerHTML = KEYS.map(([a, b]) => `<span><kbd>${a}</kbd>${b}</span>`).join('');

const UI = { hud: {} };
UI.refresh = () => {
  let h = ''; for (let i = 0; i < S.maxHp / 2; i++) { const f = clamp(S.hp / 2 - i); h += `<svg viewBox="0 0 28 26"><path d="${HEART}" fill="rgba(8,32,38,.65)" stroke="rgba(255,255,255,.55)" stroke-width="1"/><path d="${HEART}" fill="#ff5b57" style="clip-path:inset(0 ${100 - f * 100}% 0 0)"/></svg>`; }
  $('hearts').innerHTML = h; $('coins').textContent = $('shopC').textContent = S.coins;
  $('quiver').innerHTML = AK.map(k => `<span class="${k === S.arrow ? 'on' : ''}" style="${S.ammo[k] || k === 'wood' ? '' : 'opacity:.45'}">${icon.arrow(ARROWS[k].color)}<b>${k === 'wood' && !trained() ? '&infin;' : S.ammo[k]}</b></span>`).join('');
  const n = S.potions.heal + S.potions.great, it = (id, key, ic, v, dim) => `<span${id ? ` id="${id}"` : ''} style="${dim ? 'opacity:.45' : ''}">${ic}<b>${v}</b><kbd>${key}</kbd></span>`; $('bag').innerHTML = it('', 'G', foodIcon('bread'), foodTotal(), !foodTotal()) + it('', 'R', icon.potion(S.potions.heal || !S.potions.great ? '#ff6b7d' : '#ffb52e'), n, !n) + it('', 'H', icon.apple, S.apples, !S.apples) + it('lampI', 'F', icon.lamp, 'Lamp'); $('bag').hidden = !trained(); $('def').hidden = !defence(); $('defT').textContent = defence() + '%';
};
UI.toast = (t, ms = 3800) => { for (const o of [...$('toasts').children]) if (o.textContent === t) o.remove(); const d = document.createElement('div'); d.textContent = t; $('toasts').append(d); while ($('toasts').children.length > 4) $('toasts').firstChild.remove(); setTimeout(() => d.remove(), ms); };
const pops = [];
UI.pop = (pos, text, cls = '') => { const b = document.createElement('b'); b.textContent = text; b.className = cls; $('pops').append(b); pops.push({ b, p: pos.clone(), t: 0 }); if (pops.length > 24) pops.shift().b.remove(); };
const _s = new V3();
UI.project = p => { _s.copy(p).project(camera); return [(_s.x * .5 + .5) * innerWidth, (-_s.y * .5 + .5) * innerHeight, _s.z < 1]; };
UI.place = (n, s) => { $('placeN').textContent = n; $('placeS').textContent = s; $('place').classList.add('on'); clearTimeout(UI.pt); UI.pt = setTimeout(() => $('place').classList.remove('on'), 3200); };
UI.goal = (t, s) => { const k = t + s; if (UI.gk !== k) { UI.gk = k; $('goalT').textContent = t; $('goalS').textContent = s; } };
UI.frame = dt => {
  for (let i = pops.length; i--;) { const p = pops[i]; p.t += dt; p.p.y += dt * 1.3; if (p.t > 1) { p.b.remove(); pops.splice(i, 1); continue; } const [x, y, ok] = UI.project(p.p); p.b.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; p.b.style.opacity = ok ? Math.min(1, 2.4 - p.t * 2.4) : 0; }
};

// ---------- dialogue ----------
const Talk = { q: [], ch: null, name: '' };
Talk.say = (name, lines, choices) => { Talk.name = name; Talk.q = [...lines]; Talk.ch = choices || null; setMode('talk'); $('talk').hidden = false; Talk.next(); };
Talk.next = () => {
  if (Talk.q.length) { $('talkN').textContent = Talk.name; $('talkP').textContent = Talk.q.shift().replace(/\{name\}/g, S.name || 'archer'); Snd.p('talk'); const last = !Talk.q.length, c = last && Talk.ch, B = $('talkB'); B.innerHTML = ''; (c || [{ t: last ? 'Goodbye' : 'Next', k: 'E' }]).forEach((o, i) => { const b = document.createElement('button'); if (!i) b.className = 'go'; const k = document.createElement('kbd'); k.textContent = c ? i + 1 : 'E'; b.append(k, ' ' + o.t); b.onclick = e => { e.stopPropagation(); c ? Talk.choose(i) : Talk.next(); }; B.append(b); }); return; }
  if (!Talk.ch) Talk.close();
};
Talk.waiting = () => !Talk.q.length && !!Talk.ch;
Talk.choose = i => { if (!Talk.waiting() || !Talk.ch[i]) return; const f = Talk.ch[i].f; Talk.close(); if (f) f(); };
Talk.close = () => { Talk.ch = null; $('talk').hidden = true; if (mode === 'talk') setMode('play'); };
$('talk').onclick = () => { if (!Talk.waiting()) Talk.next(); };

// ---------- shop ----------
const Shop = {
  kind: 'bow', open(kind = 'bow') { Shop.kind = kind; setMode('shop'); $('shop').hidden = false; $('shopC').parentElement.hidden = kind === 'bag' || kind === 'cook'; $('shopH').textContent = FOOD_TITLES[kind] || (kind === 'wear' ? "Linnet's clothes and armour" : "Pella's bow shop"); $('shop').setAttribute('aria-label', $('shopH').textContent); $('shop').scrollTop = 0; Shop.draw(); Snd.p('open'); }, close() { $('shop').hidden = true; setMode('play'); },
  draw() {
    UI.refresh(); const row = (id, ic, name, desc, btn, off, own) => `<div class="item">${ic}<div><b>${name}</b><p>${desc}</p></div><button id="${id}" ${off ? 'disabled' : ''} class="${own ? 'own' : ''}">${btn}</button></div>`, cost = p => `<i class="coin"></i> ${p}`;
    if (FoodUI[Shop.kind]) { $('shopL').innerHTML = FoodUI[Shop.kind](row, cost); return; }
    if (Shop.kind === 'wear') { $('shopL').innerHTML = `<p class="total">Your armour stops <b>${defence()}%</b> of the damage you take. Wear one piece each for body, head and feet, and a coat on top.</p>` + clothesRows(row, cost) + [['body', 'Body'], ['head', 'Head'], ['feet', 'Feet']].map(([s, t]) => `<h3>${t}</h3>` + GEAR.filter(g => g.slot === s).map(g => { const own = S.wardrobe.includes(g.id), on = S.gear[s] === g.id; return row('g-' + g.id, icon.wear(g), g.name, `${g.def}% less damage. ${g.desc}`, on ? 'Take off' : own ? 'Wear' : cost(g.price), !own && S.coins < g.price, on); }).join('')).join(''); return; }
    $('shopL').innerHTML = '<h3>Bows</h3>' + BOWS.map(b => { const own = S.bows.includes(b.id), on = S.bow === b.id; return row('b-' + b.id, icon.bow(b), b.name, `${b.dmg}${b.n > 1 ? ' × ' + b.n : ''} damage. ${b.desc}`, on ? 'In hand' : own ? 'Equip' : cost(b.price), on || (!own && S.coins < b.price), on); }).join('')
      + '<h3>Arrows</h3>' + AK.map(k => { const a = ARROWS[k]; return row('a-' + k, icon.arrow(a.color), `${a.name} arrows, ${a.pack}`, `${a.desc} You have ${S.ammo[k]}.`, cost(a.price), S.coins < a.price); }).join('')
      + '<h3>Potions and food</h3>' + Object.entries(POTIONS).map(([k, p]) => row('p-' + k, icon.potion(p.color), p.name, `${p.desc} Press R to drink. You have ${S.potions[k]}.`, cost(p.price), S.coins < p.price)).join('') + row('f-apple', icon.apple, `Apples, ${APPLE_PACK.n}`, `For taming and feeding horses. You have ${S.apples}.`, cost(APPLE_PACK.price), S.coins < APPLE_PACK.price)
      + '<h3>Strength</h3>' + UPGRADES.map(u => { const c = u.can(), p = u.price(); return row('u-' + u.id, icon[u.id], u.name, u.desc, c ? cost(p) : u.full || 'At its limit', !c || S.coins < p, !c); }).join('');
  },
  buy(id) {
    const [t, k] = [id[0], id.slice(2)];
    const fd = t === 'd' ? dogAct(k) : foodAct(t, k); if (fd) { if (fd === 'ok') { const y = $('shop').scrollTop; Shop.draw(); $('shop').scrollTop = y; save(); $(id)?.focus({ preventScroll: true }); } return; }
    if (t === 'b') { const b = BOWS.find(x => x.id === k); if (!S.bows.includes(k)) { if (S.coins < b.price) return; S.coins -= b.price; S.bows.push(k); } S.bow = k; onBow(); }
    else if (t === 'a') { const a = ARROWS[k]; if (S.coins < a.price) return; S.coins -= a.price; S.ammo[k] += a.pack; }
    else if (t === 'g') { const g = GEAR.find(x => x.id === k); if (!S.wardrobe.includes(k)) { if (S.coins < g.price) return; S.coins -= g.price; S.wardrobe.push(k); S.gear[g.slot] = k; } else if (S.gear[g.slot] === k) delete S.gear[g.slot]; else S.gear[g.slot] = k; buildBody(); }
    else if (t === 'p') { const p = POTIONS[k]; if (S.coins < p.price) return; S.coins -= p.price; S.potions[k]++; } else if (t === 'f') { if (S.coins < APPLE_PACK.price) return; S.coins -= APPLE_PACK.price; S.apples += APPLE_PACK.n; }
    else { const u = UPGRADES.find(x => x.id === k), p = u.price(); if (!u.can() || S.coins < p) return; S.coins -= p; u.buy(); }
    Snd.p('coin'); Shop.draw(); save(); const f = $(id); if (f && !f.disabled) f.focus();
  }
};
$('shopL').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) Shop.buy(b.id); };
$('shopX').onclick = () => Shop.close();

// ---------- maps ----------
const mapImg = document.createElement('canvas'); mapImg.width = mapImg.height = N1;
(function () {
  const x = mapImg.getContext('2d'), im = x.createImageData(N1, N1), g = v => Math.pow(clamp(v), 1 / 2.2) * 255;
  for (let j = 0, q = 0; j < N1; j++) for (let i = 0; i < N1; i++, q++) { const h = H[q]; let r, gg, b; if (h < 0) { const d = clamp(-h / 12); r = lerp(96, 38, d); gg = lerp(190, 116, d); b = lerp(205, 158, d); } else { const s = clamp(1 + (H[q] - H[Math.min(q + N1 + 1, H.length - 1)]) * .13, .55, 1.4); r = g(COL[q * 3]) * s; gg = g(COL[q * 3 + 1]) * s; b = g(COL[q * 3 + 2]) * s; } im.data.set([r, gg, b, 255], q * 4); }
  x.putImageData(im, 0, 0);
})();
const m2 = (v, s) => (v + HALF) / SIZE * s;
function mark(c, x, y, col, r = 6, sq) { c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); if (sq) { c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); } else c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); }
UI.mini = (px, pz, yaw, goal, foes) => {
  if (inside) return UI.miniIn(px, pz, yaw, goal, foes);
  const c = $('mini').getContext('2d'), W = 300, view = 150, k = W / view, sc = SIZE * k; c.fillStyle = '#26749e'; c.fillRect(0, 0, W, W); c.save(); c.translate(W / 2, W / 2); c.rotate(yaw); c.drawImage(mapImg, -(px + HALF) * k, -(pz + HALF) * k, sc, sc);
  for (const f of foes) mark(c, (f[0] - px) * k, (f[1] - pz) * k, '#ff5b57', 5); for (const n of Object.values(NPCS)) mark(c, (n.x - px) * k, (n.z - pz) * k, '#8fd8f2', 4); for (const q of CAVES) mark(c, (q.x - px) * k, (q.z - pz) * k, '#1b2226', 6); for (const h of herd) if (h !== P.ride) mark(c, (h.pos.x - px) * k, (h.pos.z - pz) * k, h.rec.tame ? '#ffb27a' : '#a5673f', 5);
  if (dog) { mark(c, (dog.pos.x - px) * k, (dog.pos.z - pz) * k, '#8fe06a', 4); if (perk('scout')) CHESTS.forEach(([x, z], i) => { if (!S.chests.includes(i) && Math.hypot(x - px, z - pz) < 72) mark(c, (x - px) * k, (z - pz) * k, '#ffd257', 7, 1); }); }
  if (goal) { let dx = (goal.x - px) * k, dz = (goal.z - pz) * k; const d = Math.hypot(dx, dz), m = W / 2 - 14; if (d > m) { dx *= m / d; dz *= m / d; } mark(c, dx, dz, '#ffd257', 11, 1); }
  c.restore(); c.fillStyle = '#fff'; c.strokeStyle = '#12343a'; c.lineWidth = 2; c.beginPath(); c.moveTo(150, 138); c.lineTo(159, 161); c.lineTo(150, 155); c.lineTo(141, 161); c.closePath(); c.fill(); c.stroke();
};
UI.miniIn = (px, pz, yaw, goal, foes) => { // indoors: the cave map fills in as you explore
  const c = $('mini').getContext('2d'), W = 300, k = W / 62; c.fillStyle = '#10161b'; c.fillRect(0, 0, W, W); c.save(); c.translate(W / 2, W / 2); c.rotate(yaw); c.imageSmoothingEnabled = true;
  if (inside.seen) { inside.reveal(px, pz); c.drawImage(inside.seen, (inside.x0 - px) * k, (inside.z0 - pz) * k, inside.W * CC * k, inside.Q * CC * k); mark(c, (inside.door.x - px) * k, (inside.door.z - pz) * k, '#e6f6ff', 8); for (const q of inside.chests) if (q.full() && Math.hypot(q.x - px, q.z - pz) < 15) mark(c, (q.x - px) * k, (q.z - pz) * k, '#ffd257', q.big ? 11 : 7, 1); } else { c.fillStyle = '#a87747'; c.fillRect((1500 - 4.8 - px) * k, (-4.2 - pz) * k, 9.6 * k, 8.4 * k); }
  for (const f of foes) if (Math.hypot(f[0] - px, f[1] - pz) < 20) mark(c, (f[0] - px) * k, (f[1] - pz) * k, '#ff5b57', 5); c.restore(); c.fillStyle = '#fff'; c.strokeStyle = '#12343a'; c.lineWidth = 2; c.beginPath(); c.moveTo(150, 138); c.lineTo(159, 161); c.lineTo(150, 155); c.lineTo(141, 161); c.closePath(); c.fill(); c.stroke();
};
const MapUI = {
  open() { setMode('map'); $('map').hidden = false; MapUI.draw(); }, close() { $('map').hidden = true; setMode('play'); },
  draw() {
    const W = 1400, c = $('big').getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(mapImg, 0, 0, W, W); c.textAlign = 'center'; c.lineJoin = 'round';
    const label = (t, x, y, size, col, w = 6) => { c.font = `${size}px Marcellus,Georgia,serif`; c.lineWidth = w; c.strokeStyle = 'rgba(10,38,44,.8)'; c.fillStyle = col; c.strokeText(t, x, y); c.fillText(t, x, y); };
    c.globalAlpha = .85; for (const b of BIOMES) label(b.name, m2(b.x, W), m2(b.z - b.r * .72, W), 40, ['#ffe9b0', '#ffffff', '#d5ffb0'][BIOMES.indexOf(b)], 9); c.globalAlpha = 1;
    for (const q of CAVES) { const x = m2(q.x, W), y = m2(q.z, W), seen = S.seen.includes('c-' + q.id); mark(c, x, y, '#1b2226', 9); label(seen ? q.name : 'Cave?', x, y + 29, 20, seen ? '#ffe9b0' : 'rgba(255,255,255,.75)', 5); }
    for (const [k, p] of Object.entries(PLACES)) { const x = m2(p.x, W), y = m2(p.z, W), seen = S.seen.includes(k); mark(c, x, y, seen ? '#8fd8f2' : '#8a9a9c', 8); label(seen ? p.name : '?', x, y - 15, 25, seen ? '#fff' : 'rgba(255,255,255,.75)'); }
    for (const h of herd) if (h.rec.tame) mark(c, m2(h.pos.x, W), m2(h.pos.z, W), '#ffb27a', 8); mark(c, m2(HOME.x, W), m2(HOME.z, W), '#e8505b', 8, 1); mark(c, m2(SHELTER.x, W), m2(SHELTER.z, W), '#8fe06a', 8, 1);
    const g = !inside && objective().pos; if (g) mark(c, m2(g.x, W), m2(g.z, W), '#ffd257', 13, 1);
    const at = outPos(), x = m2(at.x, W), y = m2(at.z, W); c.save(); c.translate(x, y); c.rotate(-cam.yaw); c.fillStyle = '#ff5b57'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -17); c.lineTo(11, 12); c.lineTo(0, 5); c.lineTo(-11, 12); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
};
$('mapX').onclick = () => MapUI.close();
