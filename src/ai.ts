// ---------------------------------------------------------------------------
// The AI commanders. Each one plays through the same TeamInput and shop calls
// as a human: it reads the lane, the marked areas, the enemy's public queue and
// inventory, then gives orders. No resource cheats: difficulty changes how fast
// it reacts, how well it aims and dodges, and (Squire) how much it overpays.
// ---------------------------------------------------------------------------

import type { AbilityDef, Attr, GameState, HeroState, PlayerState, TeamId, UnitState, Vec } from './types';
import { C, clampToArena, fountainPos, laneCenterX, laneOf, type CouncilKey } from './data/constants';
import { HERO_BY_ID } from './data/heroes';
import { UNITS, UNIT_BY_ID, type UnitSpec } from './data/units';
import { ITEM_BY_ID, RECIPES } from './data/items';
import { BOON_BY_ID } from './data/boons';
import {
  shelfOpen, tomeCost, tryTome,
  abilityDamage, abilityOf, abilityReach, allocSkill, canAlloc, clashActive, councilCost, inTelegraph, itemPriceFor, keepCost, repairCost, sendInfo,
  takeBoon, tryBuyItem, tryCouncil, tryRepair, trySend, tryUpgradeKeep,
} from './engine';

const { sqrt, min, max, abs, PI, sin, cos, atan2, floor } = Math;
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const dist = (a: Vec, b: Vec) => { const x = a.x - b.x, y = a.y - b.y; return sqrt(x * x + y * y); };

/** Call once per step for every AI commander; it decides for itself when to think. */
export function aiThink(g: GameState, pl: PlayerState) {
  const ai = pl.ai;
  if (!ai || g.over) return;
  if (g.t >= ai.macroAt!) {
    ai.macroAt = g.t + 0.8 + ai.thinkInterval * 1.6;
    spendSkillPoints(g, pl);
    if (pl.hero.offer) choose(g, pl);
    if (g.rng() >= ai.skip! * 0.5) macro(g, pl);
  }
  if (g.t >= ai.nextThinkAt) {
    ai.nextThinkAt = g.t + ai.thinkInterval * (0.85 + g.rng() * 0.3);
    micro(g, pl);
  }
}

// ---------------------------------------------------------------- skill points

function spendSkillPoints(g: GameState, pl: PlayerState) {
  const h = pl.hero, order = HERO_BY_ID[h.defId].role === 'builder' ? [0, 2, 1] : [0, 1, 2];
  for (let guard = 0; h.skillPoints > 0 && guard < 30; guard++) {
    if (canAlloc(h, 3)) { allocSkill(g, pl, 3); continue; }
    const fresh = order.find(s => h.ranks[s] === 0); // one of each first, then deepen
    const slot = fresh !== undefined ? fresh : order.find(s => canAlloc(h, s));
    if (slot === undefined || !allocSkill(g, pl, slot)) return;
  }
}

// ------------------------------------------------------------------ perception

const foes: UnitState[] = [];
let nf = 0;
function look(g: GameState, lane: TeamId) { nf = 0; for (const u of g.units) if (u.lane === lane && u.hp > 0 && !u.wild) foes[nf++] = u; }
const worth = (u: UnitState) => (u.levy || u.raised ? 8 : UNIT_BY_ID[u.defId].cost / (UNIT_BY_ID[u.defId].pack ?? 1));

interface Spot { x: number; y: number; n: number; val: number; gain: number; big: number }
/** Best centre for a circle of radius r placed up to `reach` from `from`; foes are led by `lead` seconds of marching. */
function bestSpot(from: Vec, reach: number, r: number, lead: number, dmg: number, t: number): Spot | null {
  let best: Spot | null = null;
  const stride = max(1, floor(nf / 14));
  for (let i = 0; i < nf; i += stride) {
    const c = foes[i], still = t < c.ccUntil || c.hitAt || c.act ? 0 : 1, cx = c.pos.x, cy = c.pos.y + c.speed * lead * 0.85 * still * cos(c.ang), dx = cx - from.x, dy = cy - from.y;
    if (dx * dx + dy * dy > reach * reach) continue;
    let n = 0, val = 0, gain = 0, big = 0;
    for (let j = 0; j < nf; j++) {
      const u = foes[j], ex = u.pos.x - cx, ey = u.pos.y + (u.speed && !u.hitAt ? u.speed * lead * 0.85 * cos(u.ang) : 0) - cy, q = r + u.r * 0.4;
      if (ex * ex + ey * ey > q * q) continue;
      n++; val += worth(u); gain += min(u.hp, dmg); if (u.maxHp > big) big = u.maxHp;
    }
    if (!best || gain + val * 0.2 > best.gain + best.val * 0.2) best = { x: cx, y: cy, n, val, gain, big };
  }
  return best;
}
/** Best direction for something that travels in a line of half-width w. */
function bestLine(from: Vec, len: number, w: number, dmg: number): Spot | null {
  let best: Spot | null = null;
  const stride = max(1, floor(nf / 12));
  for (let i = 0; i < nf; i += stride) {
    const c = foes[i], dx = c.pos.x - from.x, dy = c.pos.y - from.y, d = sqrt(dx * dx + dy * dy) || 1;
    if (d > len) continue;
    const ux = dx / d, uy = dy / d;
    let n = 0, val = 0, gain = 0, big = 0, far = 0;
    for (let j = 0; j < nf; j++) {
      const u = foes[j], ex = u.pos.x - from.x, ey = u.pos.y - from.y, along = ex * ux + ey * uy;
      if (along < 0 || along > len || abs(ex * uy - ey * ux) > w + u.r * 0.6) continue;
      n++; val += worth(u); gain += min(u.hp, dmg); if (along > far) far = along; if (u.maxHp > big) big = u.maxHp;
    }
    if (!best || gain > best.gain) best = { x: from.x + ux * far, y: from.y + uy * far, n, val, gain, big };
  }
  return best;
}
const around = (p: Vec, r: number) => { let n = 0; for (let i = 0; i < nf; i++) if (dist(foes[i].pos, p) < r + foes[i].r) n++; return n; };

// ---------------------------------------------------------------------- micro

