'use strict';
// Food: the grocer, cooking with recipe books, meals that give bonuses, and the garden. Tune numbers here.
// h = hearts restored when eaten. Foods without h (wheat) can only be cooked.
const FOODS = {
  wheat: { name: 'Wheat', price: 2, desc: 'Three make a loaf.' },
  potato: { name: 'Potato', h: .25, price: 3, desc: 'Dreadful raw, lovely cooked.' },
  apple: { name: 'Apple', h: .5, price: 2, desc: 'Horses love them too.' },
  berries: { name: 'Berries', h: .75, price: 5, desc: 'A sweet handful.' },
  tomato: { name: 'Tomato', h: 1, price: 6, desc: 'Good in soup.' },
  carrot: { name: 'Carrot', h: 1.25, price: 7, desc: 'Crunchy.' },
  pumpkin: { name: 'Pumpkin', h: 1.5, price: 9, desc: 'Better in a pie.' },
  egg: { name: 'Egg', h: 1.75, price: 9, desc: 'Laid this morning.' },
  fish: { name: 'Fish', h: 2.25, price: 11, desc: "From Odo's nets." },
  meat: { name: 'Meat', h: 2.5, price: 12, desc: 'Smoked over apple wood.' },
  cheese: { name: 'Cheese', h: 2.75, price: 14, desc: 'Aged in the inn cellar.' },
  bread: { name: 'Bread', h: 3, price: 17, desc: 'A whole crusty loaf.' },
  // cooked only
  bakedapple: { name: 'Baked apples', h: 3.25, c: ['#c9743a', '#f0c36a'] }, bakedpotato: { name: 'Baked potato', h: 2, c: ['#c89a5a', '#ffe9a0'] }, roastcarrot: { name: 'Roasted carrots', h: 4, c: ['#e8803a', '#7fae4a'] },
  soup: { name: 'Tomato soup', h: 4.5, c: ['#d8452f', '#f7efdc'] }, friedegg: { name: 'Fried egg', h: 3.5, c: ['#fbfaf2', '#ffc53a'] }, grillfish: { name: 'Grilled fish', h: 3.75, c: ['#8fb0bf', '#c98a4a'] }, roast: { name: 'Roast meat', h: 4.25, c: ['#8a4a2c', '#d08a55'] },
  tart: { name: 'Berry tart', h: 5, buff: ['quick'], mins: 3, c: ['#b8407a', '#e8c07a'] }, stew: { name: 'Garden stew', h: 6, buff: ['tough'], mins: 3, c: ['#b5683a', '#7fae4a'] }, fishpie: { name: 'Fish pie', h: 7, buff: ['quick'], mins: 5, c: ['#e0b56a', '#8fb0bf'] },
  hunter: { name: "Hunter's pot", h: 8, buff: ['strong'], mins: 4, c: ['#7a4430', '#e8803a'] }, pie: { name: 'Pumpkin pie', h: 9, buff: ['hardy'], mins: 5, c: ['#e8913a', '#f7efdc'] }, feast: { name: 'Fletchwind feast', h: 12, buff: ['strong', 'tough'], mins: 6, c: ['#ffd257', '#8a4a2c'] }
};
const BUFFS = { quick: ['Quick', '15% faster running'], tough: ['Tough', '25% less damage'], strong: ['Strong', '25% more bow damage'], hardy: ['Hardy', 'half stamina use'] };
const BOOKS = [
  { id: 'home', name: 'Home Cooking', price: 40, color: '#2c8c8a', desc: 'Eight simple recipes.', recipes: { bread: { wheat: 3 }, bakedpotato: { potato: 1 }, bakedapple: { apple: 3 }, friedegg: { egg: 1 }, grillfish: { fish: 1 }, roast: { meat: 1 }, roastcarrot: { carrot: 2 }, soup: { tomato: 3 } } },
  { id: 'feast', name: 'The Feast Book', price: 180, color: '#b5423a', desc: 'Six big meals with lasting bonuses.', recipes: { tart: { berries: 3, wheat: 2 }, stew: { carrot: 1, potato: 1, tomato: 1 }, fishpie: { fish: 1, potato: 1, wheat: 2 }, hunter: { meat: 1, potato: 2, carrot: 1 }, pie: { pumpkin: 1, wheat: 2, egg: 1 }, feast: { meat: 1, bread: 1, cheese: 1, pumpkin: 1 } } }
];
const CROPS = { // mins = minutes to ripen while the soil is damp; seeds come in packs of 3; give = harvest per plot
  wheat: { name: 'Wheat', mins: 8, price: 6, give: 5 }, carrot: { name: 'Carrots', mins: 10, price: 10, give: 3 }, potato: { name: 'Potatoes', mins: 12, price: 8, give: 5 },
  berries: { name: 'Berries', mins: 14, price: 12, give: 4 }, tomato: { name: 'Tomatoes', mins: 16, price: 14, give: 4 }, pumpkin: { name: 'Pumpkins', mins: 22, price: 20, give: 3 }
};
const SEED_PACK = 3, DAMP_MINS = 20, DRY_RATE = .4;

