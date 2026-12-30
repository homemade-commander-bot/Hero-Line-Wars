// The contract between the interface (src/ui) and the game shell (src/main.ts).
import type { Attr, GameEvent, GameState } from '../types';
import type { Difficulty } from '../data/constants';
import type { SkyId } from '../data/skies';
import type { Task } from '../lesson';

/** the kinds of match. lesson = the first battle, step by step */
export type Mode = 'play' | 'spectate' | 'lesson';
/** Which of them one person may bring to a halt. Alone against the computer, always. A mode for several players gets false here, and with that it has no pause button, no pause key, no pace of its own, and its menu opens while the battle goes on.
 *  There is no default on purpose: whoever adds a mode has to answer the question, or the program does not build */
export const PAUSABLE: Record<Mode, boolean> = { play: true, spectate: true, lesson: true };
export interface MatchOpts { mode: Mode; teamSize: 1 | 3; difficulty: Difficulty; heroId: string; loadout: string[]; /** a long war: strong keeps, late Twilight */ long?: boolean; }  // heroId '' = random
export interface Settings { quality: 'auto' | 'low' | 'medium' | 'high'; controls: 'moba' | 'wasd'; master: number; music: number; sfx: number; shake: number; numbers: boolean; speed: number; barks: boolean; sky: SkyId | 'any';
  camera: 'follow' | 'free' | 'lock'; pan: number; zoom: number; fps: number }          // follow = with the champion until you push the screen edge; free = only edges move it; lock = always on the champion. pan = edge speed 0..1, zoom = camera distance in metres (the wheel sets it), fps = pictures a second, 0 = as many as the screen shows, sky = 'any' lets every battle have another one

/** what the shell offers the UI */
export interface Host {
  settings: Settings; saveSettings(): void;
  start(o: MatchOpts): void; quitToMenu(): void; concede(): void; rematch(): void; sky(): void;   // sky = the choice of sky has changed: show it
  pause(on: boolean): void; isPaused(): boolean; canPause(): boolean; lesson(): Task | null; skip(): void;   // canPause = this match is yours alone, see PAUSABLE
  // orders for the human player (all return true on success; denials arrive as 'deny' events)
  send(defId: string, n: number): void; buyItem(id: string): boolean; buyTome(attr: Attr): boolean; sellItem(slot: number): boolean; useItem(slot: number): void;
  council(track: string): boolean; upgradeKeep(): boolean; repair(): boolean; rankUp(slot: number): boolean; takeBoon(i: number): boolean; cast(slot: number): void; recall(): void;
  peek(on: boolean): void;                                   // look at the enemy lane
  watch(player: number): void;                               // spectator: follow a commander, -1 = free camera
  // pictures
  thumb(model: string, kind: 'bust' | 'full'): HTMLCanvasElement;   // rendered from the real 3D model (champion or monster id), transparent background, 160x160
  icon(id: string): HTMLCanvasElement;                       // sculpted icon for an ability / item / council track / misc id, 96x96 (falls back to a themed placeholder)
  sfx(name: string): void;                                   // UI sounds by name, see src/audio
  // hero select runs on the real arena: the shell shows the champion in 3D behind the UI
  showcase(heroId: string | null, loadout?: string[]): void; // null = leave
  previewAbility(abilityId: string): void;                   // champion performs it, with effects
  poke(): void;                                              // clicked the portrait: champion reacts (funny lines)
  camera(m?: Settings['camera']): void;                      // no argument: lock or unlock
  minimapSeek(x: number, y: number, order: boolean): void;   // engine px; order=true issues a move
  frame: { app: boolean; can: boolean; full(): boolean; set(on: boolean): void; quit(): void }; // the window around the game: a browser tab, or our own program (then quit() works)
  graphics(): { line: string; report: string; faults: number; soft: boolean }; // for the settings page: what is drawing, and a report to copy; soft = no graphics card is at work
}
/** what the shell calls on the UI */
export interface Ui {
  loading(p: number, label: string): void;                   // 0..1, then ready()
  ready(): Promise<void>;                                    // done when the main menu stands; the battle behind it may start, and the loading screen fades
  hud(g: GameState, me: number): void;                       // match begins; me = player id, -1 when spectating
  frame(g: GameState | null, dt: number): void;              // every rendered frame (keep it under 1 ms; touch the DOM only when values change)
  events(evs: GameEvent[]): void;
  ended(g: GameState, won: boolean): void;
  portrait(): DOMRect | null;                                // on-screen rectangle of the transparent hole in the HUD where the shell draws the live 3D portrait
  key(e: KeyboardEvent, down: boolean): boolean;             // first look at keys (panels, menus); true = handled
  blocksPointer(e: PointerEvent): boolean;                   // pointer is over an interactive UI element
  panel(): string | null;                                    // which of the Forge, the Council and the muster is open
  busy(): boolean;                                           // a menu, the Forge or the Council is open: the screen edges rest
  room(): { x: number; top: number; bot: number; tall: boolean };  // champion select: the clear part of the screen
  labels(): number;                                          // size of names and bars over the champions, follows the HUD size
  aside(): number;                                           // the Forge covers half the field: how far to move the picture so the champion stands in the clear part (share of the width)
  note(msg: string): void;                                   // one quiet line above the command bar
  sendKeys: Record<string, string>;                          // key -> monster id
  curtain(title: string | null, sub?: string, retry?: () => void): void; // covers the picture while it is being rebuilt; null lifts it
}
