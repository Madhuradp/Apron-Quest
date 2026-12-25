import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const OUT = 'website', text = (f: string) => readFileSync(resolve(f), 'utf8'), site = JSON.parse(text('site.json')) as { address: string; maker: string; contact: string };
const ADDRESS = site.address.trim().replace(/\/*$/, '/'), safe = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const NAME = 'Apron Quest: learn to cook by playing', ABOUT = 'Pick a recipe, cook it by hand in a warm, hand-painted kitchen, and see what your mistakes do to the dish. Real amounts, real times, real cooking.';

/** The one-file version has nothing next to it, so its icon goes inside and the install file is left out. */
const alone = (): Plugin => ({
  name: 'one-file-page',
  transformIndexHtml: (html) => html.replace(/\s*<link rel="(manifest|apple-touch-icon)"[^>]*>/g, '').replaceAll('./icons/icon.svg', 'data:image/svg+xml,' + encodeURIComponent(readFileSync('public/icons/icon.svg', 'utf8').replace(/\s+/g, ' '))),
});

/** What a public website needs around the game: a picture and a title for shared links, a privacy page, a page for wrong links, cache rules, and a list of all files so every recipe also works offline. The words come from site/ and site.json. */
const website = (): Plugin => {
  const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(d, f.name)) : [join(d, f.name)]));
  const fill = (t: string, w: Record<string, string>) => t.replace(/%([A-Z_]+)%/g, (all, k) => w[k] ?? all);
  const contact = [site.maker && `Apron Quest is made by ${safe(site.maker)}.`, site.contact && `Questions about privacy? Write to <a href="mailto:${safe(site.contact)}">${safe(site.contact)}</a>.`].filter(Boolean).join(' ');
  const page = (f: string, font: (n: string) => string) => { const w: Record<string, string> = { ADDRESS, CONTACT: contact && `<h2>Contact</h2>\n      <p>${contact}</p>`, TITLE_FONT: font('potta-one-latin-400'), BODY_FONT: font('zen-maru-gothic-latin-500'), BOLD_FONT: font('zen-maru-gothic-latin-700') }; w.LOOK = fill(text('site/look.css'), w).replace(/\s*\n\s*/g, ''); return fill(text('site/' + f), w); };
  let building = false; /* pictures for the realistic look: only for players who choose it */ const real = new Set<string>();
  return {
    name: 'website',
    configResolved: (c) => { building = c.command === 'build'; },
    generateBundle(_, b) { for (const [f, o] of Object.entries(b)) if (o.type === 'asset' && o.originalFileNames.some((n) => /src\/assets\/(photo\/|foods-photo|kitchen-(day|night))/.test(n.replaceAll('\\', '/')))) real.add(f); },
    transformIndexHtml: { order: 'post', handler: (html, c) => (c.server ? html : { html: html.replace(/<title>.*?<\/title>/, `<title>${NAME}</title>`).replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${ABOUT}" />`).replace(/\s*<meta name="claude:search"[^>]*>/, ''), tags: [
      { tag: 'link', attrs: { rel: 'canonical', href: ADDRESS }, injectTo: 'head' },
      ...Object.entries({ 'og:type': 'website', 'og:site_name': 'Apron Quest', 'og:title': NAME, 'og:description': ABOUT, 'og:url': ADDRESS, 'og:image': ADDRESS + 'share.jpg', 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': 'A small cat in an apron and a puppy in a sunlit, painted kitchen, next to a bowl of ramen and an omelette with a ketchup heart' }).map(([property, content]) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' as const })),
      { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' }] }) },
    /* while you work with `npm run dev` */
    configureServer: (s) => { s.middlewares.use((q, r, next) => { const f = /^\/(privacy|404)(\.html)?$/.exec((q.url ?? '').split('?')[0])?.[1]; if (!f) return next(); r.setHeader('content-type', 'text/html'); r.end(page(f + '.html', (n) => `/node_modules/@fontsource/${n.split('-latin')[0]}/files/${n}-normal.woff2`)); }); },
    closeBundle() {
      if (!building) return; // stopping `npm run dev` also comes through here, and must leave the finished website alone
      const dir = resolve(OUT), all = files(dir).map((f) => relative(dir, f).replaceAll('\\', '/')), font = (n: string) => all.find((f) => f.startsWith(`assets/${n}`)) ?? '', html = readFileSync(join(dir, 'index.html'), 'utf8');
      const put = (f: string, t: string) => writeFileSync(join(dir, f), t);
      put('privacy.html', page('privacy.html', font)); put('404.html', page('404.html', (n) => '/' + font(n))); put('_headers', text('site/_headers')); put('robots.txt', fill(text('site/robots.txt'), { ADDRESS })); put('sitemap.xml', fill(text('site/sitemap.xml'), { ADDRESS }));
      const first = all.filter((f) => f.startsWith('assets/') && (html.includes(f) || /\.(css|woff2)$/.test(f) || /assets\/kitchen-/.test(f)) && !real.has(f)), rest = all.filter((f) => f.startsWith('assets/') && !first.includes(f) && !real.has(f));
      const list = (l: string[]) => l.join("', '"), sw = text('site/sw.js'), VERSION = createHash('sha256').update(html + all.join() + sw).digest('hex').slice(0, 10);
      put('sw.js', fill(sw, { VERSION, CORE: list(['./', 'manifest.webmanifest', 'icons/icon.svg', ...first]), REST: list([...rest, 'privacy.html']), REAL: list([...real]) }));
      if (!site.contact) this.warn('site.json has no contact address yet, so the privacy page does not show one.');
    },
  };
};

// `npm run build`         -> website/     the web app: put this folder online, or wrap it for the app stores
// `npm run build:single`  -> dist-single/ one HTML file you can double-click to play
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    define: { ONE_FILE: JSON.stringify(single) },
    assetsInclude: ['**/*.bin'], // the packed hand model
    plugins: [preact(), ...(single ? [alone(), viteSingleFile()] : mode === 'page' ? [] : [website()])],
    publicDir: single ? false : 'public',
    build: {
      outDir: single ? 'dist-single' : OUT,
      target: 'es2020',
      chunkSizeWarningLimit: 2000,
      assetsInlineLimit: single ? 100_000_000 : 4096,
    },
  };
});