const hearts = h => { const w = Math.floor(h), f = { 0: '', .25: '¼', .5: '½', .75: '¾' }[h - w]; return `${w || !f ? w : ''}${f} heart${h > 1 ? 's' : ''}`; };
const foodN = id => id === 'apple' ? S.apples : S.food[id] || 0;
const addFood = (id, n) => { if (id === 'apple') S.apples += n; else S.food[id] = foodN(id) + n; };
const foodTotal = () => Object.keys(FOODS).reduce((n, id) => n + (FOODS[id].h ? foodN(id) : 0), 0);
const buffOn = k => !!S.buff && FOODS[S.buff.id].buff.includes(k);
const buffText = f => f.buff ? ` Bonus: ${f.buff.map(b => BUFFS[b][1]).join(' and ')} for ${f.mins} minutes.` : '';
const bookOf = id => BOOKS.find(b => b.recipes[id]);
const canCook = id => Object.entries(bookOf(id).recipes[id]).every(([k, n]) => foodN(k) >= n);
function tickBuff(dt) { if (S.buff && (S.buff.t -= dt) <= 0) { UI.toast(`The ${FOODS[S.buff.id].name.toLowerCase()} has worn off.`); S.buff = null; } }

// ---------- icons ----------
const foodIcon = id => {
  const k = 'stroke="rgba(0,20,30,.4)" stroke-width="1.5" stroke-linejoin="round"', leaf = '<path d="M20 12c-5-2-8-6-7-10 4 0 7 3 7 7 0-4 3-7 7-7 1 4-2 8-7 10z" fill="#7fae4a"/>', c = FOODS[id].c;
  const s = c ? `<ellipse cx="20" cy="27" rx="18" ry="9" fill="#dfe9ea" ${k}/><ellipse cx="20" cy="23" rx="13" ry="9" fill="${c[0]}" ${k}/><circle cx="16" cy="20" r="3.500" fill="${c[1]}"/><circle cx="24" cy="22" r="3" fill="${c[1]}"/>${FOODS[id].buff ? '<path d="M33 3l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#ffd257"/>' : ''}` : {
    wheat: `<path d="M20 38V12" stroke="#c99a3a" stroke-width="3"/>${[8, 14, 20].map(y => `<ellipse cx="15" cy="${y}" rx="3" ry="5" transform="rotate(-25 15 ${y})" fill="#eec24e"/><ellipse cx="25" cy="${y}" rx="3" ry="5" transform="rotate(25 25 ${y})" fill="#eec24e"/>`).join('')}`,
    potato: `<ellipse cx="20" cy="22" rx="15" ry="11" transform="rotate(-18 20 22)" fill="#c89a5a" ${k}/><circle cx="15" cy="20" r="1.500" fill="#7a5638"/><circle cx="25" cy="24" r="1.500" fill="#7a5638"/>`,
    berries: `<circle cx="13" cy="25" r="7" fill="#b8305f" ${k}/><circle cx="26" cy="26" r="7" fill="#d8456f" ${k}/><circle cx="20" cy="16" r="7" fill="#e85a80" ${k}/>${leaf}`,
    tomato: `<circle cx="20" cy="24" r="13" fill="#e2402f" ${k}/><path d="M20 14l-7-3 5 0 2-5 2 5 5 0z" fill="#5fa844"/>`,
    carrot: `<path d="M12 13h16L20 39z" fill="#f0853a" ${k}/>${leaf}`, pumpkin: `<ellipse cx="12" cy="24" rx="9" ry="11" fill="#e07a24" ${k}/><ellipse cx="28" cy="24" rx="9" ry="11" fill="#e07a24" ${k}/><ellipse cx="20" cy="24" rx="8" ry="12" fill="#f0913a" ${k}/><path d="M18 5h4v8h-4z" fill="#5f8a3a"/>`,
    egg: `<path d="M20 5c7 0 12 11 12 19a12 12 0 0 1-24 0C8 16 13 5 20 5z" fill="#f7ead2" ${k}/>`, fish: `<path d="M3 20C10 9 23 9 30 18l8-7v18l-8-7C23 31 10 31 3 20z" fill="#8fb8cc" ${k}/><circle cx="11" cy="18" r="2" fill="#16323a"/>`,
    meat: `<path d="M26 26l8 8" stroke="#f7efdc" stroke-width="6" stroke-linecap="round"/><ellipse cx="17" cy="17" rx="13" ry="11" transform="rotate(40 17 17)" fill="#a5522f" ${k}/>`, cheese: `<path d="M3 24 30 8l7 12v12H3z" fill="#ffd257" ${k}/><circle cx="14" cy="27" r="3" fill="#d9a52a"/><circle cx="27" cy="22" r="3.500" fill="#d9a52a"/>`,
    bread: `<path d="M4 22c0-8 6-12 16-12s16 4 16 12v8H4z" fill="#d2945a" ${k}/><path d="M12 13l3 6M20 12l3 6M28 13l2 6" stroke="#f0cf9a" stroke-width="2.500"/>`
  }[id];
  return id === 'apple' ? icon.apple : `<svg viewBox="0 0 40 40" aria-hidden="true">${s}</svg>`;
};
const bookIcon = c => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 5h24v30H7z" fill="${c}"/><path d="M31 7h3v30H10v-2h21z" fill="#f7efdc"/><path d="M13 13h12M13 18h12" stroke="#ffe9a0" stroke-width="2.500"/></svg>`;
const seedIcon = id => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 5h26v31H7z" fill="#efe0b8"/><path d="M7 5h26v5H7z" fill="#a87747"/><svg x="10" y="13" width="20" height="20" viewBox="0 0 40 40">${foodIcon(id).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></svg>`;

