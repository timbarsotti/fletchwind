'use strict';
// Data: balance numbers, quests, dialogue and the saved state. Tune the game here.
const BOWS = [
  { id: 'training', name: 'Training bow', dmg: 10, speed: 62, draw: .42, n: 1, price: 0, desc: "Wren's old practice bow.", color: '#a87747', tip: '#f7efdc', size: .95 },
  { id: 'ash', name: 'Ash longbow', dmg: 17, speed: 74, draw: .4, n: 1, price: 80, desc: 'Flatter flight, a proper punch.', color: '#d2a466', tip: '#4b3425', size: 1.12 },
  { id: 'recurve', name: 'Swift recurve', dmg: 23, speed: 80, draw: .24, n: 1, price: 240, desc: 'Draws almost twice as fast.', color: '#b5423a', tip: '#ffd257', size: .95 },
  { id: 'triplet', name: 'Triplet bow', dmg: 17, speed: 78, draw: .36, n: 3, price: 520, desc: 'Looses three arrows for the price of one.', color: '#2c8c8a', tip: '#fff', size: 1.08 },
  { id: 'dragon', name: 'Dragonbone greatbow', dmg: 54, speed: 108, draw: .5, n: 1, price: 1000, desc: 'Hits like a falling tree.', color: '#efe6d2', tip: '#e8505b', size: 1.3, spikes: true }
];
const ARROW_G = 3; // how hard arrows are pulled down: 0 is a dead straight flight
const launchSpeed = (bow, power) => bow.speed * (.7 + .3 * power);
const ARROWS = {
  wood: { name: 'Plain', color: '#e9d8a6', pack: 20, price: 10, desc: 'Reusable. Pick them up where they land.' },
  fire: { name: 'Fire', color: '#ff7a3a', pack: 10, price: 40, el: 'fire', bonus: 5, desc: 'Burns for a while. Ice creatures hate it.' },
  ice: { name: 'Frost', color: '#7fe0ff', pack: 10, price: 40, el: 'ice', bonus: 5, desc: 'Slows what it hits. Fire creatures hate it.' },
  bomb: { name: 'Bomb', color: '#8b7a99', pack: 5, price: 50, el: 'bomb', bonus: 0, desc: 'Bursts for 30. Cracks stone. Stand back.' }
};
const APPLE_PACK = { n: 5, price: 10 };
const AK = Object.keys(ARROWS);
const FOES = {
  gloop: { name: 'Gloop', plural: 'gloops', hp: 24, coins: 4, at: 'mill', n: 5, dmg: 1 },
  hound: { name: 'Thornhound', plural: 'thornhounds', hp: 44, coins: 8, at: 'pasture', n: 4, dmg: 2, weak: 'fire' },
  bat: { name: 'Duskwing', plural: 'duskwings', hp: 30, coins: 9, at: 'ruins', n: 6, dmg: 1, weak: 'fire' },
  golem: { name: 'Greywedge', plural: 'the stone golem', hp: 340, coins: 45, at: 'quarry', n: 1, dmg: 3, boss: 1, weak: 'bomb', hint: 'Shoot the glowing crystals, front and back' },
  // stay: seconds you must keep away, without hitting it, before it gives up the fight and heals
  mire: { name: 'Mirefang', plural: 'Mirefang', hp: 420, coins: 80, at: 'bay', n: 1, dmg: 2, boss: 1, dragon: 1, resist: 'none', look: { body: '#2f8f86', belly: '#cfe8b0', wing: '#5fc4a8', spike: '#f0c75a', eye: '#ffe14a', glow: '#6ff0ff', scale: 1.05 }, shot: { color: '#58d6f5', speed: 22, n: 3 }, R: 27, up: 12, wake: 52, stay: 30 },
  frost: { name: 'Hoarwing', plural: 'Hoarwing', hp: 1050, coins: 130, at: 'peak', n: 1, dmg: 3, boss: 1, dragon: 1, weak: 'fire', resist: 'ice', look: { body: '#a9cfe8', belly: '#f4fbff', wing: '#6f9fd8', spike: '#eafcff', eye: '#ff5b8a', glow: '#bff4ff', scale: 1.25 }, shot: { color: '#c8f6ff', speed: 27, n: 4 }, R: 26, up: 13 },
  ember: { name: 'Cinderjaw', plural: 'Cinderjaw', hp: 2200, coins: 250, at: 'caldera', n: 1, dmg: 4, boss: 1, dragon: 1, weak: 'ice', resist: 'fire', look: { body: '#7d2430', belly: '#f0a04a', wing: '#c8402f', spike: '#2b2228', eye: '#ffe14a', glow: '#ffb12e', scale: 1.5 }, shot: { color: '#ff7a1f', speed: 25, n: 5, burn: 1 }, R: 28, up: 15 }
};
// Creatures with no camp: they live in caves and come out at night.
Object.assign(FOES, {
  bones: { name: 'Rattlebones', plural: 'rattlebones', hp: 38, coins: 9, dmg: 2, weak: 'bomb' },
  shade: { name: 'Shade', plural: 'shades', hp: 34, coins: 11, dmg: 2, weak: 'fire' },
  skitter: { name: 'Skitterling', plural: 'skitterlings', hp: 26, coins: 6, dmg: 1, weak: 'fire' },
  // the far lands (see: how near before it notices you, gk: health of a cave guardian)
  stinger: { name: 'Sandstinger', plural: 'sandstingers', hp: 64, coins: 14, at: 'sands', n: 5, dmg: 2, weak: 'ice', see: 22, snd: 'bones', gk: 12 },
  yeti: { name: 'Yeti', plural: 'yetis', hp: 125, coins: 24, at: 'pass', n: 4, dmg: 3, weak: 'fire', resist: 'ice', see: 25, snd: 'growl', gk: 8 },
  panther: { name: 'Shadow panther', plural: 'shadow panthers', hp: 58, coins: 15, at: 'temple', n: 5, dmg: 2, weak: 'bomb', see: 20, snd: 'growl', gk: 13 }
});
const DAY_SECONDS = 15 * 60, NIGHT_SECONDS = 5 * 60, DAWN = .24, DUSK = .78; // dawn and dusk as points on the 0..1 clock
const GEAR = [ // def is the share of damage it takes away, in percent
  // coats go over armour. warm: 2 for deep snow, -2 for the desert sun (see climate.js)
  { id: 'wool', slot: 'coat', name: 'Wool coat', warm: 1, price: 70, color: '#8f3f46', desc: 'Itchy, honest, warm.' },
  { id: 'parka', slot: 'coat', name: 'Fur parka', warm: 2, def: 3, price: 180, color: '#3f6f9a', desc: 'Hood up, wind out.' },
  { id: 'linen', slot: 'coat', name: 'Jungle linens', warm: -1, price: 70, color: '#8fae5a', desc: 'With a hat for the drips.' },
  { id: 'robes', slot: 'coat', name: 'Desert robes', warm: -2, def: 3, price: 180, color: '#f2e6c8', desc: 'Shade you can wear.' },
  { id: 'jerkin', slot: 'body', name: 'Padded jerkin', def: 12, price: 90, color: '#b9925c', desc: 'Quilted wool. Warm, too.' },
  { id: 'leather', slot: 'body', name: 'Leather armour', def: 20, price: 260, color: '#75462a', desc: 'Boiled, stitched, waxed.' },
  { id: 'chain', slot: 'body', name: 'Chainmail', def: 30, price: 600, color: '#a3afb6', desc: 'Four thousand rings, all by hand.' },
  { id: 'scale', slot: 'body', name: 'Dragonscale mail', def: 40, price: 1400, color: '#2f8f86', desc: 'Shed scales, mostly.' },
  { id: 'cap', slot: 'head', name: 'Leather cap', def: 5, price: 50, color: '#8a5a34', desc: 'Better than hair.' },
  { id: 'helm', slot: 'head', name: 'Iron helm', def: 10, price: 220, color: '#a3afb6', desc: 'Rings when it is hit.' },
  { id: 'dragon', slot: 'head', name: 'Dragon helm', def: 15, price: 700, color: '#2f8f86', desc: 'Horns included.' },
  { id: 'sturdy', slot: 'feet', name: 'Sturdy boots', def: 5, price: 60, color: '#6b4a2f', fall: .5, desc: 'Halves damage from falling.' },
  { id: 'strider', slot: 'feet', name: 'Strider boots', def: 8, price: 300, color: '#2f5f9a', fall: .5, run: 1.12, desc: 'Run 12% faster. Halves fall damage.' }
];
const POTIONS = { heal: { name: 'Healing potion', hp: 6, price: 25, color: '#ff6b7d', desc: 'Restores 3 hearts.' }, great: { name: 'Great healing potion', hp: 99, price: 70, color: '#ffb52e', desc: 'Restores every heart.' } };
const HORSES = [
  { id: 'clover', name: 'Clover', coat: '#9a5a34', mane: '#3a2419', sock: '#f3e6cf', x: 62, z: 82, need: 2, top: 16 },
  { id: 'biscuit', name: 'Biscuit', coat: '#d9b06a', mane: '#fff3d6', sock: '#fff3d6', x: -72, z: 128, need: 2, top: 16 },
  { id: 'pepper', name: 'Pepper', coat: '#8f979c', mane: '#3d4348', sock: '#5b6368', x: -40, z: -112, need: 3, top: 18 },
  { id: 'juniper', name: 'Juniper', coat: '#f1ede4', mane: '#b8aa94', sock: '#d8cdb8', x: 150, z: 10, need: 3, top: 18 },
  { id: 'midnight', name: 'Midnight', coat: '#2c2a36', mane: '#14131b', sock: '#f1ede4', x: 40, z: -205, need: 5, top: 21 }
];
const LOOKS = {
  skin: ['#f7d9bd', '#f0c39a', '#d9a27a', '#b97a50', '#8a5a3c', '#5c3a28'], hair: ['#33262b', '#6b4226', '#c98a3a', '#e9d08a', '#b5452c', '#e9e6df', '#3f7fa8', '#8a5ab0'], eye: ['#1d2a33', '#5a3a22', '#2f6f9f', '#3f8a55', '#7a5ab0'],
  tunic: ['#c4553a', '#2f86a8', '#4f8f4a', '#8a5ab0', '#d9a03a', '#d86a9a', '#4a5058', '#e9e2cf'], scarf: ['#2c9a94', '#e8505b', '#ffd257', '#f7efdc', '#5b4a8a', '#2b2228'], pants: ['#54606b', '#7a6248', '#e2d3ad', '#33404a', '#6b3f3a'],
  style: { short: 'Short', bun: 'Bun', long: 'Long', tail: 'Ponytail', braids: 'Braids', curly: 'Curly', mohawk: 'Mohawk', bald: 'Bald' }, face: { none: 'None', stubble: 'Short', beard: 'Full' }, build: { .9: 'Slim', 1: 'Medium', 1.14: 'Broad' }, tall: { .93: 'Short', 1: 'Medium', 1.07: 'Tall' }
};
const LOOK0 = { skin: '#d9a27a', hair: '#33262b', eye: '#1d2a33', tunic: '#c4553a', scarf: '#2c9a94', pants: '#54606b', style: 'bun', face: 'none', build: 1, tall: 1 };
const DRAGON_HINT = 'Hit the glowing throat as it breathes in';