function aimAt(g: GameState, pl: PlayerState, x: number, y: number) {
  const j = pl.ai!.aimJitter, a = g.rng() * PI * 2, r = g.rng() * j;
  pl.input.aim = { x: x + cos(a) * r, y: y + sin(a) * r };
}
function walk(pl: PlayerState, x: number, y: number, attack: boolean) {
  const i = pl.input, l = laneOf(pl.team);
  i.moveTo = { x: clamp(x, l.x0 + 22, l.x1 - 22), y: clamp(y, C.HERO_MIN_Y, C.HERO_MAX_Y - 10) };
  i.attackMove = attack; i.attackTarget = -1;
}
function stay(pl: PlayerState) { const i = pl.input; i.moveTo = null; i.attackMove = false; i.attackTarget = -1; }

/** Step out of a marked area, if it is noticed in time. */
function dodge(g: GameState, pl: PlayerState): boolean {
  const h = pl.hero, ai = pl.ai!, t = g.t;
  for (const tg of g.telegraphs) {
    if (tg.lane !== pl.team || !inTelegraph(tg, h.pos, h.r * 0.4)) continue;
    if (tg.id !== ai.dodgeId) { ai.dodgeId = tg.id; ai.dodgeAt = tg.t0 + ai.react! * (0.8 + g.rng() * 0.5); ai.dodgeOk = g.rng() < ai.dodge!; }
    if (!ai.dodgeOk || t < ai.dodgeAt!) continue;
    // shortest way out
    let ex: number, ey: number, need: number;
    const dx = h.pos.x - tg.pos.x, dy = h.pos.y - tg.pos.y;
    if (tg.shape === 'line') { const c = cos(tg.ang), s = sin(tg.ang), side = dx * c - dy * s, k = abs(side) < 4 ? (h.pos.x < laneCenterX(pl.team) ? 1 : -1) : side >= 0 ? 1 : -1; ex = c * k; ey = -s * k; need = tg.w - abs(side) + 26; }
    else { const d = sqrt(dx * dx + dy * dy); if (d < 6) { ex = 0; ey = 1; } else { ex = dx / d; ey = dy / d; } need = tg.r - d + 26; }
    const left = tg.t1 - t;
    if (tg.r > 300 && need > h.d.ms * left * 1.25) continue; // a roar this close cannot be outrun
    const l = laneOf(pl.team), px = h.pos.x + ex * need;
    if (px < l.x0 + 18 || px > l.x1 - 18) { ex = -ex * 0.2; ey = ey >= 0 ? 1 : -1; } // walled in: slip along the lane
    walk(pl, h.pos.x + ex * (need + 14), h.pos.y + ey * (need + 14), false);
    if (need > h.d.ms * left) { // too slow on foot: spend a leap
      const s = [0, 1, 2].find(q => h.ranks[q] > 0 && t >= h.cds[q] && h.mana >= abilityOf(h, q).mana && ['dash', 'leapSlam'].includes(abilityOf(h, q).kind));
      if (s !== undefined) { pl.input.aim = { x: h.pos.x + ex * 300, y: h.pos.y + ey * 300 }; pl.input.cast[s] = true; }
      else useDash(pl, h.pos.x + ex * 300, h.pos.y + ey * 300, t);
    }
    return true;
  }
  return false;
}
function useDash(pl: PlayerState, x: number, y: number, t: number): boolean {
  const i = pl.hero.items.findIndex(it => it && ITEM_BY_ID[it.defId].active && (ITEM_BY_ID[it.defId].proc === 'stormstep' ? it.counter < 2 : t >= it.readyAt));
  if (i < 0) return false;
  pl.input.aim = { x, y }; pl.input.useItem[i] = true;
  return true;
}

