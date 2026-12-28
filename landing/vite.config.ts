import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer, defineConfig, type Plugin } from 'vite';

// Where GitHub Pages serves the site: https://rahulpaswan461.github.io/ReFound/
const SITE_PATH = '/ReFound/';

/*
  Preload the three fonts the first screen uses (Latin subsets only), so the
  browser fetches them alongside the stylesheet instead of discovering them
  after the page has rendered. Without this the text first paints in a
  fallback font and visibly swaps.

  404.html is special: GitHub Pages serves it at whatever address was missing,
  at any depth, so its links must be absolute rather than relative.
*/
function sitePages(): Plugin {
  const fonts = [
    /^instrument-serif-latin-400-normal-.*\.woff2$/,
    /^bricolage-grotesque-latin-standard-normal-.*\.woff2$/,
    /^dm-sans-latin-wght-normal-.*\.woff2$/,
  ];
  return {
    name: 'site-pages',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const notFound = ctx.path === '/404.html';
        const depth = ctx.path.split('/').length - 2;
        const prefix = notFound ? SITE_PATH : depth > 0 ? '../'.repeat(depth) : './';
        const tags = Object.keys(ctx.bundle ?? {})
          .filter((f) => fonts.some((re) => re.test(f.split('/').pop()!)))
          .map((f) => ({
            tag: 'link',
            attrs: { rel: 'preload', href: prefix + f, as: 'font', type: 'font/woff2', crossorigin: '' },
            injectTo: 'head-prepend' as const,
          }));
        if (notFound) {
          // ./x and root-relative /x both become /ReFound/x.
          html = html.replace(/(href|src)="\.\//g, `$1="${SITE_PATH}`).replace(/(href|src)="\/(?!ReFound\/)/g, `$1="${SITE_PATH}`);
        }
        return { html, tags };
      },
    },
  };
}

/*
  Writes the landing page's content into the built index.html, so search
  engines, link checkers and AI tools can read it without running JavaScript.
  In the browser, React then renders the same content over it.
*/
function pageText(): Plugin {
  const slot = '<div id="root"></div>';
  return {
    name: 'page-text',
    apply: 'build',
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        if (ctx.path !== '/index.html') return html;
        if (!html.includes(slot)) throw new Error(`index.html must contain ${slot}`);
        const server = await createServer({
          configFile: false,
          root,
          plugins: [react()],
          // Its own cache, so a build never disturbs a running landing:dev.
          cacheDir: 'node_modules/.vite-page-text',
          appType: 'custom',
          server: { middlewareMode: true, ws: false },
          optimizeDeps: { noDiscovery: true },
          ssr: { noExternal: ['gsap', '@gsap/react'] },
        });
        try {
          const { App } = await server.ssrLoadModule('/src/App.tsx');
          const body = renderToStaticMarkup(createElement(App));
          return html.replace(slot, () => `<div id="root">${body}</div>`);
        } finally {
          await server.close();
        }
      },
    },
  };
}

// Marketing site: the landing page, the privacy policy and the 404 page.
// Separate from the extension build in the repo root.
const root = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({
  root,
  plugins: [react(), pageText(), sitePages()],
  base: './',
  server: { port: 5180, strictPort: true },
  preview: { port: 5180, strictPort: true },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: {
        main: `${root}index.html`,
        privacy: `${root}privacy/index.html`,
        notFound: `${root}404.html`,
      },
    },
  },
});
