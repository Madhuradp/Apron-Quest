import { useState } from 'preact/hooks';
import { useKeep } from '../core/install';
import { sfx } from '../core/sound';
import { backupCode, useSave } from '../core/store';

/** "Keep the game on your phone". On the kitchen screen it can be waved away, on the You screen it always stands. */
export function Keep({ always }: { always?: boolean }) {
  const k = useKeep(), s = useSave(), [copied, setCopied] = useState(false), cooked = s.log.length > 0; if (!k.way || (!always && !(k.open && (cooked || k.way === 'apple')))) return null;
  const phone = matchMedia('(pointer: coarse)').matches, copy = async () => { try { await navigator.clipboard.writeText(backupCode()); setCopied(true); sfx('good'); } catch { /* the You screen shows the code to copy by hand */ } };
  return <section class={always ? 'keep plain' : 'keep'}><img src="./icons/icon.svg" alt="" /><div><h2>{phone ? 'Put Apron Quest on your Home Screen' : 'Keep Apron Quest on this computer'}</h2>
    {k.way === 'button' ? <p>It opens full screen, like an app, and works without internet.</p> : <><p>Open the Share menu in Safari and choose “Add to Home Screen”. The game then opens full screen, works without internet and keeps its own progress. Safari may clear the progress of a website you have not opened for a week.</p>{cooked && <p>What you cooked here does not move by itself. Copy your kitchen code, open the game from the Home Screen, go to You and paste the code there.</p>}</>}
    <div class="row">{k.way === 'button' ? <button type="button" class="btn go small" onClick={() => { sfx('tap'); void k.add(); }}>{phone ? 'Add to Home Screen' : 'Install it'}</button> : cooked && <button type="button" class="btn small" onClick={copy}>{copied ? 'Copied' : 'Copy my kitchen code'}</button>}{!always && <button type="button" class="btn ghost small" onClick={k.later}>Not now</button>}</div></div></section>;
}
