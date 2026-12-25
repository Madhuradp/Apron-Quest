/** Takes the card picture of a finished dish. Run `npm run dev` and open /tools/photo.html?id=your-recipe, then save the file into src/assets/dish. Add &paint=0 for the realistic one, which goes into src/assets/photo. */
import './shoot';
import { hasDish3 } from '../src/three/dish3b';

const q = new URLSearchParams(location.search), id = q.get('id') ?? 'mango-lassi', real = q.get('paint') === '0', say = document.getElementById('say')!; (document.querySelector('input') as HTMLInputElement).value = id;
if (!hasDish3(id)) say.textContent = `There is no 3D dish called "${id}" yet. Add it to src/three/dish3c.ts first.`;
else ((window as any).shoot(id) as Promise<string>).then(async (url) => {
  const im = new Image(); im.src = url; await im.decode(); const out = document.getElementById('c') as HTMLCanvasElement, g = out.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, 640, 640); say.textContent = `${id}, ready for its card. It belongs in src/assets/${real ? 'photo' : 'dish'}`; document.querySelectorAll('body > canvas:not(#c)').forEach((x) => x.remove());
  out.toBlob((b) => { const a = document.getElementById('save') as HTMLAnchorElement; a.href = URL.createObjectURL(b!); a.download = `${id}.webp`; a.hidden = false; }, 'image/webp', 0.84);
}).catch((e: Error) => { say.textContent = 'The picture could not be taken: ' + e.message; });
