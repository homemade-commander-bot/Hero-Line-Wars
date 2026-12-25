// Engine px <-> world metres. World origin = centre of the Clash arena. +X right (toward Duskreach), +Z down-screen (toward the keeps).
export const PX = 26, CX = 800, CY = 640;
export const mx = (px: number) => (px - CX) / PX, mz = (py: number) => (py - CY) / PX, ml = (px: number) => px / PX;
export const px = (x: number) => x * PX + CX, py = (z: number) => z * PX + CY;
export const LANE = [{ x0: mx(95), x1: mx(565) }, { x0: mx(1035), x1: mx(1505) }];   // -27.1..-9.0 and 9.0..27.1
export const SPAWN_Z = mz(130), CASTLE_Z = mz(1130), FOUNT_Z = mz(1060), ARENA_R = ml(215);  // -19.6, 18.8, 16.2, 8.3