// ---------- panels, drawn inside the shop window ----------
const FOOD_TITLES = { food: "Bram's food store", bag: 'Your food', cook: 'Cooking pot' };
const canEat = f => S.hp < S.maxHp || !!f.buff;
const FoodUI = {
  food: (row, cost) => '<h3>Food</h3>' + Object.entries(FOODS).filter(([, f]) => f.price).sort((a, b) => (b[1].h || 0) - (a[1].h || 0)).map(([id, f]) => row('n-' + id, foodIcon(id), f.name, `${f.h ? hearts(f.h) : 'For cooking'}. ${f.desc} You have ${foodN(id)}.`, cost(f.price), S.coins < f.price)).join('')
    + '<h3>Recipe books</h3>' + BOOKS.map(b => { const own = S.books.includes(b.id); return row('k-' + b.id, bookIcon(b.color), b.name, `${b.desc} Use it at any cooking pot.`, own ? 'Owned' : cost(b.price), own || S.coins < b.price, own); }).join('')
    + '<h3>Seeds for your garden</h3>' + Object.entries(CROPS).map(([id, c]) => row('s-' + id, seedIcon(id), `${c.name}, ${SEED_PACK} seeds`, `Ripe in ${c.mins} minutes if watered. Gives ${c.give}. You have ${S.seeds[id] || 0}.`, cost(c.price), S.coins < c.price)).join(''),
  bag: row => {
    const l = Object.entries(FOODS).filter(([id]) => foodN(id) > 0).sort((a, b) => (b[1].h || 0) - (a[1].h || 0)), seeds = Object.entries(CROPS).filter(([id]) => S.seeds[id]).map(([id, c]) => `${c.name.toLowerCase()} ${S.seeds[id]}`);
    return `<p class="total">${l.length ? 'Cooked food restores more than raw. Only one meal bonus lasts at a time.' : 'You have no food. Bram sells it by the range road, or you can grow it in the garden beside your cottage.'}${seeds.length ? ` Seeds: ${seeds.join(', ')}.` : ''}</p>` + l.map(([id, f]) => row('e-' + id, foodIcon(id), `${f.name}, ${foodN(id)}`, f.h ? `${hearts(f.h)}.${buffText(f)}` : 'Cook it first.', !f.h ? 'Raw' : canEat(f) ? 'Eat' : 'Full', !f.h || !canEat(f))).join('');
  },
  cook: row => BOOKS.map(b => `<h3>${b.name}</h3>` + (S.books.includes(b.id) ? Object.entries(b.recipes).map(([id, need]) => { const f = FOODS[id], raw = Object.entries(need).reduce((n, [k, q]) => n + (FOODS[k].h || 0) * q, 0); return row('c-' + id, foodIcon(id), f.name, `${hearts(f.h)}${raw ? `, raw ${hearts(raw)}` : ''}.${buffText(f)}<br>Needs ${Object.entries(need).map(([k, q]) => `<span class="${foodN(k) >= q ? 'have' : 'lack'}">${FOODS[k].name.toLowerCase()} ${foodN(k)}/${q}</span>`).join(', ')}`, 'Cook', !canCook(id)); }).join('') : `<p class="total">Bram sells this recipe book for ${b.price} coins.</p>`)).join('')
};
function foodAct(t, k) { // returns nothing if the id is not ours, 'no' if refused, 'ok' if done
  if (!'nksec'.includes(t)) return; const pay = p => S.coins >= p && (S.coins -= p, Snd.p('coin'), true);
  if (t === 'n') { if (!pay(FOODS[k].price)) return 'no'; addFood(k, 1); }
  else if (t === 'k') { const b = BOOKS.find(b => b.id === k); if (S.books.includes(k) || !pay(b.price)) return 'no'; S.books.push(k); Snd.p('quest'); }
  else if (t === 's') { if (!pay(CROPS[k].price)) return 'no'; S.seeds[k] = (S.seeds[k] || 0) + SEED_PACK; }
  else if (t === 'e') { const f = FOODS[k]; if (!f.h || foodN(k) < 1 || !canEat(f)) return 'no'; addFood(k, -1); S.hp = Math.min(S.maxHp, S.hp + f.h * 2); if (f.buff) S.buff = { id: k, t: f.mins * 60 }; Snd.p('munch'); setTimeout(() => Snd.p('heal'), 350); }
  else { if (!S.books.includes(bookOf(k).id) || !canCook(k)) return 'no'; for (const [i, n] of Object.entries(bookOf(k).recipes[k])) addFood(i, -n); addFood(k, 1); Snd.p('sizzle'); }
  return 'ok';
}
function openCook() { if (S.books.length) return Shop.open('cook'); Talk.say('Cooking pot', ['You could make something good here, but you do not know any recipes. Bram the grocer sells a recipe book.']); }