function micro(g: GameState, pl: PlayerState) {
  const h = pl.hero, ai = pl.ai!, inp = pl.input, t = g.t;
  inp.move.x = inp.move.y = 0;
  if (h.dead) { if (!ai.wasDead) { ai.wasDead = true; ai.deaths = (ai.deaths ?? 0) + 1; } ai.rest = false; return; }
  ai.wasDead = false;
  if (clashActive(g)) { duel(g, pl); return; }
  look(g, pl.team);
  if (dodge(g, pl)) return;

  const def = HERO_BY_ID[h.defId], hp = h.hp / h.d.maxHp, fp = fountainPos(pl.team), cx = laneCenterX(pl.team), melee = h.d.range <= 200, builder = def.role === 'builder';
  const mates = g.teams[pl.team].players, slot = mates.indexOf(pl), spread = mates.length > 1 ? (slot - (mates.length - 1) / 2) * 120 : 0;
  let deep: UnitState | null = null, near0 = Infinity, atGate = 0, laneVal = 0, boss: UnitState | null = null;
  for (let i = 0; i < nf; i++) { const u = foes[i], d = dist(u.pos, h.pos); if (!deep || u.pos.y > deep.pos.y) deep = u; if (d < near0) near0 = d; if (u.pos.y > 960) atGate += worth(u) > 60 ? 2 : 1; laneVal += worth(u); if (u.defId === 'titan') boss = u; }
  const crowd = around(h.pos, 95);

  if (h.recallAt) { if (crowd && hp < 0.25) inp.stop = true; return; }

  // --- abilities first: they ride on top of whatever the legs are doing
  if (g.rng() >= ai.skip!) abilities(g, pl, { hp, crowd, laneVal, atGate, boss, near0 });
  if (h.channel || (h.cast && !h.cast.fired && (inp.cast[0] || inp.cast[1]))) return;

  // --- too hurt to stand here?
  const cautious = hp < ai.retreatPct || (hp < 0.45 && h.hp < 230 && crowd >= 3);
  if (ai.rest ? hp < 0.78 : cautious) {
    ai.rest = true;
    const far = dist(h.pos, fp);
    if (far > 430 && t >= h.recallReadyAt && near0 > 150) { stay(pl); inp.recall = true; return; }
    if (crowd >= 2 && far > 160) useDash(pl, fp.x, fp.y, t);
    if (far > 60) walk(pl, fp.x, fp.y, false); else stay(pl);
    return;
  }
  ai.rest = false;

  // --- leaks: the keep comes first
  if (deep && atGate >= 2 && h.pos.y < deep.pos.y - 330 && !boss) {
    if (t >= h.recallReadyAt && h.pos.y < 700 && near0 > 120 && ai.thinkInterval < 0.45) { stay(pl); inp.recall = true; return; }
    walk(pl, deep.pos.x, deep.pos.y - 20, false);
    return;
  }

  // --- quiet moments: relics, the Grub, wildlife, a breather
  const grub = g.units.find(u => u.defId === 'grub' && u.lane === pl.team && u.hp > 0);
  if (grub && atGate < 3 && crowd < 5) { inp.attackTarget = grub.id; inp.moveTo = null; if (dist(grub.pos, h.pos) > h.d.range + 200) walk(pl, grub.pos.x, grub.pos.y + (melee ? 0 : h.d.range * 0.6), false); return; }
  const rune = g.runes.find(r => r.lane === pl.team && (r.until - t) * h.d.ms > dist(r.pos, h.pos));
  if (rune && around(rune.pos, 130) < (melee ? 4 : 2) && atGate < 2 && hp > 0.45 && slot === nearestMate(g, pl, rune.pos)) { walk(pl, rune.pos.x, rune.pos.y, false); return; }
  const holdY = builder ? 900 : melee ? 690 : 790;
  if (!nf || !deep) {
    if (hp < 0.6 && g.drumAt - t > 5) { walk(pl, fp.x, fp.y, false); return; }
    let game: UnitState | null = null, bd = 420;
    for (const u of g.units) if (u.wild && u.lane === pl.team && u.hp > 0) { const d = dist(u.pos, h.pos); if (d < bd) { bd = d; game = u; } }
    if (game) { inp.attackTarget = game.id; inp.moveTo = null; return; }
    if (dist(h.pos, { x: cx + spread, y: holdY }) > 40) walk(pl, cx + spread, holdY, true); else stay(pl);
    return;
  }

  // --- the fight
  const cl = bestSpot(h.pos, 2000, 150, 0, 300, t)!, focus = deep.pos.y > 900 ? deep.pos : cl.y > 900 ? cl : cl;
  const prey = ai.thinkInterval < 0.45 ? priority(pl, melee, boss) : null;
  if (melee) {
    if (hp < ai.retreatPct + 0.14 && crowd >= 5) { walk(pl, h.pos.x + (cx - h.pos.x) * 0.3, h.pos.y + 110, false); return; } // give ground, let them string out
    if (prey) { inp.attackTarget = prey.id; inp.moveTo = null; inp.attackMove = false; return; }
    if (focus.y < 330 && laneVal < 400) { walk(pl, cx + spread, max(420, focus.y + 200), true); return; } // no need to meet them inside their own gate
    walk(pl, focus.x + spread * 0.5, focus.y + 12, true);
    return;
  }
  // ranged: stand off, kite what comes close, never with the back to a wall
  let danger: UnitState | null = null, dd = 150;
  for (let i = 0; i < nf; i++) { const u = foes[i]; if (UNIT_BY_ID[u.defId].range > 100 || t < u.ccUntil) continue; const d = dist(u.pos, h.pos) - u.r; if (d < dd) { dd = d; danger = u; } }
  if (danger && (dd < 105 || crowd >= 2) && !(h.swing && t < h.swing.hitAt)) {
    let ax = h.pos.x - danger.pos.x, ay = h.pos.y - danger.pos.y + 40;
    const l = sqrt(ax * ax + ay * ay) || 1; ax /= l; ay /= l;
    if (h.pos.y > 1010) { ax = h.pos.x < cx ? 1 : -1; ay = -0.35; } // cornered at the keep: slide across
    if (crowd >= 4 && hp < 0.6 && useDash(pl, h.pos.x + ax * 300, h.pos.y + ay * 300, t)) return;
    walk(pl, h.pos.x + ax * 120 + (cx - h.pos.x) * 0.12, h.pos.y + ay * 120, false);
    return;
  }
  if (prey && dist(prey.pos, h.pos) < h.d.range + 40) { inp.attackTarget = prey.id; inp.moveTo = null; return; }
  const dx = cx + spread + (focus.x - cx) * 0.55, dy = clamp(focus.y + h.d.range * 0.72, 480, 1040);
  if (dist(h.pos, { x: dx, y: dy }) > 46) walk(pl, dx, dy, false); else stay(pl);
}
function nearestMate(g: GameState, pl: PlayerState, p: Vec): number {
  let best = -1, bd = Infinity;
  g.teams[pl.team].players.forEach((q, i) => { if (q.hero.dead) return; const d = dist(q.hero.pos, p); if (d < bd) { bd = d; best = i; } });
  return best;
}
/** Is there one monster worth singling out? Menders, raisers, standards, engines at the gate. */
function priority(pl: PlayerState, melee: boolean, boss: UnitState | null): UnitState | null {
  const h = pl.hero, reach = melee ? 170 : h.d.range + 40;
  let best: UnitState | null = null, bs = 1.6;
  for (let i = 0; i < nf; i++) {
    const u = foes[i], d = dist(u.pos, h.pos) - u.r;
    if (d > reach) continue;
    let s = u.defId === 'priest' || u.defId === 'necro' ? 3 : u.defId === 'banner' ? 2.4 : u.defId === 'siege' ? (u.pos.y > 760 ? 3.2 : 1.8) : u.defId === 'imp' && !melee ? 1.9 : u.pos.y > 1000 && !u.levy ? 2 : 0;
    s += (1 - u.hp / u.maxHp) * 0.6 - d / 700;
    if (s > bs) { bs = s; best = u; }
  }
  return best ?? (boss && dist(boss.pos, h.pos) - boss.r < reach + 60 && around(h.pos, 90) < 4 ? boss : null);
}

// ------------------------------------------------------------------ abilities

interface Sense { hp: number; crowd: number; laneVal: number; atGate: number; boss: UnitState | null; near0: number }
/** Look at every ready ability and press the best one that is worth it. */
function abilities(g: GameState, pl: PlayerState, s: Sense) {
  const h = pl.hero, ai = pl.ai!, inp = pl.input, t = g.t, sharp = ai.thinkInterval < 0.45;
  // steer anything that follows the aim
  const cl = nf ? bestSpot(h.pos, 2000, 140, 0.2, 400, t) : null;
  if (cl) aimAt(g, pl, cl.x, cl.y);
  if (h.channel || h.motion || (h.cast && !h.cast.fired) || inp.cast.some(Boolean)) return;
  const mana = h.mana / h.d.maxMana, urgent = s.atGate >= 2 || s.hp < 0.4;
  for (const slot of [3, 2, 1, 0]) {
    const ab = abilityOf(h, slot);
    if (h.ranks[slot] < 1 || t < h.cds[slot] || h.mana < ab.mana) continue;
    if (ab.kind === 'buildTower') { if (tower(g, pl, ab, slot, s)) { inp.cast[slot] = true; return; } continue; }
    if (!nf) continue;
    if (slot === 3 ? ultimate(g, pl, ab, s) : basic(g, pl, ab, s, mana, urgent, sharp)) { inp.cast[slot] = true; return; }
  }
}

