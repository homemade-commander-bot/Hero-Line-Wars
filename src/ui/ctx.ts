import type { GameState, PlayerState } from '../types';
import type { Host } from './host';
import type { Tips } from './dom';
/** what the parts of the interface share */
export interface Ctx {
  host: Host; root: HTMLElement; tips: Tips; g: GameState | null; me: number; watched: number;
  phone: boolean; small: boolean; mid: boolean; touch: boolean;  // compact menus and shops: small = a phone, mid = a side panel or little window with a mouse, phone = either; touch = fingers
  who(): PlayerState | null;                 // the commander on the command bar: you, or the one a spectator follows
  panel(name: 'forge' | 'council' | 'muster' | null): void; openPanel(): string | null;
  keys(): { ab: string[]; learn: string[]; item: string; recall: string };
  hudSize(v?: number): number;               // how big the battle HUD is, 1 = as designed; with a number: set it
  unit: number;                              // px of 1u, the HUD's own unit
  sfx(n: string): void; deny(msg: string): void; menu(): void; hold(): void; // hold = stop the battle, or let it go on
}