// ---------- grocer's stall and the outdoor cooking pot ----------
const POT = { x: 18.6, z: 1 };
(function () {
  const p = [part(box(4.4, 1, 1), '#94613a', [0, .5, 0]), part(box(4.6, .12, 1.2), '#c08a55', [0, 1.05, 0])]; for (const s of [-1, 1]) p.push(part(cyl(.08, .08, 3.2, 6), '#6b4a35', [s * 2.2, 1.6, .5]), part(cyl(.08, .08, 3.6, 6), '#6b4a35', [s * 2.2, 1.8, -2.2]));
  for (let i = 0; i < 6; i++) p.push(part(box(.8, .08, 3.4), i % 2 ? '#f7efdc' : '#6ca23c', [-2 + i * .8, 3.35, -.8], [.13, 0, 0]));
  [['#e23b3b', -1.7], ['#f0853a', -.85], ['#8fbf4a', 0]].forEach(([c, x]) => { p.push(part(box(.72, .22, .7), '#7b4f2f', [x, 1.2, .1])); for (let i = 0; i < 6; i++) p.push(part(ball(.13), c, [x - .2 + (i % 3) * .2, 1.36, -.05 + (i > 2) * .26])); });
  p.push(part(cyl(.3, .3, .22, 12), '#ffd257', [.85, 1.22, .1]), part(ball(.22), '#d2945a', [1.5, 1.24, .15], [0, 0, 0], [1.4, .8, .9]), part(ball(.42), '#f0913a', [-2.9, .35, .5], [0, 0, 0], [1, .8, 1]), part(cyl(.05, .06, .16, 5), '#5f8a3a', [-2.9, .74, .5]));
  const x = 17, z = -4, r = Math.atan2(-x, -z); place(mesh(p), x, z, r); addBox(x, z, 2.3, .6, r, 1.2);
  const q = [part(ball(.46, 2), '#3a3f45', [0, .85, 0], [0, 0, 0], [1, .82, 1]), part(cyl(.44, .44, .08, 12), '#565d64', [0, 1.14, 0]), part(cyl(.38, .38, .04, 12), '#c9743a', [0, 1.17, 0])]; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; q.push(part(cyl(.05, .05, 2.3, 5), '#6b4a35', [Math.cos(a) * .45, 1.05, Math.sin(a) * .45], [-Math.sin(a) * .42, 0, Math.cos(a) * .42])); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; q.push(part(ball(.17, 0), '#8f8c84', [Math.cos(a) * .72, .06, Math.sin(a) * .72], [i, i, 0])); } for (let i = 0; i < 3; i++) q.push(part(cyl(.07, .07, .9, 5), '#5a3320', [0, .12, 0], [Math.PI / 2, 0, i * 1.05])); place(mesh(q), POT.x, POT.z); addCircle(POT.x, POT.z, .7, 1.3);
  LAMPS.push({ x: POT.x, y: heightAt(POT.x, POT.z) + 1.4, z: POT.z, color: '#ff9a4a', i: 13 });
})();
function updateFood(dt) {
  tickBuff(dt); syncGarden(); if (inside || Math.hypot(P.pos.x - POT.x, P.pos.z - POT.z) > 60) return; const y = heightAt(POT.x, POT.z);
  if (Math.random() < dt * 20) FX.add(POT.x + rand(-.25, .25), y + .2, POT.z + rand(-.25, .25), 0, rand(.4, 1), 0, pick(['#ffb13a', '#ff5a1f', '#ffd257']), .26, .45); if (Math.random() < dt * 4) FX.add(POT.x + rand(-.2, .2), y + 1.3, POT.z + rand(-.2, .2), .15, .7, 0, '#ffffff', .22, 1.6);
}