function basic(g: GameState, pl: PlayerState, ab: AbilityDef, s: Sense, mana: number, urgent: boolean, sharp: boolean): boolean {
  const h = pl.hero, p = ab.p, t = g.t, dmg = abilityDamage(ab, h) + (p.dps ?? 0) * (p.dur ?? 0) * 0.7 * h.d.spellAmp, reach = abilityReach(ab);
  const bar = (urgent ? 0.8 : mana > 0.75 ? 1.5 : mana > 0.4 ? 1.9 : 2.6) * (sharp ? 1 : 0.8); // how many full-value bodies justify the mana
  const good = (q: Spot | null) => !!q && (q.gain >= dmg * bar || (q.big > dmg * 3 && q.val > 60 && q.gain >= dmg * 0.95 && mana > 0.35) || (urgent && q.n >= 2));
  switch (ab.kind) {
    case 'coneSlash': { const q = bestSpot(h.pos, p.range + 10, p.range * 0.62, 0.1, dmg, t); if (!good(q)) return false; aimAt(g, pl, q!.x, q!.y); return true; }
    case 'nova': {
      let gain = 0, n = 0, big = 0; // everything around the hero
      for (let i = 0; i < nf; i++) if (dist(foes[i].pos, h.pos) < p.r + foes[i].r * 0.4) { n++; gain += min(foes[i].hp, dmg); big = max(big, worth(foes[i])); }
      return gain >= dmg * bar || n >= 5 || (s.hp < 0.5 && n >= 3) || (big >= 120 && n >= 1 && mana > 0.5);
    }
    case 'targetStun': {
      let best: UnitState | null = null, bs = 0;
      for (let i = 0; i < nf; i++) {
        const u = foes[i];
        if (dist(u.pos, h.pos) > p.range + u.r * 0.5 || t < u.ccUntil) continue;
        const v = worth(u) + (u.act && !u.act.done ? 120 : 0) + (u.defId === 'priest' || u.defId === 'necro' ? 80 : 0) + (u.pos.y > 960 ? 60 : 0) + (u.defId === 'titan' ? 90 : 0);
        if (v > bs) { bs = v; best = u; }
      }
      if (!best || (bs < 38 && mana < 0.8 && !urgent)) return false;
      aimAt(g, pl, best.pos.x, best.pos.y);
      return true;
    }
    case 'leapSlam': {
      if (s.hp < 0.42 && !p.line) return false;
      const q = p.line ? bestLine(h.pos, p.dash, p.width / 2, dmg) : bestSpot(h.pos, p.dash + 20, p.r, 0.5, dmg, t);
      if (!good(q) || (h.d.range > 200 && s.hp < 0.7)) return false;
      if (p.line) { const dx = q!.x - h.pos.x, dy = q!.y - h.pos.y, d = sqrt(dx * dx + dy * dy) || 1; aimAt(g, pl, h.pos.x + (dx / d) * p.dash, h.pos.y + (dy / d) * p.dash); } else aimAt(g, pl, q!.x, q!.y);
      return true;
    }
    case 'projectile': {
      const w = p.r + 6, q = p.atAim ? bestSpot(h.pos, p.maxDist, p.explodeR * 0.85, 0.5, dmg + p.explodeDmg * h.d.spellAmp, t) : p.explodeR ? bestSpot(h.pos, p.maxDist * 0.9, p.explodeR * 0.8, 0.4, dmg + p.explodeDmg, t) : p.count > 1 ? bestSpot(h.pos, (p.maxDist ?? 600) * 0.85, 120, 0.2, dmg, t) : bestLine(h.pos, p.maxDist ?? 600, w, dmg);
      if (!good(q)) return false;
      aimAt(g, pl, q!.x, q!.y);
      return true;
    }
    case 'zone': case 'callDown': case 'mobileZone': case 'wall': {
      const r = ab.kind === 'wall' ? p.len * 0.42 : p.r, lead = ab.cast + (p.delay ?? (ab.kind === 'wall' ? 0.9 : 0.3)), q = bestSpot(h.pos, reach, r * 0.92, lead, max(dmg, 90), t), cc = !!(p.root || p.confuse || p.slow || p.pull);
      if (!q || !(cc ? q.n >= (urgent ? 2 : mana > 0.6 ? 3 : 4) || q.val >= 130 : good(q))) return false;
      if (p.allyDmg || p.heal) { const mid = { x: (q.x + h.pos.x) / 2, y: (q.y + h.pos.y) / 2 }; aimAt(g, pl, mid.x, mid.y); } else aimAt(g, pl, q.x, q.y + (ab.kind === 'wall' ? 34 : 0));
      return true;
    }
    case 'summon': if (s.laneVal < 110 && !urgent) return false; { const q = bestSpot(h.pos, reach, 150, 0.4, 200, t); if (q) aimAt(g, pl, q.x, q.y + 30); return !!q; }
    case 'dash': {
      if (s.crowd >= 3 && (s.hp < 0.6 || s.crowd >= 5)) { const fp = fountainPos(pl.team); aimAt(g, pl, h.pos.x + (laneCenterX(pl.team) - h.pos.x) * 0.5, min(1040, h.pos.y + 250) + (h.pos.y > 960 ? -400 : 0)); void fp; return true; }
      return false;
    }
    case 'buffSelf': {
      const close = around(h.pos, h.d.range > 200 ? 380 : 210), fight = close >= 3 || (!!s.boss && dist(s.boss.pos, h.pos) < 420);
      if (p.heal || p.healMissPct || p.hot) { const back = (((p.heal ?? 0) + (p.healLvl ?? 0) * h.level) * 0.9 + (p.healMissPct ?? 0) * (h.d.maxHp - h.hp)) / h.d.maxHp; if (1 - s.hp > back * 0.9 || (s.hp < 0.55 && s.crowd)) return true; return !!(p.msPct || p.asPct || p.dmgPct || p.dodge) && fight && s.hp < 0.8; }
      if (p.shield || p.armor || p.reflect) return s.crowd >= 3 || (s.hp < 0.55 && s.crowd >= 1) || (fight && s.crowd >= 2 && mana > 0.6);
      if (p.auraDps || p.drainDps) return around(h.pos, (p.auraR ?? p.drainR) * 0.95) >= 3 || (s.hp < 0.6 && s.crowd >= 1);
      if (p.echo) return fight && [0, 1].some(k => h.ranks[k] > 0 && h.cds[k] - t < 1 && h.mana > ab.mana + abilityOf(h, k).mana);
      if (p.manaGain) return mana < 0.6 || (fight && h.cds[0] - t < 1.5);
      return fight;
    }
  }
  return false;
}

