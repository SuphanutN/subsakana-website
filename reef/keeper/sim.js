/* กติกาและการเคลื่อนไหวทั้งหมดของด่าน ไม่ยุ่งกับการวาดหรือปุ่ม
   สถานะของด่าน (g) เป็นข้อมูลล้วนๆ จึงเซฟกลางด่านแล้วเล่นต่อได้ */
import { FISH, HELPERS, ENEMIES, ZONES, LEVELS, UPGRADES, FOOD_MAX, BRUSH, FILL, GROW } from './data.js?v=3';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const STAGE = [.52, .76, 1, 1.12], MEALS = [2, 6, 13], MULT = [0, 1, 2, 3.4];
export const MAXFISH = 24, LEAVE = 9;
const BOSS_HP = { bag: 150, thorn: 260, oil: 380, net: 560, heat: 800 };

/* world ให้ค่า W, H, top, floor (ขอบเขตน้ำ) และ corals = ตำแหน่งปะการัง 8 ต้น */
export function newRun(mode, n, helpers) {
  const g = { v: 1, mode, n, t: 0, cash: 0, up: { food: 0, count: 0, brush: 0 }, helpers: helpers.map(k => ({ k, x: .3 + .15 * helpers.indexOf(k), y: k === 'crab' || k === 'clam' || k === 'triton' ? 1 : .4, dir: 1, cd: 5, a: 0 })), fish: [], food: [], puffs: [], foes: [], bubbles: [], corals: [], thread: {}, id: 1, lost: 0, gained: 0, wave: 0, next: 0, warn: null, boss: 0, bossN: 0, done: null, inkT: 0 };
  if (mode === 'story') {
    const L = LEVELS[n], z = Math.floor(n / 4); Object.assign(g, { zone: z, cash: L.cash, foe: L.foe, gap: L.gap, next: n === 0 ? 75 : L.gap + 12 });
    makeCorals(g, L.corals, L.use, L.need);
  } else if (mode === 'endless') { Object.assign(g, { zone: Math.floor(Math.random() * 3), cash: 300, foe: ['bag'], gap: 42, next: 55, round: 1, knits: 0 }); makeCorals(g, 3, ['chromis', 'clown'], 8); }
  else if (mode === 'sprint') { Object.assign(g, { zone: 0, cash: 600, foe: ['bag', 'bottle'], gap: 45, next: 60, limit: 300 }); }
  else if (mode === 'rush') { Object.assign(g, { zone: 0, cash: 2500, foe: [], gap: 1e9, next: 25, up: { food: 1, count: 1, brush: 1 } }); }
  return g;
}
const ORDER = [5, 0, 6, 3, 2, 1, 4, 7];                                  // ต้นที่เห็นชัดมาก่อน
export function makeCorals(g, n, use, need) {
  g.corals = ORDER.slice(0, n).map((i, k) => { const a = FISH[use[k % use.length]].thread, b = k > 0 && use.length > 1 ? FISH[use[(k + 1) % use.length]].thread : null, big = need + Math.floor(k * .8); return { i, need: b && k % 2 ? { [a]: Math.ceil(big * .6), [b]: Math.ceil(big * .5) } : { [a]: big }, on: false, hp: 1 }; });
}
export const canKnit = (g, c) => !c.on && Object.entries(c.need).every(([k, v]) => (g.thread[k] ?? 0) >= v);
export const fishFor = (g, unlocked) => Object.keys(FISH).filter(k => FISH[k].at <= unlocked);
export const upCost = (g, k) => UPGRADES[k].cost[g.up[k]];