// ---------- the garden ----------
const gLocal = (x, z) => ({ x: GARDEN.x + x * Math.cos(GARDEN.r) + z * Math.sin(GARDEN.r), z: GARDEN.z - x * Math.sin(GARDEN.r) + z * Math.cos(GARDEN.r) });
const worldMins = () => { const f = (S.tod - DAWN + 1) % 1, d = DUSK - DAWN, a = DAY_SECONDS / 60, b = NIGHT_SECONDS / 60; return S.day * (a + b) + (f < d ? f / d * a : a + (f - d) / (1 - d) * b); }; // always moves forward, also through sleep
function grow(i) { const p = S.plots[i]; if (!p) return null; const n = worldMins(), dt = Math.max(0, n - p.t), wet = clamp(p.w - p.t, 0, dt); p.g = Math.min(CROPS[p.c].mins, p.g + wet + (dt - wet) * DRY_RATE); p.t = n; return p; }
const isRipe = p => p.g >= CROPS[p.c].mins - 1e-6, isDamp = p => p.w > p.t;
const ripeIn = p => { const need = CROPS[p.c].mins - p.g, wet = Math.max(0, p.w - p.t); return need <= wet ? need : wet + (need - wet) / DRY_RATE; };
function cropParts(id, st) { // st: 0 sprout, 1 half grown, 2 ripe
  const p = [], G = '#5fa844', D = '#4a8a38', spots = id === 'pumpkin' ? [[0, 0]] : [[-.36, -.36], [.36, -.34], [-.34, .36], [.36, .36]];
  for (const [x, z] of spots) {
    if (!st) { p.push(part(cone(.05, .26, 4), '#8fcf5a', [x - .05, .22, z], [0, 0, .5]), part(cone(.05, .26, 4), '#8fcf5a', [x + .05, .22, z], [0, 0, -.5])); continue; }
    const k = st === 2 ? 1 : .6;
    if (id === 'wheat') for (let i = 0; i < 5; i++) { const a = i * 1.3, dx = Math.cos(a) * .13, dz = Math.sin(a) * .13; p.push(part(cyl(.015, .02, 1 * k, 4), st === 2 ? '#d9b048' : D, [x + dx, .1 + .5 * k, z + dz])); if (st === 2) p.push(part(ball(.06), '#f0c850', [x + dx, 1.15, z + dz], [0, 0, 0], [.8, 2.2, .8])); }
    else if (id === 'carrot') { for (let i = 0; i < 4; i++) p.push(part(cone(.05, .5 * k, 4), G, [x + Math.cos(i * 1.6) * .07, .15 + .25 * k, z + Math.sin(i * 1.6) * .07], [Math.sin(i * 1.6) * .4, 0, -Math.cos(i * 1.6) * .4])); if (st === 2) p.push(part(cyl(.1, .07, .16, 7), '#f0853a', [x, .17, z])); }
    else if (id === 'potato') { p.push(part(ball(.26 * k), D, [x, .12 + .2 * k, z], [0, 0, 0], [1, .85, 1])); if (st === 2) p.push(part(ball(.05), '#fff', [x + .1, .52, z]), part(ball(.05), '#e6d0ff', [x - .1, .5, z + .08]), part(ball(.11), '#c89a5a', [x + .2, .14, z + .14])); }
    else if (id === 'berries') { p.push(part(ball(.3 * k), G, [x, .1 + .24 * k, z])); if (st === 2) for (let i = 0; i < 6; i++) p.push(part(ball(.06), '#d8305f', [x + Math.cos(i) * .27, .3 + (i % 3) * .1, z + Math.sin(i) * .27])); }
    else if (id === 'tomato') { p.push(part(cyl(.025, .025, 1.15, 4), '#a87747', [x, .6, z]), part(ball(.2 * k), G, [x, .4 * k + .1, z]), part(ball(.19 * k), D, [x, .85 * k, z])); if (st === 2) for (let i = 0; i < 4; i++) p.push(part(ball(.09), '#e2402f', [x + Math.cos(i * 1.7) * .2, .4 + i * .15, z + Math.sin(i * 1.7) * .2])); }
    else { for (let i = 0; i < 6; i++) p.push(part(ball(.24 * k), i % 2 ? G : D, [Math.cos(i * 1.05) * .5 * k, .18, Math.sin(i * 1.05) * .5 * k], [0, 0, 0], [1.2, .4, 1.2])); if (st === 2) for (const [a, b, r] of [[.3, .25, .3], [-.32, .1, .26], [.05, -.36, .24]]) p.push(part(ball(r, 2), '#f0913a', [a, .14 + r * .7, b], [0, 0, 0], [1, .8, 1]), part(cyl(.03, .045, .14, 5), '#5f8a3a', [a, .2 + r * 1.5, b])); }
  }
  return p;
}
const cropGeo = {};
const beds = Array.from({ length: 8 }, (_, i) => {
  const at = gLocal(-3 + (i % 4) * 2, i < 4 ? -1.15 : 1.15), g = new THREE.Group(), bed = c => { const p = [part(box(1.6, .22, 1.6), c, [0, .02, 0])]; for (let k = 0; k < 3; k++) p.push(part(box(1.5, .1, .26), c, [0, .14, -.5 + k * .5])); for (const s of [-1, 1]) p.push(part(box(1.8, .24, .1), '#8a6038', [0, .06, s * .85]), part(box(.1, .24, 1.8), '#8a6038', [s * .85, .06, 0])); return mesh(p); };
  const b = { ...at, i, g, dry: bed('#9a7048'), wet: bed('#5b3d28'), crop: new THREE.Mesh(new THREE.BufferGeometry(), MAT), key: '' }; b.crop.castShadow = true; b.crop.visible = false; g.add(b.dry, b.wet, b.crop); place(g, at.x, at.z, GARDEN.r); return b;
});
(function () { // fence with an open front, and a sign
  const p = [], w = GARDEN.hw, d = GARDEN.hd, rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.6)); for (let i = 0; i <= n; i++) p.push(part(box(.13, 1, .13), '#8a6038', [lerp(x0, x1, i / n), .45, lerp(z0, z1, i / n)])); for (const y of [.42, .78]) p.push(part(box(.07, .1, L), '#a87747', [(x0 + x1) / 2, y, (z0 + z1) / 2], [0, a, 0])); const m = gLocal((x0 + x1) / 2, (z0 + z1) / 2); addBox(m.x, m.z, .1, L / 2, GARDEN.r + a, 1); boxes.at(-1).soft = true; };
  rail(-w, -d, w, -d); rail(-w, -d, -w, d); rail(w, -d, w, d); rail(-w, d, -1.6, d); rail(1.6, d, w, d); p.push(part(box(.1, 1.5, .1), '#6b4a35', [1.9, .75, d + .25]), part(box(.95, .5, .07), '#c08a55', [1.9, 1.4, d + .3]), part(cone(.09, .32, 6), '#f0853a', [1.9, 1.36, d + .36], [Math.PI, 0, 0]), part(ball(.07), '#5fa844', [1.9, 1.55, d + .36])); place(mesh(p), GARDEN.x, GARDEN.z, GARDEN.r);
})();
function syncGarden() {
  for (const b of beds) { const p = grow(b.i), st = p ? isRipe(p) ? 2 : p.g > CROPS[p.c].mins * .4 ? 1 : 0 : -1, damp = !!p && isDamp(p), key = (p ? p.c + st : '') + damp; if (key === b.key) continue; b.key = key; b.wet.visible = damp; b.dry.visible = !damp; b.crop.visible = !!p; if (p) b.crop.geometry = cropGeo[p.c + st] || (cropGeo[p.c + st] = merge(cropParts(p.c, st))); }
}
const bedAt = b => _a.set(b.x, heightAt(b.x, b.z) + .8, b.z);
function plant(b) {
  if (!S.tips.garden) { S.tips.garden = 1; S.seeds.carrot = (S.seeds.carrot || 0) + 3; S.seeds.potato = (S.seeds.potato || 0) + 3; UI.toast('You found some old seeds by the fence: 3 carrot, 3 potato. Bram sells more.', 7000); }
  const own = Object.keys(CROPS).filter(c => S.seeds[c] > 0); if (!own.length) { UI.toast("You have no seeds. Bram sells them at the food store."); Snd.p('no'); return; }
  Talk.say('Garden bed', ['What would you like to plant?'], [...own.map(c => ({ t: `${CROPS[c].name} (${S.seeds[c]})`, f: () => { S.seeds[c]--; const n = worldMins(); S.plots[b.i] = { c, g: 0, t: n, w: 0 }; Snd.p('step'); FX.burst(bedAt(b), 14, ['#9a7048', '#5b3d28'], 2.5, .2, .6, 9); tip('water', 'Now water it. Damp soil makes crops grow more than twice as fast, and lasts about a day.'); save(); } })), { t: 'Nothing' }]);
}
function tend(b) {
  const p = grow(b.i); if (!p) return plant(b); const c = CROPS[p.c];
  if (isRipe(p)) { addFood(p.c, c.give); const back = Math.random() < .5; if (back) S.seeds[p.c] = (S.seeds[p.c] || 0) + 1; S.plots[b.i] = null; Snd.p('munch'); FX.burst(bedAt(b), 22, ['#8fcf5a', '#5fa844', '#ffd257'], 3.5, .22, .9, 7); UI.pop(bedAt(b), `+${c.give} ${c.name.toLowerCase()}`, 'good'); if (back) UI.toast(`You saved a seed: ${c.name.toLowerCase()}.`); UI.refresh(); save(); return; }
  if (!isDamp(p)) { p.w = p.t + DAMP_MINS; Snd.p('splash'); for (let k = 0; k < 30; k++) FX.add(b.x + rand(-.6, .6), heightAt(b.x, b.z) + rand(1, 1.6), b.z + rand(-.6, .6), 0, -1, 0, '#8fd8f2', .13, .7, 6); save(); }
  UI.toast(`${c.name}: ripe in about ${Math.max(1, Math.round(ripeIn(p)))} min.`);
}
const bedText = b => { const p = S.plots[b.i]; if (!p) return 'Plant seeds'; const n = CROPS[p.c].name.toLowerCase(); return isRipe(p) ? 'Harvest the ' + n : isDamp(p) ? 'Check the ' + n : 'Water the ' + n; };
const foodUses = () => [...beds.map(b => ({ x: b.x, z: b.z, r: 1.75, get t() { return bedText(b); }, on: () => !inside && !P.ride, f: () => tend(b) })), { x: POT.x, z: POT.z, r: 2.6, t: 'Cook', on: () => !inside, f: openCook }];
