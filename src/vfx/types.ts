// How ability effects plug into the game. One file per champion in src/vfx/abilities/<hero>.ts, default-exporting Record<abilityId, AbilityVfx>.
import type { Buff, GameEvent, Projectile, TowerState, Vec, Zone } from '../types';
import type { Fx, V3 } from './kit';

type Ev<K extends GameEvent['t']> = Extract<GameEvent, { t: K }>;
/** something that lives while a zone / projectile / buff exists */
export interface Live { update?(dt: number, t: number): void; end?(): void }

export interface HeroRef {
  player: number; id: string; team: 0 | 1; alive: boolean; ang: number;            // ang: 0 = +Z, positive toward +X
  pos(): V3;                                                                      // feet, world metres (interpolated, includes leap height)
  bone(name: string, rest?: V3): V3;                                              // live world position of a bone, or of a rest-pose point riding on it
  tip(weaponBone: string): [V3, V3] | null;                                       // [hand/base, blade tip] for trails, from the model's info.tip
  tint(rgb: V3, amount: number, dur: number): void; heat(amount: number, dur: number): void; scale: number;
}
export interface UnitRef { id: number; def: string; pos: V3; r: number; h: number; flying: boolean }

export interface Vx {
  fx: Fx;
  w(p: Vec, y?: number): V3;                       // engine px -> world metres
  m(px: number): number;                           // px length -> metres
  hero(player: number): HeroRef | null;
  unit(id: number): UnitRef | null;                // live view of a monster (null once dead)
  near(at: V3, r: number): UnitRef[];              // monsters around a world point (metres)
  sfx(name: string, at?: V3, gain?: number): void; // only for extra detail; main sounds are wired automatically
  quality: 0 | 1 | 2;
}
export interface AbilityVfx {
  windup?(c: Vx, e: Ev<'castStart'>, h: HeroRef): void;       // casting begins; e.hitIn seconds until it fires. Glow, gather, telegraph
  cast?(c: Vx, e: Ev<'cast'>, h: HeroRef): void;              // it fires. e.pos caster, e.aim target point (engine px)
  impact?(c: Vx, e: Ev<'impact'>, h: HeroRef | null): void;   // e.pos, e.r (px), e.ang, e.arc, e.to, e.kind. May come several times (starfall, bolts, explosions)
  zone?(c: Vx, z: Zone, h: HeroRef | null): Live;             // lasting ground effect; read z.pos (may move), z.r, z.born, z.until, z.p
  projectile?(c: Vx, p: Projectile, at: () => V3, h: HeroRef | null): Live; // at() = live world position
  buff?(c: Vx, h: HeroRef, b: Buff): Live;                    // while the hero carries the buff made by this ability
  tower?(c: Vx, tw: TowerState, at: V3): Live;                // idle dressing for a placed tower
  shot?(c: Vx, tw: TowerState, at: V3, to: V3): void;         // a tower fires
}