/** Ultimates are for hordes, the Siege, and the brink of defeat. */
function ultimate(g: GameState, pl: PlayerState, ab: AbilityDef, s: Sense): boolean {
  const h = pl.hero, ai = pl.ai!, T = g.teams[pl.team], p = ab.p, t = g.t, brink = T.castleHp / T.castleMaxHp < 0.35;
  let bar = ai.ultThreshold * (0.55 + min(1.4, t / 700)); // hordes grow: so does what counts as one
  if (brink || s.atGate >= 5) bar *= 0.45; else if (s.atGate >= 3 || s.hp < 0.35) bar *= 0.7;
  if (h.cds[3] < t - 60) bar *= 0.7; // it has been ready for a while: stop hoarding
  // a bigger wave is about to march: hold it, unless this is already dangerous
  if (ai.thinkInterval < 0.3 && !brink && s.atGate < 3 && g.drumAt - t < 6) { let v = 0; for (const q of g.teams[1 - pl.team].players) for (const id of q.sendQueue) v += UNIT_BY_ID[id].cost / (UNIT_BY_ID[id].pack ?? 1); if (v > s.laneVal * 1.3) return false; }
  const bossNear = !!s.boss && dist(s.boss.pos, h.pos) < 460;
  if (s.laneVal < bar && !(bossNear && s.boss!.hp > s.boss!.maxHp * 0.25)) return false;
  const dmg = abilityDamage(ab, h);
  const local = (r: number) => { let v = 0; for (let i = 0; i < nf; i++) if (dist(foes[i].pos, h.pos) < r) v += worth(foes[i]); return v; };
  switch (ab.kind) {
    case 'transform': return local(330) >= bar * 0.6 || (bossNear && local(260) > 0);
    case 'beam': { let v = 0; for (let i = 0; i < nf; i++) if (foes[i].pos.y < h.pos.y + 30) v += worth(foes[i]); if (v < bar * 0.7) return false; aimAt(g, pl, laneCenterX(pl.team), h.pos.y - 300); return true; }
    case 'barrage': if (p.smart || p.sweep) { if (p.sweep) { let v = 0; for (let i = 0; i < nf; i++) if (foes[i].pos.y < h.pos.y + 150) v += worth(foes[i]); return v >= bar * 0.7; } return true; } // falls through
    default: {
      const r = ab.kind === 'summon' ? 190 : p.r * 0.9, lead = ab.cast + (p.delay ?? 0.4), q = bestSpot(h.pos, abilityReach(ab), r, lead, max(dmg, 300), t);
      if (!q || (q.val < bar * 0.5 && !(bossNear && q.big > 1500))) return false;
      aimAt(g, pl, q.x, q.y + (ab.kind === 'summon' ? 40 : 0));
      return true;
    }
  }
}

// --------------------------------------------------------------- the Wallwright

// where a fortress wants its towers, relative to the lane centre: slows up front, coils in the heart, spires behind
const PLAN: [string, number, number][] = [['c', 0, 660], ['a', -96, 740], ['r', 60, 720], ['a', 110, 800], ['r', -50, 820], ['c', 20, 870], ['a', -130, 880], ['r', 120, 900], ['a', 0, 940]];
function tower(g: GameState, pl: PlayerState, ab: AbilityDef, slot: number, s: Sense): boolean {
  const h = pl.hero, t = g.t, p = ab.p, cx = laneCenterX(pl.team), mine = g.towers.filter(w => w.player === pl.id && !w.arena), same = mine.filter(w => w.slot === slot);
  const tuneCost = p.goldCost * 0.3;
  if (ab.id === 'citadel') {
    const c = same[0];
    if (!c) { if (pl.gold < p.goldCost + 40 || (s.laneVal < 60 && t < 900)) return false; pl.input.aim = { x: cx, y: clamp(h.pos.y - 170, 760, 900) }; return true; }
    if (pl.gold < tuneCost + 60 || (c.hp > c.maxHp * 0.6 && s.laneVal < pl.ai!.ultThreshold)) return false;
    pl.input.aim = { x: c.pos.x, y: c.pos.y };
    return dist(c.pos, h.pos) < p.reach + 40;
  }
  const count = mine.filter(w => w.kind !== 'citadel').length, want = 'acr'[slot];
  if (count < C.TOWER_CAP && pl.gold >= p.goldCost + (count < 3 ? 0 : 60)) {
    for (const [k, ox, y] of PLAN) {
      if (k !== want) continue;
      const pos = { x: cx + ox, y };
      if (mine.some(w => dist(w.pos, pos) < 40) || around(pos, 60) > 2) continue;
      if (dist(pos, h.pos) > p.reach) continue;
      pl.input.aim = pos;
      return true;
    }
  }
  // hands free: patch and overcharge whatever is working hardest
  if (pl.gold < tuneCost + 40) return false;
  let best: (typeof same)[number] | null = null, bs = 1.4;
  for (const w of same) {
    if (dist(w.pos, h.pos) > p.reach || t < w.overUntil!) continue;
    const n = around(w.pos, w.baseRange), v = (1 - w.hp / w.maxHp) * 4 + min(4, n * 0.45);
    if (v > bs && (n >= 2 || w.hp < w.maxHp * 0.5)) { bs = v; best = w; }
  }
  if (!best) return false;
  pl.input.aim = { x: best.pos.x, y: best.pos.y };
  return true;
}

// ------------------------------------------------------------------ the Clash

