/** Keeping the game on a phone or computer: the browser's own "Add to Home Screen", and a request not to throw the progress away. */
import { useEffect, useState } from 'preact/hooks';
import { disk } from './store';

const subs = new Set<() => void>(), tell = () => subs.forEach((f) => f()); let ask: any = null;
/** the public website: not the one-file version, not the phone app, not a page inside another page */
export const isSite = () => { try { return import.meta.env.MODE === 'production' && location.protocol === 'https:' && window.top === window.self && !('Capacitor' in window); } catch { return false; } };
/** the website and the phone app both carry the privacy page */
export const hasPrivacy = () => isSite() || (typeof window !== 'undefined' && 'Capacitor' in window);
const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; tell(); });
addEventListener('appinstalled', () => { ask = null; disk.set('aq:keep', 'done'); tell(); });

/** button: the browser can add it for the player. apple: Safari only lets players do it by hand */
export function useKeep() {
  const [, set] = useState(0); useEffect(() => { const f = () => set((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  const way: 'button' | 'apple' | null = !isSite() || installed() ? null : ask ? 'button' : apple() ? 'apple' : null;
  return { way, open: !!way && !disk.get('aq:keep'), later: () => { disk.set('aq:keep', 'later'); tell(); }, add: async () => { const e = ask; if (!e) return; ask = null; try { await e.prompt(); const c = await e.userChoice; if (c?.outcome !== 'accepted') disk.set('aq:keep', 'later'); } catch { /* the browser changed its mind */ } tell(); } };
}
/** Asks the browser to keep the progress when it needs room. Firefox would show a question for this, so it is left alone. */
export const keepSafe = () => { if (isSite() && !/firefox/i.test(navigator.userAgent)) void navigator.storage?.persist?.().catch(() => false); };