/* ev = ฟังก์ชันรับเหตุการณ์ (เสียง ข้อความ เอฟเฟกต์ สถิติ) */
export function makeSim(world, ev) {
  const zoneIs = (g, b) => ZONES[g.zone].bg === b;
  const has = (g, k) => g.helpers.find(h => h.k === k);
  const S = {
    buy(g, k) {
      const F = FISH[k]; if (g.done) return false;
      if (g.fish.length >= MAXFISH) { ev('fishFull'); return false; } if (g.cash < F.cost) { ev('poor'); return false; }
      g.cash -= F.cost; const w = world; g.fish.push({ id: g.id++, k, x: rnd(w.W * .25, w.W * .75), y: w.top + 6, dir: Math.random() < .5 ? -1 : 1, vx: 0, vy: 90, st: 0, meals: 0, food: 66, calm: 100, shed: rnd(3, 6), ph: rnd(6), tx: rnd(w.W * .2, w.W * .8), ty: lerp(w.top, w.floor, rnd(.35, .7)), tt: rnd(2, 5), dirty: 0, leave: 0, puff: 0, drop: 1 }); ev('buy', { x: g.fish.at(-1).x, y: w.top, k }); return true;
    },
    upgrade(g, k) { const c = upCost(g, k); if (c === undefined || g.done) return false; if (g.cash < c) { ev('poor'); return false; } g.cash -= c; g.up[k]++; ev('upgrade', { k }); return true; },
    feed(g, x, y, free) {
      if (g.done) return false; if (!free) { if (g.food.filter(f => !f.free).length >= FOOD_MAX[g.up.count]) { ev('full'); return false; } }
      g.food.push({ x: clamp(x, 20, world.W - 20), y: clamp(y, world.top, world.floor - 20), q: g.up.food, free: !!free, ph: rnd(6), t: 0 }); ev('drop', { x, y }); return true;
    },
    take(g, p) { if (p.got) return; p.got = 1; g.cash += p.v; g.gained += p.v; if (p.th) g.thread[p.th] = (g.thread[p.th] ?? 0) + p.n; ev('collect', p); },
    knit(g, c) {
      if (c.on || g.done) return false; if (!canKnit(g, c)) { ev('need', { i: c.i }); return false; }
      for (const k in c.need) g.thread[k] -= c.need[k]; c.on = true; c.hp = 1; c.glow = 1.2; const a = world.coral(c.i); ev('knit', { i: c.i, x: a.x, y: a.y }); if (g.mode === 'endless') { g.knits++; g.cash += 40 + 15 * g.round; } return true;
    },
    hit(g, e, x, y, mul = 1) {
      if (e.dead) return; const d = BRUSH[g.up.brush] * mul; e.hp -= d; e.hurt = .18; if (!e.boss) { const a = Math.atan2(e.y - y, e.x - x) || 0; e.kx = (e.kx ?? 0) + Math.cos(a) * 75; e.ky = (e.ky ?? 0) + Math.sin(a) * 60; } ev('hit', { x, y, d }); if (e.hp <= 0) S.kill(g, e);
    },
    kill(g, e) {
      if (e.dead) return; e.dead = true; for (const id of e.held ?? []) { const f = g.fish.find(q => q.id === id); if (f) f.held = 0; }
      const cash = e.boss ? 250 + 150 * (g.bossN ?? 0) : e.small ? 8 : Math.round(ENEMIES[e.k].hp * 1.6); g.puffs.push({ x: e.x, y: e.y, v: cash, th: null, n: 0, t: 0, ph: rnd(6), big: 1 });
      if (e.stole) for (const p of e.stole) g.puffs.push({ ...p, x: e.x + rnd(-40, 40), y: e.y + rnd(-30, 30), t: 0, got: 0 });
      if (e.k === 'oil' && !e.small && !e.boss) for (const s of [-1, 1]) S.spawn(g, 'oil', { x: e.x + s * 40, y: e.y, small: true, kx: s * 160 });
      if (e.boss) { if (!e.extra) { g.boss = 2; g.bossN++; } for (const o of g.foes) if (!o.dead && o !== e) { o.dead = true; for (const id of o.held ?? []) { const f = g.fish.find(q => q.id === id); if (f) f.held = 0; } ev('pop', o); } }
      ev(e.boss ? 'bossDown' : 'kill', { x: e.x, y: e.y, k: e.k });
    },
    spawn(g, k, o = {}) {
      const E = ENEMIES[k], boss = !!o.boss, side = Math.random() < .5 ? -1 : 1, hard = g.mode === 'endless' ? 1 + g.wave * .16 : g.mode === 'story' ? 1 + g.n * .06 : g.mode === 'rush' ? 1.1 : 1;
      const hp = boss ? BOSS_HP[k] * (g.mode === 'rush' ? 1.15 : 1) : E.hp * hard * (o.small ? .4 : 1), w = E.w * (boss ? 2.5 : o.small ? .62 : 1);
      const e = { id: g.id++, k, hp, max: hp, w, boss, small: o.small, x: o.x ?? (side < 0 ? -w * .4 : world.W + w * .4), y: o.y ?? (k === 'thorn' ? world.floor : k === 'net' ? world.top - 30 : rnd(world.top + 80, world.floor - 160)), dir: -side, ph: rnd(6), t: 0, kx: o.kx ?? 0, ky: 0, stun: 0, cd: boss ? 6 : 0, held: [], extra: o.extra };
      if (k === 'net' && !boss && o.x === undefined) e.x = rnd(world.W * .2, world.W * .8); if (boss) { e.x = side < 0 ? -w * .5 : world.W + w * .5; e.y = k === 'thorn' ? world.floor : world.H * .42; } g.foes.push(e); return e;
    },
    end: (g, how) => end(g, how),
    step(g, dt) {
      if (g.done) { move(g, dt, true); return; } g.t += dt; waves(g, dt); move(g, dt); helpers(g, dt); check(g);
    },
  };
  function waves(g, dt) {
    // ไม่ซ้ำเติม: ปลาเหลือน้อยหรือศัตรูยังเต็มจอ ให้รอบถัดไปมาช้าลง
    const few = g.t > 60 && g.mode !== 'rush' && g.fish.filter(f => !f.gone).length < 3, crowd = g.mode === 'story' && g.foes.length > 4 + g.n / 5; g.next -= dt * (g.warn || g.next < 5 ? 1 : crowd ? 0 : few && g.mode === 'story' ? .4 : 1); const list = g.warn;
    if (!list && g.next < 5 && g.boss !== 1) {
      if (g.mode === 'rush') { g.warn = [Object.keys(BOSS_HP)[g.bossN]]; g.bossIn = true; ev('bossWarn', { k: g.warn[0] }); return; }
      if (g.mode === 'story' && g.n % 4 === 3 && g.corals.every(c => c.on) && !g.boss) { g.warn = [ZONES[g.zone].boss]; g.bossIn = true; g.next = 5; ev('bossWarn', { k: g.warn[0] }); return; }
      const e = g.mode === 'endless' ? Object.keys(ENEMIES).filter((k, i) => i <= g.wave * .45) : g.foe, size = g.mode === 'endless' ? 1 + Math.floor(g.wave * .45) : Math.min(1 + Math.floor(g.wave * .32 + g.n * .07), 3 + Math.floor(g.n / 5));
      g.warn = Array.from({ length: Math.min(size, 14) }, (_, i) => i === 0 ? e[g.wave % e.length] : pick(e)); ev('warn', { k: g.warn[0] });
    }
    if (g.next <= 0 && g.warn) { if (g.bossIn) { S.spawn(g, g.warn[0], { boss: true }); g.boss = 1; g.bossIn = false; g.next = 1e9; ev('bossIn', { k: g.warn[0] }); } else { for (const k of g.warn) S.spawn(g, k); g.wave++; g.next = g.gap * (g.mode === 'endless' ? Math.max(.5, 1 - g.wave * .015) : 1); } g.warn = null; }
    if (g.mode === 'story' && g.n % 4 === 3 && !g.boss && !g.warn && g.corals.every(c => c.on) && g.next > 9) g.next = 8;
  }
  function check(g) {
    if (g.mode === 'story') { const all = g.corals.every(c => c.on), bossL = g.n % 4 === 3; if (all && (!bossL || g.boss === 2)) return end(g, 'win'); }
    if (g.mode === 'endless' && g.corals.every(c => c.on)) { g.round++; const u = Object.keys(FISH).slice(0, Math.min(8, 2 + g.round)), use = u.sort(() => Math.random() - .5).slice(0, 3); makeCorals(g, Math.min(8, 2 + g.round), use, 7 + g.round); g.zone = (g.zone + 1) % 5; ev('round'); }
    if (g.mode === 'sprint' && g.t >= g.limit) return end(g, 'time');
    if (g.mode === 'rush' && g.boss === 2) { if (g.bossN >= 5) return end(g, 'win'); g.boss = 0; g.next = 22; g.zone = g.bossN; ev('round'); }
    if (!g.fish.length && g.t > 3 && !g.puffs.length && g.cash < FISH.chromis.cost) return end(g, 'lose');
    if (!g.fish.length && g.lost && g.mode !== 'story' && !g.puffs.length) return end(g, g.mode === 'sprint' ? 'time' : 'lose');
  }
  function end(g, how) { g.done = how; g.doneT = 0; ev('end', { how }); }
  const startle = (g, f, n) => { if (f.k === 'fugu' && f.st > 0) { f.puff = 2; return; } f.calm -= n; f.scare = .4; };

  function move(g, dt, calm) {
    const { W, H, top, floor } = world, slow = has(g, 'shrimp') ? .86 : 1, heat = (zoneIs(g, 'hot') ? 1.25 : 1) * (g.foes.some(e => e.k === 'heat' && !e.dead) ? 1.9 : 1), schools = g.fish.filter(f => f.k === 'chromis').length >= 4;
    for (const f of g.fish) {
      const F = FISH[f.k], s = STAGE[f.st], r = F.w * s * .5; f.ph += dt * (4 + Math.hypot(f.vx, f.vy) * .045); f.shrimpT = Math.max(0, (f.shrimpT ?? 0) - dt); f.puff = Math.max(0, f.puff - dt); f.scare = Math.max(0, (f.scare ?? 0) - dt); f.nib = Math.max(0, (f.nib ?? 0) - dt); f.grow = Math.max(0, (f.grow ?? 0) - dt); f.dirty = Math.max(0, f.dirty - dt); if (!f.held) f.calm = Math.min(100, f.calm + 5 * dt);
      if (!calm) f.food -= dt * 1.75 * F.hungry * slow * heat;
      if (f.gone) { f.end = (f.end ?? 0) + dt; if (f.dead === 'eaten') { const e = g.foes.find(e => e.id === f.by && !e.dead); if (e) { f.x = lerp(f.x, e.x, dt * 9); f.y = lerp(f.y, e.y, dt * 9); } } else { f.y = Math.max(top + 8, f.y - 34 * dt); f.x += Math.sin(f.end * 2) * 8 * dt; } continue; }
      if (g.god) { f.calm = 100; f.food = Math.max(f.food, 80); }
      if (f.food <= 0) { f.food = 0; f.leave += dt; if (!f.told) { f.told = 1; ev('hungry', { k: f.k }); } if (f.leave > LEAVE) { die(g, f, 'starve'); continue; } } else { f.leave = Math.max(0, f.leave - dt * 2); f.told = 0; }
      if (f.calm <= 0) { die(g, f, 'eaten'); continue; }
      if (f.held) { f.vx *= .9; f.vy *= .9; continue; }
      // จะไปไหนต่อ
      let gx = f.tx, gy = f.ty, sp = 34 + F.w * .12; f.tt -= dt;
      if (f.food < 72 && !f.drop) { let b = null, bd = f.food < 40 ? 1e9 : 420; for (const q of g.food) if (!q.eaten) { const d = dist(f, q); if (d < bd) { bd = d; b = q; } } if (b) { gx = b.x - f.dir * r * .7; gy = b.y; sp = f.food < 35 ? 175 : 130; if (bd < r * .95 + 12) { b.eaten = 1; eat(g, f, b.q); } } }
      if (f.k === 'clown' && f.st > 0) { const e = g.foes.find(e => !e.dead && dist(e, f) < 170 + e.w * .3 && !e.boss); if (e && f.food > 25) { gx = e.x; gy = e.y; sp = 120; if (dist(e, f) < e.w * .5 + r) { e.hp -= dt * (1.2 + f.st); if (e.hp <= 0) S.kill(g, e); } } }
      if (f.k === 'kue' && f.st >= 2) { f.bite = (f.bite ?? 8) - dt; if (f.bite <= 0) { const e = g.foes.filter(e => !e.dead && !e.boss && e.w < 105).sort((a, b) => dist(a, f) - dist(b, f))[0]; if (e) { gx = e.x; gy = e.y; sp = 190; if (dist(e, f) < r + e.w * .3) { f.bite = 24; f.nib = .5; S.kill(g, e); ev('gulp', f); } } } }
      if (f.drop) { f.vy *= 1 - 1.4 * dt; if (f.vy < 14) f.drop = 0; }
      else {
        if (f.tt <= 0 || dist(f, { x: gx, y: gy }) < 14 && gx === f.tx) { f.tt = rnd(3, 8); f.tx = rnd(W * .06, W * .94); f.ty = clamp(f.y + rnd(-130, 130), top + r + 24, floor - r - (f.k === 'hokke' ? 0 : 40)); if (f.k === 'chromis') { const m = g.fish.find(o => o.k === 'chromis'); if (m && m !== f) { f.tx = clamp(m.tx + rnd(-90, 90), 40, W - 40); f.ty = clamp(m.ty + rnd(-60, 60), top + 40, floor - 50); f.tt = m.tt; } } }
        const d = Math.hypot(gx - f.x, gy - f.y) || 1, k = 1 - Math.exp(-2.6 * dt); f.vx = lerp(f.vx, (gx - f.x) / d * sp, k); f.vy = lerp(f.vy, (gy - f.y) / d * sp * .8, k);
      }
      f.x = clamp(f.x + f.vx * dt, r * .5, W - r * .5); f.y = clamp(f.y + f.vy * dt, top + r * .4, floor - r * .4); if (Math.abs(f.vx) > 7) f.dir = Math.sign(f.vx);
      // ผลัดปุย
      if (f.st > 0 && !calm && f.dirty <= 0 && f.food > 0) {
        let k = 1; if (f.k === 'chromis' && schools) k *= 1.35; if (zoneIs(g, 'night')) k *= f.k === 'nodoguro' ? 1.7 : has(g, 'jelly') ? 1 : .82; if (zoneIs(g, 'cold') && f.k === 'hokke') k *= 1.6; if (has(g, 'jelly')) k *= 1.22; if (f.food < 30) k *= .5;
        f.shed -= dt * k; if (f.shed <= 0) { f.shed = F.every * rnd(.88, 1.12); g.puffs.push({ x: f.x - f.dir * r * .3, y: f.y - r * .4, v: Math.round(F.val * MULT[f.st]), th: F.thread, n: f.st === 3 ? 2 : 1, t: 0, ph: rnd(6) }); ev('shed', f); }
      }
    }
    g.fish = g.fish.filter(f => !(f.gone && f.end > (f.dead === 'eaten' ? .55 : 4.5)));
    const drift = zoneIs(g, 'sunset') ? 26 : 0;
    for (const q of g.food) { q.t += dt; q.x += (Math.sin(q.t * 2 + q.ph) * 9 + drift) * dt; q.y += 44 * dt; if (q.y > floor + 8) { q.y = floor + 8; q.rest = (q.rest ?? 0) + dt; } }
    g.food = g.food.filter(q => !q.eaten && !(q.rest > 3.5) && q.x < W + 20);
    for (const p of g.puffs) { p.t += dt; if (p.got) { p.got += dt * 3.2; continue; } p.x = clamp(p.x + Math.sin(p.t * 1.4 + p.ph) * 14 * dt, 16, W - 16); if (p.y > top + 20) p.y -= (p.big ? 20 : 27) * dt; else p.wait = (p.wait ?? 0) + dt; }
    g.puffs = g.puffs.filter(p => p.got ? p.got < 2 : !(p.wait > (p.big ? 14 : 6)));
    for (const e of g.foes) foe(g, e, dt, calm); g.foes = g.foes.filter(e => !e.dead && !e.away);
    for (const c of g.corals) if (c.glow > 0) c.glow -= dt;
  }
  function eat(g, f, q) {
    f.food = Math.min(100, f.food + FILL[q]); f.nib = .45; f.leave = 0; const slow = zoneIs(g, 'cold') && f.k !== 'hokke' ? .7 : 1; f.meals += GROW[q] * slow * (f.k === 'blue' ? 1.6 : 1); ev('eat', f);
    if (f.st < 3 && f.meals >= MEALS[f.st]) { f.st++; f.grow = 1; f.shed = Math.min(f.shed, 3); ev('grow', f); }
  }
  /* ปลาตาย: eaten = ถูกศัตรูกลืน, starve = อดอาหาร */
  function die(g, f, how) {
    if (g.god || f.gone) return; const e = how === 'eaten' && g.foes.filter(e => !e.dead).sort((a, b) => (b.held?.includes(f.id) ? 1e6 : 0) - (a.held?.includes(f.id) ? 1e6 : 0) || dist(a, f) - dist(b, f))[0];
    f.gone = 1; f.dead = how; f.end = 0; f.held = 0; g.lost++; if (e) { f.by = e.id; e.held = (e.held ?? []).filter(i => i !== f.id); e.full = e.boss ? 1.2 : 2.6; e.gulp = .4; } ev('died', { k: f.k, x: f.x, y: f.y, how });
  }

  function foe(g, e, dt, calm) {
    const { W, top, floor } = world, live = g.fish.filter(f => !f.gone); e.t += dt; e.hurt = Math.max(0, (e.hurt ?? 0) - dt); e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= Math.exp(-5 * dt); e.ky *= Math.exp(-5 * dt); if (calm) return; if (e.stun > 0) { e.stun -= dt; return; } e.gulp = Math.max(0, (e.gulp ?? 0) - dt); if (e.full > 0 && !e.held.length) { e.full -= dt; return; }
    const go = (x, y, v) => { const d = Math.hypot(x - e.x, y - e.y) || 1; e.x += (x - e.x) / d * Math.min(v * dt, d); e.y += (y - e.y) / d * Math.min(v * dt, d); if (Math.abs(x - e.x) > 4) e.dir = Math.sign(x - e.x); return d; }, v = ENEMIES[e.k].v * (e.boss ? .62 : 1), near = (l = live) => l.filter(f => !f.held).sort((a, b) => dist(a, e) - dist(b, e))[0];
    for (const f of live) if (f.k === 'fugu' && f.st > 0 && dist(f, e) < e.w * .5 + 46) { f.puff = 1.5; if (!e.boss) { const a = Math.atan2(e.y - f.y, e.x - f.x); e.kx += Math.cos(a) * 460 * dt; e.ky += Math.sin(a) * 460 * dt; e.hp -= dt * 1.5; if (e.hp <= 0) return S.kill(g, e); } }
    if (e.boss) {
      e.cd -= dt; if (e.cd <= 0) { e.cd = { bag: 7, thorn: 8, oil: 7, net: 8, heat: 7 }[e.k]; const kids = { bag: ['bag'], thorn: ['thorn'], oil: ['oil'], net: ['net'], heat: ['heat', 'bag'] }[e.k]; if (g.foes.length < 6) S.spawn(g, pick(kids), e.k === 'net' || e.k === 'thorn' ? {} : { x: e.x, y: e.y, small: e.k === 'oil' }); ev('bossCall', e); }
    }
    if (e.k === 'thorn') {
      const c = g.corals.filter(c => c.on).map(c => ({ c, p: world.coral(c.i) })).sort((a, b) => Math.abs(a.p.x - e.x) - Math.abs(b.p.x - e.x))[0];
      if (c && !e.boss) { if (Math.abs(c.p.x - e.x) > 26 && e.y > floor - 6) { go(c.p.x, floor, v); } else if (go(c.p.x, c.p.y, v * 1.1) < 10) { c.c.hp -= dt / 13; e.eat = 1; if (c.c.hp <= 0) { c.c.on = false; c.c.hp = 1; for (const k in c.c.need) c.c.need[k] = Math.max(2, Math.ceil(c.c.need[k] * .6)); e.away = 1; ev('eaten', { i: c.c.i, x: c.p.x, y: c.p.y }); } } else e.eat = 0; }
      else { const f = e.boss && near(); if (f) go(f.x, Math.max(f.y, floor - 300), v * 1.9); else { e.tx ??= W * .5; if (go(e.tx, floor, v) < 12) e.tx = rnd(W * .15, W * .85); } for (const f of live) if (dist(f, e) < e.w * .5) startle(g, f, 26 * dt); if (!e.boss && e.t > 45) e.away = 1; }
      return;
    }
    if (e.k === 'bottle') {
      const p = g.puffs.filter(p => !p.got).sort((a, b) => dist(a, e) - dist(b, e))[0]; e.stole ??= []; if (e.stole.length >= 6 || e.t > 50) { go(W * (e.x < W / 2 ? -.2 : 1.2), e.y, v * 1.3); if (e.x < -60 || e.x > W + 60) e.away = 1; return; }
      if (p) { if (go(p.x, p.y, v) < e.w * .42) { p.got = 9; e.stole.push({ v: p.v, th: p.th, n: p.n, ph: p.ph, big: p.big }); e.gulp = .3; ev('steal', e); } } else go(W * .5 + Math.sin(e.t * .5) * W * .3, top + 150 + Math.sin(e.t) * 60, v * .6); return;
    }
    if (e.k === 'heat') { const f = near(); if (f) go(f.x, f.y, v * 1.25); else go(W / 2, top + 170, v); for (const f of live) if (dist(f, e) < e.w * .55 + 20) startle(g, f, (e.boss ? 28 : 17) * dt); return; }
    if (e.k === 'net') {
      if (e.held.length) { e.y = Math.min(e.y + 9 * dt, floor - 70); for (const [i, id] of e.held.entries()) { const f = g.fish.find(q => q.id === id); if (!f || f.gone) continue; const a = i / e.held.length * 6.28 + e.t * .6; f.x = lerp(f.x, e.x + Math.cos(a) * e.w * .22, dt * 5); f.y = lerp(f.y, e.y + Math.sin(a) * e.w * .2, dt * 5); f.calm -= (e.boss ? 13 : 10 + (g.n ?? 5) * .25) * dt; f.scare = .3; } e.held = e.held.filter(id => g.fish.some(q => q.id === id && !q.gone)); return; }
      const f = near(); if (f) go(f.x, f.y, v); else go(W / 2, floor - 90, v); const inn = live.filter(q => !q.held && !(q.k === 'fugu' && q.st > 0) && dist(q, e) < e.w * .62); if (f && dist(f, e) < e.w * .32) for (const q of inn.slice(0, e.boss ? 5 : 3)) { q.held = 1; e.held.push(q.id); ev('trap', q); } return;
    }
    if (e.k === 'bag') {
      const h = e.held[0] && g.fish.find(q => q.id === e.held[0] && !q.gone); if (h) { h.x = lerp(h.x, e.x, dt * 6); h.y = lerp(h.y, e.y, dt * 6); h.calm -= (e.boss ? 24 : 15 + (g.n ?? 5) * .4) * dt; h.scare = .3; e.y -= 8 * dt; e.y = Math.max(e.y, top + 60); return; } e.held = [];
      const f = near(live.filter(q => !(q.k === 'fugu' && q.st > 0))); if (!f) { go(W / 2 + Math.sin(e.t) * 200, top + 200, v * .6); return; } go(f.x, f.y + Math.sin(e.t * 1.6) * 26, v); if (dist(f, e) < e.w * .34 + 8) { f.held = 1; e.held = [f.id]; ev('trap', f); } return;
    }
    if (e.k === 'oil') { const f = near(live.filter(q => q.dirty <= 0)) ?? near(); if (f) { go(f.x, f.y, v); for (const q of live) if (q.dirty <= 0 && dist(q, e) < e.w * .42 + 14) { q.dirty = 16; startle(g, q, 26); ev('dirty', q); } else if (dist(q, e) < e.w * .42) startle(g, q, 16 * dt); } else go(W / 2, top + 200, v * .5); }
  }

  function helpers(g, dt) {
    const { W, top, floor } = world;
    for (const h of g.helpers) {
      h.cd -= dt; h.a = Math.max(0, h.a - dt); h.ph = (h.ph ?? 0) + dt; if (!h.px) { h.px = h.x * W; h.py = h.y >= 1 ? floor : lerp(top, floor, h.y); }
      const go = (x, y, v) => { const d = Math.hypot(x - h.px, y - h.py) || 1, m = Math.min(v * dt, d); h.px += (x - h.px) / d * m; h.py += (y - h.py) / d * m; if (Math.abs(x - h.px) > 5) h.dir = Math.sign(x - h.px); return d; }, roam = (v, y0, y1) => { if (h.tx === undefined || go(h.tx, h.ty, v) < 10) { h.tx = rnd(W * .1, W * .9); h.ty = rnd(y0, y1); } };
      if (h.k === 'seahorse') { const p = g.puffs.filter(p => !p.got).sort((a, b) => Math.hypot(a.x - h.px, a.y - h.py) - Math.hypot(b.x - h.px, b.y - h.py))[0]; if (p) { if (go(p.x, p.y, 92) < 32) { S.take(g, p); h.a = .3; } } else roam(30, top + 60, top + 220); }
      else if (h.k === 'crab') { roam(34, floor, floor); if (h.cd <= 0) { const f = g.fish.filter(f => !f.gone && !f.held && f.food < 42).sort((a, b) => a.food - b.food)[0]; if (f) { S.feed(g, f.x + rnd(-20, 20), Math.max(top + 10, f.y - 60), true); h.cd = 5.5; h.a = .5; } } }
      else if (h.k === 'clam') { h.px = W * .86; h.py = floor + 4; if (h.cd <= 0 && !g.puffs.some(p => p.clam && !p.got)) { g.puffs.push({ x: h.px, y: h.py - 34, v: 60 + 6 * (g.n ?? 5), th: null, n: 0, t: 0, ph: 0, pearl: 1, clam: 1 }); h.cd = 24; h.a = .8; ev('pearl', { x: h.px, y: h.py }); } }
      else if (h.k === 'shrimp') { const f = g.fish.filter(f => !f.gone && !f.held && (f.dirty > 0 || f.calm < 70)).sort((a, b) => a.calm - b.calm)[0]; if (f) { if (go(f.x, f.y, 130) < 46) { f.dirty = Math.max(0, f.dirty - 9 * dt); f.calm = Math.min(100, f.calm + 22 * dt); h.a = .3; f.shrimpT = .3; } } else roam(38, floor - 60, floor - 6); }
      else if (h.k === 'triton') { const e = g.foes.filter(e => !e.dead && e.k === 'thorn').sort((a, b) => Math.abs(a.x - h.px) - Math.abs(b.x - h.px))[0]; if (e) { if (go(e.x, e.y, 74) < e.w * .5 + 24) { e.hp -= dt * (5 + g.up.brush * 3); h.a = .2; if (e.hp <= 0) S.kill(g, e); } } else roam(20, floor, floor); }
      else if (h.k === 'jelly') roam(24, top + 60, floor - 180);
      else if (h.k === 'octopus') { roam(30, floor - 90, floor - 10); if (h.cd <= 0) { const l = g.foes.filter(e => !e.dead); if (l.length) { for (const e of l) { e.stun = Math.max(e.stun, e.boss ? 1.2 : 3.2); e.hp -= 2 + g.up.brush * 2.5; ev('ink', e); if (e.hp <= 0) S.kill(g, e); } h.cd = 11; h.a = 1; } } }
      else if (h.k === 'dolphin') { if (h.dash) { h.px += h.dir * 620 * dt; for (const e of g.foes) if (!e.dead && !(e.bump === h.dash) && Math.hypot(e.x - h.px, e.y - h.py) < e.w * .5 + 70) { e.bump = h.dash; S.hit(g, e, h.px, h.py, 7); } for (const p of g.puffs) if (!p.got && Math.hypot(p.x - h.px, p.y - h.py) < 110) S.take(g, p); if (h.px < -260 || h.px > W + 260) { h.dash = 0; h.cd = 19; } } else { h.px = -300; if (h.cd <= 0) { h.dir = Math.random() < .5 ? 1 : -1; h.px = h.dir > 0 ? -240 : W + 240; const e = g.foes[0]; h.py = e ? clamp(e.y, top + 60, floor - 60) : top + rnd(70, 180); h.dash = g.id++; ev('dash', h); } } }
    }
  }
  return S;
}
