import type { GameState, PlayerState } from '../types';
import type { Host } from './host';
import type { Tips } from './dom';
/** what the parts of the interface share */
export interface Ctx {
  host: Host; root: HTMLElement; tips: Tips; g: GameState | null; me: number; watched: number;
  phone: boolean; mid: boolean; touch: boolean;  // phone = the compact parts; mid = compact, but a window with a mouse: key labels and the monster panel stay; touch = fingers
  who(): PlayerState | null;                 // the commander on the command bar: you, or the one a spectator follows
  panel(name: 'forge' | 'council' | 'muster' | null): void; openPanel(): string | null;
  keys(): { ab: string[]; item: string; recall: string; rank: string };
  sfx(n: string): void; deny(msg: string): void; menu(): void;
}