const NPCS = {
  wren: { name: 'Old Wren', x: 27, z: 7, face: -1.6, look: { tunic: '#7a8f3a', hair: '#e9e6df', beard: '#e9e6df', hat: 'feather', trim: '#4f6b2f', quiver: 1, skin: '#d9a27a' } },
  pella: { name: 'Pella the bowyer', x: -14.3, z: -15.4, face: .75, look: { tunic: '#2c8c8a', hair: '#c2532e', bun: 1, apron: '#8a4f2c' } },
  bess: { name: 'Bess the miller', x: -19, z: 17, face: 2.3, look: { tunic: '#d98a4a', hair: '#5b3a25', hat: 'straw', apron: '#f7efdc', skin: '#b97a50', scale: .97 } },
  tam: { name: 'Tam the shepherd', x: 10, z: 24, face: -2.8, look: { tunic: '#8a7bb0', hair: '#2f2a35', hat: 'cap', trim: '#e9d8a6', skin: '#8a5a3c' } },
  ivo: { name: 'Ivo the herbalist', x: -27, z: 1, face: 1.6, look: { tunic: '#4f9a6a', hair: '#d9b25a', long: 1, trim: '#f7efdc' } },
  greta: { name: 'Greta the mason', x: 18, z: -13, face: -.95, look: { tunic: '#8c8a86', hair: '#8a3f28', bun: 1, apron: '#5b4a3a', scale: 1.06 } },
  odo: { name: 'Odo the fisher', x: -4, z: 24, face: 2.9, look: { tunic: '#e6c14a', hair: '#777', beard: '#8c8c8c', hat: 'hood', skin: '#c98f66' } },
  sela: { name: 'Sela the innkeeper', x: -15, z: 28, face: 2.7, look: { tunic: '#c0503f', hair: '#1f1a22', long: 1, apron: '#f7efdc', skin: '#7a4c33' } },
  linnet: { name: 'Linnet the tailor', x: 18.4, z: 18.4, face: -2.36, look: { tunic: '#d86a9a', hair: '#8a5ab0', tail: 1, trim: '#f7efdc', skin: '#e0b08a', apron: '#f7efdc' } },
  bram: { name: 'Bram the grocer', x: 18.8, z: -4.4, face: -1.34, look: { tunic: '#6ca23c', hair: '#6b4226', beard: '#6b4226', hat: 'cap', trim: '#f7efdc', apron: '#f7efdc', skin: '#e0b08a', scale: 1.04 } },
  juno: { name: 'Juno of the shelter', x: SHELTER.x + 1.9 * Math.cos(SHELTER.r) + 4.6 * Math.sin(SHELTER.r), z: SHELTER.z - 1.9 * Math.sin(SHELTER.r) + 4.6 * Math.cos(SHELTER.r), face: SHELTER.r, look: { tunic: '#3f8f7a', hair: '#e08a4a', tail: 1, apron: '#f0e2c8', trim: '#f7efdc', skin: '#e0b08a' } },
  zahra: { name: 'Zahra the caravaner', x: 474, z: 77, face: 2.5, trader: 1, look: { tunic: '#2f86a8', hair: '#1f1a22', long: 1, trim: '#ffd257', skin: '#a56a42', gear: { coat: 'robes' } } },
  halla: { name: 'Halla the trapper', x: -34, z: -465, face: .9, trader: 1, look: { tunic: '#5b6b7a', hair: '#e9d08a', braids: 1, skin: '#f0c39a', gear: { coat: 'parka' }, scale: 1.05 } },
  kimo: { name: 'Kimo the pathfinder', x: -414, z: 124.5, face: -2.2, trader: 1, look: { tunic: '#5fa844', hair: '#2f2a35', curly: 1, skin: '#8a5a3c', gear: { coat: 'linen' } } },
  maro: { name: 'Elder Maro', x: -3.5, z: -23, face: .15, look: { tunic: '#5b4a8a', hair: '#fff', bald: 1, brow: '#fff', beard: '#fff', trim: '#ffd257', skin: '#c98f66', scale: .92 } }
};
const QUESTS = [
  { id: 'q1', by: 'bess', foe: 'gloop', need: 5, pay: 60, title: 'Jelly in the wheat', ask: ['Gloops! Great wobbling gloops, all through my wheat. They sit on the ears and the grain goes soggy.', 'Clear five of them out of Millfield and I will pay you 60 coins. Follow the west road to the windmill.'], wait: ['Millfield is down the west road. Look for the windmill, then look for the things that jiggle.'], done: ['Not a wobble left! You shoot straighter than my late husband, and he was a scarecrow maker.'] },
  { id: 'q2', by: 'tam', foe: 'hound', need: 4, pay: 110, title: 'Thorns in the pasture', ask: ['Thornhounds came down to Thistle Pasture. My sheep are up on the rocks and will not come down.', 'Four of them. They crouch before they leap, so dodge when you see it. 110 coins for the lot. Fire frightens them.'], wait: ['South-east, past the fence. When a hound crouches, roll aside.'], done: ['The flock is grazing again. Old Button even let me shear him. Here, you earned this.'] },
  { id: 'q3', by: 'ivo', foe: 'bat', need: 6, pay: 170, title: 'Wings over Lanternfall', ask: ['Moonmint grows only in the Lanternfall ruins, and duskwings have taken the place over.', 'You trained on bogeys, yes? Same idea, but these bite. Bring down six and I will pay 170 coins.'], wait: ['The ruins are west, up the hill road. Aim ahead of the wing, never at it.'], done: ['Listen to that. Silence. Glorious, leafy silence. Your coins, and my thanks.'] },
  { id: 'q4', by: 'greta', foe: 'golem', need: 1, pay: 280, title: 'The quarry walks', ask: ['I have cut stone for thirty years. Yesterday the stone got up and threw my cart.', 'Arrows will bounce off its hide. Go for the glowing crystals, one on the chest and one on the back. Bomb arrows crack it too.', 'Jump when it slams the ground. 280 coins if my quarry holds still again.'], wait: ['North-east to Greywedge Quarry. Crystals, front and back. Jump the shockwave.'], done: ['Ha! Best gravel I ever saw. Take your 280, and take care on the way to spending it.'] },
  { id: 'q5', by: 'odo', foe: 'mire', need: 1, pay: 450, title: 'What bit the boat', ask: ['Something took a bite out of my boat. I measured the bite. It was larger than the boat.', 'Mirefang, my gran called it. A dragon of the bay. When it draws breath its throat lights up. Put an arrow there and down it comes.', '450 coins. I sold the other half of the boat.'], wait: ['South road to the bay. Wait for the throat to glow, then shoot it.'], done: ['You did it? You truly did it? I am going fishing. I am going fishing right now!'] },
  { id: 'q6', by: 'sela', foe: 'frost', need: 1, pay: 750, title: 'Winter will not leave', ask: ['Every barrel in my cellar has frozen. The cold rolls down from Hoarpeak, and it has wings.', 'Hoarwing sleeps at the top. Pella sells fire arrows, and Linnet sells wool. Take both, or the cold gets you first.', 'The village put together 750 coins. The road climbs past the ruins.'], wait: ['Past the ruins, then up. Bring fire arrows, a warm coat and a full set of hearts.'], done: ['The ale is running! Drinks are on the house, and the house pays you 750.'] },
  { id: 'q7', by: 'maro', foe: 'ember', need: 1, pay: 1500, title: 'The mountain is awake', ask: ['I was a child when Cinderjaw last woke. We rebuilt this village from ash.', 'It is stirring again in the caldera beyond the quarry. I will not order anyone up there. I can only ask.', 'Take frost arrows and light clothes. Stay off the lava. If you come back, 1500 coins and a song about you, sung badly, forever.'], wait: ['Past the quarry and up into the caldera. Frost arrows. And please come back.'], done: ['The smoke has stopped. Look, everyone has come outside to see the sky.', 'Fletchwind has had many archers. It has had one dragonslayer. The island is safe because of you.'] },
  // side hunts, one in each far land, open from the start
  { id: 's1', side: 1, by: 'zahra', foe: 'stinger', need: 5, pay: 260, title: 'Stings in the sand', ask: ['Sandstingers have nested around the Sunken Pyramid, and my camels refuse to walk past it. I refuse too.', 'Clear five. The glowing tail is the soft spot, and frost slows them. 260 coins, in gold, not promises.'], wait: ['South-east of the oasis. When the tail lifts, get out of the way.'], done: ['The road is open! The camels send their regards. They spat, which is the same thing.'] },
  { id: 's2', side: 1, by: 'halla', foe: 'yeti', need: 4, pay: 340, title: 'Big feet', ask: ['Something is walking off with my traps. Whole. With the trees still attached.', 'Yetis, up in Howling Pass. Four of them. They hate fire. 340 coins, and do not go up there in a shirt.'], wait: ['Follow the road north to the ring of stones. Aim for the face.'], done: ['Quiet at last. I can hear the snow landing. Here, all 340.'] },
  { id: 's3', side: 1, by: 'kimo', foe: 'panther', need: 5, pay: 280, title: 'Eyes in the green', ask: ['You feel watched? You are. Shadow panthers, at the Temple of Vines.', 'They crouch, then they fly. Bring down five and the 280 coins are yours.'], wait: ['West along the path, to the stone steps. If you see yellow eyes, they saw you first.'], done: ['The parrots are singing again. Badly, but they are singing.'] }
];
const UPGRADES = [
  { id: 'heart', name: 'Heart vessel', desc: 'One more heart, for good.', price: () => 90 + (S.maxHp / 2 - 5 - S.gifts) * 70, can: () => S.maxHp < 24, buy() { S.maxHp += 2; S.hp = S.maxHp; } },
  { id: 'stam', name: 'Stamina vessel', desc: 'Run, climb and glide for longer.', price: () => 80 + (S.maxSt - 100) * 3, can: () => S.maxSt < 220, buy() { S.maxSt += 20; } },
  { id: 'brew', name: 'Hearty brew', desc: 'Fills every heart. Drink it here.', price: () => 15, can: () => S.hp < S.maxHp, full: 'You are healthy', buy() { S.hp = S.maxHp; Snd.p('heal'); } }
];
const CHESTS = [[-60, -95, 40], [165, -30, 45], [60, 160, 40], [-175, 40, 50], [-120, -150, 60], [20, -190, 60], [-75, 150, 40], [170, 60, 45], [-95, -238, 90], [245, -175, 110], [505, 88, 90], [620, 235, 130], [430, 190, 110], [-3, -464, 90], [-113, -634, 140], [59, -564, 130], [-392, 96, 90], [-612, 240, 130], [-520, 70, 110]];

