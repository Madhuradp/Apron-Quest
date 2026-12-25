import { render } from 'preact';
import './fonts.css';
import './styles.css';
import { App } from './app';
import { keepInStep } from './core/cloud';
import { isSite } from './core/install';
import { gl } from './play/gl';

void keepInStep();
const app = document.getElementById('app')!; app.textContent = ''; render(<App />, app);

/* A new version went online while this page was open: the old files are gone, so fetch the page again. Once a minute at most, in case something else is wrong. */
addEventListener('vite:preloadError', (e) => { let last = 0; try { last = +(sessionStorage.getItem('aq:again') ?? 0); } catch { /* storage blocked */ } if (!isSite() || !navigator.onLine || Date.now() - last < 60000) return; try { sessionStorage.setItem('aq:again', String(Date.now())); } catch { return; } e.preventDefault(); location.reload(); });

/* Offline play on the website: first what is needed to open the game, then, once it is quiet and unless the player saves data, everything else.
   Browsers put off looking for a newer version while the kitchen is busy, so the game asks for it. */
if (isSite() && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').then((r) => { if (r.active) void r.update().catch(() => { /* no connection, so next time */ }); return navigator.serviceWorker.ready; }).then((r) => { const net = (navigator as any).connection; if (net?.saveData || /2g/.test(net?.effectiveType ?? '')) return; setTimeout(() => r.active?.postMessage(gl.painted ? 'all' : 'real'), 9000); }).catch(() => { /* the game works without it */ }); });