function duel(g: GameState, pl: PlayerState) {
  const h = pl.hero, ai = pl.ai!, inp = pl.input, t = g.t, melee = h.d.range <= 200, A = C.CLASH_ARENA;
  let foe: HeroState | null = null, bs = -Infinity;
  for (const q of g.teams[1 - pl.team].players) { const f = q.hero; if (f.dead) continue; const s = -dist(f.pos, h.pos) - (f.hp / f.d.maxHp) * 160; if (s > bs) { bs = s; foe = f; } }
  if (!foe) { stay(pl); return; }
  const d = dist(foe.pos, h.pos), lead = 0.18 * (ai.dodge ?? 0.5), fv = foe.motion ? 0 : foe.speed, tx = foe.pos.x + sin(foe.ang) * fv * lead, ty = foe.pos.y + cos(foe.ang) * fv * lead;
  aimAt(g, pl, tx, ty);
  if (t >= ai.strafeAt!) { ai.strafeAt = t + 0.5 + g.rng() * 0.9; ai.strafe = g.rng() < 0.5 ? 1 : -1; }

  // legs: out of the fire, then the right distance
  let gx = 0, gy = 0, flee = false;
  for (const z of g.zones) if (z.arena && z.owner !== pl.team && z.kind !== 'banner' && z.kind !== 'starfall') { const ex = h.pos.x - z.pos.x, ey = h.pos.y - z.pos.y, q = sqrt(ex * ex + ey * ey) || 1, r = z.kind === 'wall' ? 60 : z.kind === 'beamfire' || z.kind === 'rattide' ? z.p.width + 40 : z.r + 14; if (q < r && g.rng() < ai.dodge!) { gx += ex / q; gy += ey / q; flee = true; } }
  if (flee) { const l = sqrt(gx * gx + gy * gy) || 1; const p = clampToArena({ x: h.pos.x + (gx / l) * 110, y: h.pos.y + (gy / l) * 110 }); inp.moveTo = p; inp.attackMove = false; inp.attackTarget = -1; }
  else if (melee) {
    const low = h.hp / h.d.maxHp < 0.25 && foe.hp / foe.d.maxHp > 0.45 && ai.thinkInterval < 0.3;
    if (low) { const a = atan2(h.pos.x - foe.pos.x, h.pos.y - foe.pos.y) + ai.strafe! * 0.5; inp.moveTo = clampToArena({ x: h.pos.x + sin(a) * 120, y: h.pos.y + cos(a) * 120 }); inp.attackTarget = -1; inp.attackMove = false; }
    else { inp.attackTarget = -(foe.player + 2); inp.moveTo = null; }
  } else {
    const want = foe.d.range > 200 ? min(h.d.range * 0.8, 300) : 260, a = atan2(h.pos.x - foe.pos.x, h.pos.y - foe.pos.y) + ai.strafe! * (d < want * 0.7 ? 0.55 : 0.9), r = clamp(d + (d < want ? 90 : -60), 90, want);
    let p = { x: foe.pos.x + sin(a) * r, y: foe.pos.y + cos(a) * r };
    if (dist(p, A) > A.r - 24) { const b = atan2(h.pos.x - A.x, h.pos.y - A.y) + ai.strafe! * 0.6; p = { x: A.x + sin(b) * (A.r - 34), y: A.y + cos(b) * (A.r - 34) }; }
    inp.moveTo = clampToArena(p); inp.attackMove = false; inp.attackTarget = -1;
  }
  if (h.motion || h.channel || (h.cast && !h.cast.fired) || g.rng() < ai.skip! || inp.cast.some(Boolean)) return;

  // hands: control, then damage, then whatever keeps us standing
  const hp = h.hp / h.d.maxHp;
  for (const slot of [3, 1, 0, 2]) {
    const ab = abilityOf(h, slot), p = ab.p;
    if (h.ranks[slot] < 1 || t < h.cds[slot] || h.mana < ab.mana) continue;
    let go = false;
    switch (ab.kind) {
      case 'coneSlash': go = d < p.range * 0.95; break;
      case 'nova': go = d < p.r * 0.92; break;
      case 'targetStun': go = d < p.range; break;
      case 'leapSlam': go = d < p.dash + (p.r ?? 0) * 0.5 && (d > 60 || !!p.line); if (go && p.line) pl.input.aim = clampToArena({ x: h.pos.x + ((tx - h.pos.x) / d) * p.dash, y: h.pos.y + ((ty - h.pos.y) / d) * p.dash }); break;
      case 'projectile': go = d < (p.maxDist ?? 600) * 0.8; break;
      case 'dash': go = !melee && d < 120; if (go) pl.input.aim = clampToArena({ x: h.pos.x - (foe.pos.x - h.pos.x), y: h.pos.y - (foe.pos.y - h.pos.y) }); break;
      case 'buffSelf': go = p.heal || p.healMissPct ? hp < 0.65 : p.shield || p.armor || p.dodge ? d < 260 : p.auraDps || p.drainDps ? d < (p.auraR ?? p.drainR) + 20 : p.echo ? h.mana > 90 : d < h.d.range + 60; break;
      case 'transform': go = d < 220; break;
      case 'beam': go = d < 260; break;
      case 'buildTower': go = true; pl.input.aim = clampToArena({ x: (h.pos.x * 2 + tx) / 3, y: (h.pos.y * 2 + ty) / 3 }); break;
      default: go = d < abilityReach(ab) + 40;
    }
    if (go) { inp.cast[slot] = true; break; }
  }
  if (melee && d > 190) useDash(pl, tx, ty, t);
}

// ---------------------------------------------------------------------- macro

const GIFT_FOR: Record<string, Partial<Record<string, number>>> = {
  giantblood: { tank: 1.35, bruiser: 1.2 }, drumheart: { tank: 1.25, bruiser: 1.15 }, secondwind: { tank: 1.15, bruiser: 1.15, duelist: 1.15 }, redharvest: { bruiser: 1.25, duelist: 1.2, tank: 1.15 },
  quickhands: { mage: 1.3, support: 1.25, builder: 0.8 }, longshadow: { mage: 1.2, support: 1.15, builder: 1.25 }, deepwell: { mage: 1.1, support: 1.1, marksman: 0.8 }, bully: { mage: 1.15, support: 1.1, duelist: 1.1 }, longroad: { marksman: 1.1, builder: 0.7 },
};
/** One of three: what suits the champion, with a good deal of whim, so no two of them grow alike. */
function choose(g: GameState, pl: PlayerState) {
  const h = pl.hero, ai = pl.ai!, role = HERO_BY_ID[h.defId].role; if (!h.offer) { ai.boonAt = undefined; return; }
  if (g.t < (ai.boonAt ??= g.t + 1 + g.rng() * 3)) return;
  let best = 0, bw = -1; h.offer.forEach((id, i) => { const b = BOON_BY_ID[id], w = (ai.whim ? 1 : b.ab ? 1.1 : GIFT_FOR[id]?.[role] ?? 1) * (ai.whim ? g.rng() : 0.6 + 0.8 * g.rng()); if (w > bw) { bw = w; best = i; } });
  takeBoon(g, pl, best); ai.boonAt = undefined;
}