const SAVE = 'fletchwind.v1';
const fresh = () => ({ stage: 'intro', hits: 0, coins: 0, hp: 10, maxHp: 10, maxSt: 100, bow: 'training', bows: ['training'], ammo: { wood: 30, fire: 0, ice: 0, bomb: 0 }, arrow: 'wood', quests: {}, bounty: null, bounties: 0, chests: [], seen: ['village'], tod: .36, best: 0, pos: null, ended: false, day: 1, name: '', look: null, gear: {}, wardrobe: [], potions: { heal: 0, great: 0 }, apples: 0, horses: {}, mount: null, trees: {}, caves: {}, gifts: 0, tips: {}, food: {}, seeds: {}, books: [], plots: [], buff: null, dogs: {}, dog: null });
let S = fresh();
const opt = { sens: 1, vol: .7, mus: .6, inv: false, guide: false, lead: true };
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage may be blocked: the game still runs */ } }, del(k) { try { localStorage.removeItem(k); } catch (e) { /* same */ } } };
const bowNow = () => BOWS.find(b => b.id === S.bow);
const defence = () => Object.values(S.gear).reduce((n, id) => n + (GEAR.find(g => g.id === id)?.def || 0), 0);
const gearFeet = () => GEAR.find(g => g.id === S.gear.feet) || {};
const isNight = () => S.tod >= DUSK || S.tod < DAWN;
const trained = () => S.stage === 'free';
const questOpen = i => trained() && !S.quests[QUESTS[i].id] && (i === 0 || QUESTS[i].side || S.quests[QUESTS[i - 1].id]?.s === 3);
