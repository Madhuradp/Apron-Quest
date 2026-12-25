/** Can this device show 3D? Answered without loading the 3D engine, so the first screen appears quickly. */
export const dbg = () => (globalThis as any).__aq as { flat?: boolean; px?: number; q?: number; auto?: number } | undefined;
export type Pictures = 'auto' | 'best' | 'light' | 'drawn';
/** broken: the graphics chip gave up and the drawn pictures take over. want: what the player chose in Settings. slow: this browser draws without a graphics chip */
export const gl = { /** hand-painted food, or photographs. Fixed once the 3D engine has started, because it mixes its paints only once */ painted: true, started: false, broken: false, want: 'auto' as Pictures, slow: false, none: false };
/** from 3D to the drawn pictures, in the middle of a step if need be */
export const fail = () => { if (gl.broken) return; gl.broken = true; try { dispatchEvent(new Event('aq:flat')); } catch { /* not in a page */ } };
/** how many cooking scenes are drawing. The dolls take it easy while one is */
export const busy = { n: 0 };
let asked = false;
/** true when the browser can draw 3D. fast: and does it with a real graphics chip, not by calculating every pixel itself */
const probe = (fast: boolean) => { try { const c = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: fast }); if (!c) return false; const e = c.getExtension('WEBGL_debug_renderer_info'), who = String(c.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : c.RENDERER)); c.getExtension('WEBGL_lose_context')?.loseContext(); return !fast || !/swiftshader|llvmpipe|software|basic render/i.test(who); } catch { return false; } };
export function can3D() {
  if (gl.broken || typeof document === 'undefined' || dbg()?.flat || gl.want === 'drawn') return false;
  if (!asked) { asked = true; if (!probe(true)) { gl.slow = probe(false); gl.none = !gl.slow; } }
  return !gl.none && (!gl.slow || gl.want !== 'auto' || !!dbg());
}
/** fetches the 3D engine and its pictures ahead of time */
export const warm = () => { if (can3D()) import('../three/stage').then((m) => m.load()).catch(fail); };