/** Spend: a keep when it is time, then sends, steel and training in proportion. */
function macro(g: GameState, pl: PlayerState) {
  const ai = pl.ai!, t = g.t, h = pl.hero, T = g.teams[pl.team], E = g.teams[1 - pl.team], m = ai.priceMult, S = (ai.spent ??= { send: 0, item: 0, council: 0, keep: 0 });
  const mine = T.castleHp / T.castleMaxHp, theirs = E.castleHp / E.castleMaxHp, toDrum = g.drumAt - t, mood = ai.mood!, sharp = ai.thinkInterval < 0.2;

  // the walls
  if (t >= pl.repairReadyAt && mine < 0.62 && T.castleMaxHp - T.castleHp > C.REPAIR_AMOUNT * 0.8) { const c = repairCost(pl) * m; if (pl.gold > c * (mine < 0.3 ? 1 : mine < 0.45 ? 1.5 : 2.4) && c < 200 + t * 0.8 && tryRepair(g, pl, m)) S.item += c; }

  // the next keep
  const next = keepCost(pl) * m, wantKeep = pl.baseLevel === 1 ? t > 170 + mood * -25 : pl.baseLevel === 2 ? t > 410 + mood * -40 : false;
  let saving = 0;
  if (wantKeep) { if (pl.gold >= next + 20) { if (tryUpgradeKeep(g, pl, m)) S.keep += next; } else saving = pl.baseLevel === 1 ? 0.62 : 0.55; }

  // how much of every coin goes to the horde
  const heroDown = E.players.every(p => p.hero.dead), pushing = t < (ai.pushUntil ?? 0);
  if (!pushing && t > ai.pushAt!) { ai.pushAt = t + 130 + g.rng() * 90; if (mine > 0.3) ai.pushUntil = t + 22; }
  let share = (t < 90 ? 0.6 : t < 300 ? 0.5 : 0.46) + mood * 0.05;
  if (mine < theirs - 0.25) share -= 0.05; // hold first
  if (mine < 0.4 && theirs > 0.5) share -= 0.06;
  if (theirs < 0.3) share += 0.12;
  if (g.twilightLevel) share += 0.12;
  share *= ai.sendMult * (ai.greed ?? 1);
  if (ai.plan) { const [k, m] = ai.plan.split(':'), end = m ? parseFloat(m) * 60 : 1e9; if (t < end) share = k === 'horde' ? 9 : k === 'forge' ? 0 : share; }
  const pot = pl.gold * (1 - saving), total = S.send + S.item + S.council + pot;
  let budget = share * total - S.send;
  if (pushing || heroDown) budget = max(budget, pot * 0.75);
  budget = clamp(budget, 0, pot);
  // commit late: the queue is public
  const window = sharp ? 5 : ai.thinkInterval < 0.45 ? 11 : 20;
  if (budget > 14 && toDrum < window) budget -= send(g, pl, budget, pushing || heroDown || theirs < 0.35);

  // steel and training with the rest
  let rest = pot - max(0, budget);
  if (rest < 60) return;
  const councilShare = t < 200 ? 0 : t < 480 ? 0.2 : 0.34;
  if (S.council < councilShare * (S.item + S.council + rest)) { const c = train(g, pl, rest); if (c > 0) { S.council += c; rest -= c; return; } }
  const spent = buy(g, pl, rest);
  if (spent > 0) S.item += spent;
  else if (spent < 0) { const c = read(g, pl, rest); if (c > 0) S.item += c; else if (c < 0) { const d = train(g, pl, rest); if (d > 0) S.council += d; } } // bags full of masterworks
}

/** Fill the muster queue against what the enemy fields. Returns gold spent. */
function send(g: GameState, pl: PlayerState, budget: number, press: boolean): number {
  const ai = pl.ai!, S = ai.spent!, t = g.t, E = g.teams[1 - pl.team], start = budget;
  let mage = 0, close = 0, aoe = 0, n = 0, antiAir = 0, walls = 0;
  for (const q of E.players) { const d = HERO_BY_ID[q.hero.defId]; n++; if (d.attr === 'int') mage++; if (d.atkRange < 200) close++; for (let s = 0; s < 3; s++) { const a = abilityOf(q.hero, s); if ((a.p.r ?? 0) > 100 || a.p.pierce) aoe++; } }
  mage /= n; close /= n; aoe /= n * 3;
  for (const w of g.towers) if (w.lane === E.id && !w.arena) { walls++; if (w.kind === 'tempest' || w.kind === 'citadel') antiAir++; }
  const have = (id: string) => pl.sendQueue.reduce((k, x) => k + (x === id ? 1 : 0), 0);
  for (let guard = 0; guard < 26; guard++) {
    let best: UnitSpec | null = null, bw = 0;
    const bulk = have('ogre') + have('golem') * 2 + have('avatar') * 4 + have('revenant'), bodies = pl.sendQueue.length;
    for (const u of UNITS) {
      const cost = u.cost * ai.priceMult;
      if (cost > budget || cost > pl.gold || !sendInfo(pl, u.id, t).ready) continue;
      const eco = u.income / u.cost / 0.085;
      let w = Math.pow(eco, press ? 0.2 : t < 240 ? 2 : 1) * (u.tier === 1 ? (t > 420 ? 0.75 : 1) : u.tier === 2 ? 1.15 : 1.3);
      switch (u.id) {
        case 'goblin': w *= 1 - aoe * 0.3; break;
        case 'skeleton': w *= 1.05 - aoe * 0.2; break;
        case 'wolf': w *= 1 + (1 - close) * 0.2 + min(0.3, have('wolf') * 0.1); break;
        case 'imp': w *= 0.65 + close * 0.6 + (walls > 2 ? 0.3 : 0); break;
        case 'ogre': w *= 1.15; break;
        case 'priest': w *= bulk ? 0.8 + min(0.8, bulk * 0.25) : 0.35; if (have('priest') >= 2) w *= 0.4; break;
        case 'banner': w *= bodies >= 5 ? 1.1 : 0.4; if (have('banner')) w *= 0.25; break;
        case 'revenant': w *= 0.8 + close * 0.5; break;
        case 'harpy': w *= 0.9 + (walls > 2 && !antiAir ? 0.9 : 0) - antiAir * 0.2 + close * 0.2; break;
        case 'golem': w *= 0.95 + mage * 0.5; break;
        case 'necro': w *= bodies >= 6 ? 1.15 : 0.6; if (have('necro')) w *= 0.3; break;
        case 'siege': w *= 0.85 + (walls > 2 ? 0.6 : 0) + (press ? 0.4 : 0); break;
        case 'wyvern': w *= 0.95 + (walls > 2 && !antiAir ? 0.9 : 0) - antiAir * 0.15 + close * 0.15; break;
        case 'avatar': w *= press || budget > 1500 ? 1.4 : 0.7; break;
      }
      w *= 0.7 + g.rng() * 0.6;
      if (w > bw) { bw = w; best = u; }
    }
    if (!best || !trySend(g, pl, best.id, ai.priceMult)) break;
    const c = best.cost * ai.priceMult;
    budget -= c; S.send += c;
  }
  return start - budget;
}

