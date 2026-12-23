import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The six public routes (the 404 page is never listed).
const SITEMAP_ROUTES = ['/', '/about', '/solutions', '/industries', '/leadership', '/contact'];

/**
 * Search indexing control (README.md, "Search indexing").
 *
 * Indexing is OFF unless the build sets VITE_ALLOW_INDEXING=true:
 *   - index.html gets <meta name="robots" content="noindex, nofollow">
 *     (src/components/layout/Seo.jsx keeps it on every route);
 *   - robots.txt disallows everything.
 * With VITE_ALLOW_INDEXING=true robots.txt allows everything and, when
 * VITE_SITE_URL is set, sitemap.xml lists the six routes and robots.txt
 * references it. The files are generated here (there is no public/robots.txt),
 * so a preview deployment can never ship with indexing switched on by accident.
 */
function searchIndexing() {
  let allow = false;
  let files = {};
  return {
    name: 'innovigil:search-indexing',
    configResolved(config) {
      // loadEnv also picks up VITE_* variables from the process environment.
      const env = loadEnv(config.mode, config.envDir || config.root, 'VITE_');
      allow = env.VITE_ALLOW_INDEXING === 'true';
      const site = (env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
      const robots = allow
        ? ['# InnoVigil Technologies', 'User-agent: *', 'Allow: /', ...(site ? [`Sitemap: ${site}/sitemap.xml`] : [])]
        : [
            '# InnoVigil Technologies: search indexing is disabled for this build.',
            '# Build with VITE_ALLOW_INDEXING=true to allow it (README.md, "Search indexing").',
            'User-agent: *',
            'Disallow: /',
          ];
      files = { 'robots.txt': { type: 'text/plain; charset=utf-8', body: `${robots.join('\n')}\n` } };
      if (allow && site) {
        const urls = SITEMAP_ROUTES.map((route) => `  <url><loc>${site}${route}</loc></url>`).join('\n');
        files['sitemap.xml'] = {
          type: 'application/xml; charset=utf-8',
          body: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        };
      }
    },
    transformIndexHtml(html) {
      if (allow) return html;
      return { html, tags: [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' }, injectTo: 'head' }] };
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = files[(req.url || '').split('?')[0].replace(/^\//, '')];
        if (!file) return next();
        res.setHeader('Content-Type', file.type);
        res.end(file.body);
      });
    },
    generateBundle() {
      for (const [fileName, file] of Object.entries(files)) this.emitFile({ type: 'asset', fileName, source: file.body });
    },
  };
}

/**
 * Preloads the two site typefaces (src/styles/index.css: Manrope and Inter,
 * one Latin file each, used by every route's first render). Without it the
 * browser finds them only once React has rendered text, so on a slow phone
 * they arrive mid-render and the swap relayout delays the hero image's paint.
 * The hashed file names come from the bundle, so the links never go stale.
 */
function preloadFonts() {
  const FONT = /assets\/(?:manrope|inter)-latin-wght-normal-[\w-]+\.woff2$/;
  return {
    name: 'innovigil:preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const files = Object.keys(ctx.bundle || {}).filter((file) => FONT.test(file));
        return files.map((file) => ({
          tag: 'link',
          attrs: { rel: 'preload', href: `/${file}`, as: 'font', type: 'font/woff2', crossorigin: '' },
          injectTo: 'head',
        }));
      },
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), searchIndexing(), preloadFonts()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        // Long-cached vendor chunks for the entry. three.js / R3F are not
        // grouped: they stay in the lazily imported stage chunk so text content
        // never waits on WebGL code (a manual group pulled them into the entry).
        codeSplitting: {
          groups: [
            { name: 'motion-vendor', test: /node_modules[\\/](gsap|@gsap|lenis)[\\/]/ },
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|react-router|scheduler|cookie|set-cookie-parser)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js', 'server/**/*.test.js'],
  },
});
