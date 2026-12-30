'use strict';
// Climate: every land has a temperature and clothes have warmth. The wrong clothes cost you health.
// Heat runs from -2 (freezing) to 2 (scorching). warm on a piece of clothing cancels it out: 2 for a fur parka, -2 for desert robes.
const DRAIN = [0, 10, 6, 4, 3], GRACE = 9; // seconds per half heart lost at each step of mismatch, and seconds before it starts
const Climate = { e: 0, t: 0, m: 0, key: '' };
const coatNow = () => GEAR.find(g => g.id === S.gear.coat);
const bySide = () => CAMPFIRES.some(([x, z]) => Math.hypot(P.pos.x - x, P.pos.z - z) < 9);
function heatAt(x, z) {
  if (inside) return 0; const w = bioAt(x, z); if (w[0] > .5) return isNight() ? 0 : 2; if (w[1] > .5) return -2; if (w[2] > .5) return 1;
  if (heightAt(x, z) > 46 && Math.hypot(x + 130, z + 225) < 100) return -1; if (Math.hypot(x - 215, z + 190) < 62) return 1; return 0;
}
const misfit = (heat, warm) => heat > 0 ? Math.max(0, heat + warm) : heat < 0 ? Math.max(0, -heat - warm) : 0;
const HEAT_WORD = { '-2': 'Freezing', '-1': 'Cold', 0: 'Mild', 1: 'Hot', 2: 'Scorching' };
function updateClimate(dt) {
  const heat = heatAt(P.pos.x, P.pos.z), warm = coatNow()?.warm || 0, rest = bySide(), m = rest ? 0 : misfit(heat, warm); Climate.heat = heat; Climate.m = m;
  Climate.e = clamp(Climate.e + (m && mode === 'play' ? dt / GRACE : -dt / 2.5));
  if (m && mode === 'play' && P.alive) {
    if (!Climate.said || now - Climate.said > 45) { Climate.said = now; UI.toast(warm * heat > 0 ? `Your ${coatNow().name.toLowerCase()} makes this worse. ${isTouch ? 'Tap Bag' : 'Press G'} to change clothes.` : heat < 0 ? 'The cold bites through your clothes. Wear something warmer, or turn back.' : 'The heat is too much in these clothes. Wear something lighter, or turn back.', 6500); }
    if (Climate.e >= 1) { Climate.t -= dt; if (Climate.t <= 0) { Climate.t = DRAIN[m] * (heat < 0 && perk('warm') ? 2 : 1); S.hp -= 1; P.hurtT = Math.max(P.hurtT || 0, .25); Snd.p(heat < 0 ? 'shiver' : 'pant'); UI.pop(_a.copy(P.pos).setY(P.pos.y + 2.1 + P.lift), heat < 0 ? 'Cold' : 'Heat', 'weak'); UI.refresh(); if (S.hp <= 0) fallDown(); } }
  } else if (Climate.e <= 0) { Climate.t = 0; }
}
function drawClimate() {
  const h = Climate.heat || 0, m = Climate.m, t = inside || (!h && !m) ? '' : `${HEAT_WORD[h]}. ${bySide() ? 'Safe by the fire' : m ? (h < 0 ? 'Dress warmer' : 'Dress lighter') : 'You are dressed for it'}`, k = t + (m > 0); if (Climate.key !== k) { Climate.key = k; $('temp').hidden = !t; $('tempT').textContent = t; $('temp').className = (h < 0 ? 'cold' : 'hot') + (m ? ' bad' : ''); $('air').className = h < 0 ? 'cold' : 'hot'; } $('air').style.opacity = Climate.e * .9;
}
const warmText = g => ({ 2: 'Very warm. For the snow mountains.', 1: 'Warm. For Hoarpeak. Slows the cold in the far mountains.', '-1': 'Light. For the jungle and the caldera. Slows the desert heat.', '-2': 'Very light. For the desert, the jungle and the caldera.' }[g.warm]);
function clothesRows(row, cost, bag) { const l = GEAR.filter(g => g.slot === 'coat' && (!bag || S.wardrobe.includes(g.id))); return (bag && !l.length ? '' : '<h3>Clothes for the weather</h3>') + l.map(g => { const own = S.wardrobe.includes(g.id), on = S.gear.coat === g.id; return row('g-' + g.id, icon.wear(g), g.name, `${warmText(g)}${g.def ? ` ${g.def}% less damage.` : ''} ${bag ? '' : g.desc}`, on ? 'Take off' : own ? 'Wear' : cost(g.price), !own && S.coins < g.price, on); }).join(''); }
function weather(dt) { // snow, blowing sand and drifting leaves
  const [d, s, j] = bioAt(P.pos.x, P.pos.z), p = P.pos, day = U.uNight.value < .5; if (s > .3 && Math.random() < dt * 75 * s) for (let i = 0; i < 2; i++) FX.add(p.x + rand(-17, 17), p.y + rand(4, 11), p.z + rand(-17, 17), 2.6, -2.6, 1.2, '#ffffff', rand(.09, .17), 4);
  if (d > .3 && Math.random() < dt * 34 * d) FX.add(p.x + rand(-16, 16), heightAt(p.x, p.z) + rand(.1, 2.2), p.z + rand(-16, 16), 6.5, .1, 2.2, '#f3d9a0', rand(.05, .11), 1.8);
  if (j > .3) { if (Math.random() < dt * 9 * j) FX.add(p.x + rand(-14, 14), p.y + rand(3, 8), p.z + rand(-14, 14), rand(-.7, .7), -.9, rand(-.7, .7), pick(['#8fcf5a', '#d9c84a', '#5fa844']), .15, 6); if (!day && Math.random() < dt * 16) FX.add(p.x + rand(-16, 16), p.y + rand(.3, 3.5), p.z + rand(-16, 16), rand(-.4, .4), rand(-.1, .3), rand(-.4, .4), '#c8ff6a', .13, 3); }
  for (const [x, z] of CAMPFIRES) if (Math.hypot(p.x - x, p.z - z) < 70 && Math.random() < dt * 30) { const y = heightAt(x, z); FX.add(x + rand(-.3, .3), y + .3, z + rand(-.3, .3), 0, rand(.8, 1.9), 0, pick(['#ffb13a', '#ff5a1f', '#ffd257']), .34, .6); if (Math.random() < .12) FX.add(x, y + 1.6, z, .3, 1.1, 0, '#c9c4bc', .3, 2.2); }
}
for (const [x, z] of CAMPFIRES) LAMPS.push({ x, y: heightAt(x, z) + 1.5, z, color: '#ff9a4a', i: 16 });
const bagFood = FoodUI.bag; FoodUI.bag = row => clothesRows(row, null, true) + (S.wardrobe.some(i => GEAR.find(g => g.id === i)?.slot === 'coat') ? '<h3>Food</h3>' : '') + bagFood(row); FOOD_TITLES.bag = 'Your bag';