const TANKY = new Set(['bastiondusk', 'sanguine', 'heartwinter', 'kingscrown', 'phoenixascendant']);
/** Which masterwork next? The champion's path, bent by how the war is going. */
function chooseGoal(g: GameState, pl: PlayerState): string {
  const h = pl.hero, ai = pl.ai!, def = HERO_BY_ID[h.defId], own = (id: string) => h.items.some(it => it?.defId === id), hurt = (ai.deaths ?? 0) * 120 > g.t * 0.6 + 90;
  let best = '', bs = -1;
  def.path.forEach((id, i) => { if (own(id)) return; const s = 1 - i * 0.13 + (hurt && TANKY.has(id) ? 0.3 : 0) + (g.teams[pl.team].castleHp < g.teams[pl.team].castleMaxHp * 0.4 && !TANKY.has(id) ? 0.12 : 0) + (g.rng() - 0.5) * 0.16; if (s > bs) { bs = s; best = id; } });
  if (best) return best;
  const left = RECIPES.filter(r => r.rank === 3 && !own(r.id)), suits = left.filter(r => r.builds.includes(def.role)), more = suits.length ? suits : left; // six places, six masterworks: only then the shelf of tomes opens
  return more.length ? more[floor(g.rng() * more.length)].id : '';
}
/** Buy toward the goal. Returns gold spent, 0 = saving up, -1 = nothing left to want. */
function buy(g: GameState, pl: PlayerState, budget: number): number {
  const ai = pl.ai!, h = pl.hero, m = ai.priceMult;
  if (!ai.goal || h.items.some(it => it?.defId === ai.goal)) ai.goal = chooseGoal(g, pl);
  if (!ai.goal || (!h.items.includes(null) && !h.items.some(it => it && ITEM_BY_ID[it.defId].rank < 3))) return -1;
  const goal = ITEM_BY_ID[ai.goal], can = (id: string) => itemPriceFor(pl, id) * m <= budget, own = (id: string) => h.items.some(it => it?.defId === id);
  const get = (id: string) => { const c = itemPriceFor(pl, id) * m; if (!tryBuyItem(g, pl, id, m)) return 0; ai.lastBuyAt = g.t; return c; };
  if (can(goal.id)) return get(goal.id);
  const [half, part] = goal.components;
  if (!own(half)) {
    if (can(half)) return get(half);
    if (!h.items.includes(null)) return 0;
    const bits = ITEM_BY_ID[half].components.filter(c => !own(c)).sort((a, b) => ITEM_BY_ID[b].cost - ITEM_BY_ID[a].cost);
    for (const b of bits) if (can(b)) return get(b);
    return 0;
  }
  if (h.items.includes(null) && !own(part) && can(part)) return get(part);
  return 0;
}

/** The shelf of tomes, once there is nothing left to forge. Returns gold spent, 0 = saving up for the next one, -1 = a lesson at the council, for the champion or for the horde, is still the better bargain. */
function read(g: GameState, pl: PlayerState, budget: number): number {
  const ai = pl.ai!, h = pl.hero, def = HERO_BY_ID[h.defId], cost = tomeCost(pl) * ai.priceMult; if (!shelfOpen(h) || (pl.ai as any).unread) return -1; for (const k of ['might', 'plating', 'fury'] as const) if (pl.council[k] < C.COUNCIL_CAP[k] && councilCost(pl, k) < tomeCost(pl)) return -1;
  if (cost > budget) return 0; const w: Record<Attr, number> = { str: (ai.deaths ?? 0) * 120 > g.t * 0.6 + 90 ? 0.8 : 0.35, agi: def.attr === 'int' ? 0.1 : 0.3, int: def.role === 'mage' || def.role === 'support' ? 0.4 : 0.08 }; w[def.attr] += 1.2;
  let pick: Attr = def.attr, bw = 0; for (const a of ['str', 'agi', 'int'] as const) { const v = w[a] * (0.3 + g.rng()); if (v > bw) { bw = v; pick = a; } }
  if (!tryTome(g, pl, pick, ai.priceMult)) return 0; ai.lastBuyAt = g.t; return cost;
}

/** War Council: the champion's own tracks, and the horde's once there is a horde. */
function train(g: GameState, pl: PlayerState, budget: number): number {
  const ai = pl.ai!, role = HERO_BY_ID[pl.hero.defId].role, S = ai.spent!, horde = S.send / (S.send + S.item + S.council + 1);
  const want: Record<CouncilKey, number> = {
    might: role === 'mage' || role === 'support' ? 1.25 : 1.05, arms: role === 'mage' || role === 'support' ? 0.35 : role === 'tank' ? 0.85 : 1.2,
    guard: role === 'tank' ? 1.2 : role === 'bruiser' ? 1 : (ai.deaths ?? 0) > 3 ? 1.1 : 0.7, plating: g.t > 300 ? 0.75 + horde * 0.6 : 0.1, fury: g.t > 300 ? 0.55 + horde * 0.6 : 0.1,
  };
  let best: CouncilKey | null = null, bs = 0;
  for (const k of Object.keys(want) as CouncilKey[]) { const c = councilCost(pl, k) * ai.priceMult; if (c > budget) continue; const s = (want[k] * (0.8 + g.rng() * 0.4)) / Math.pow(c, 0.7); if (s > bs) { bs = s; best = k; } }
  if (!best) return 0;
  const cost = councilCost(pl, best) * ai.priceMult;
  return tryCouncil(g, pl, best, ai.priceMult) ? cost : 0;
}
