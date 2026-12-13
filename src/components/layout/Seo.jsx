import { useLayoutEffect } from 'react';
import { seo } from '../../content/seo.js';

/*
 * Per-route document metadata. index.html ships one set of default tags (the
 * no-JavaScript fallback); this component updates those same tags in place, so
 * every route has exactly one <title>, one description and one set of Open
 * Graph tags. Canonical and og:url are written only once the production domain
 * (VITE_SITE_URL) is configured.
 *
 * Search indexing (see vite.config.js): unless the build sets
 * VITE_ALLOW_INDEXING=true, index.html carries <meta name="robots"
 * content="noindex, nofollow"> and this component keeps it on every route.
 * With indexing allowed only the 404 page is noindex.
 */
const INDEXING_ALLOWED = import.meta.env.VITE_ALLOW_INDEXING === 'true';
const NOINDEX_ALL = 'noindex, nofollow';

function upsertMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (content == null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (href == null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export default function Seo({ route = '/', jsonLd }) {
  const entry = seo.routes[route] || seo.routes['*'];
  const title = route === '/' ? seo.defaultTitle : seo.titleTemplate.replace('%s', entry.title);
  const base = seo.siteUrl ? seo.siteUrl.replace(/\/$/, '') : null;
  const url = base && route !== '*' ? `${base}${route === '/' ? '/' : route}` : null;
  const image = base ? `${base}${seo.ogImage}` : seo.ogImage;

  useLayoutEffect(() => {
    document.title = title;
    upsertMeta('name', 'description', entry.description);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', entry.description);
    upsertMeta('property', 'og:image', image);
    upsertMeta('property', 'og:locale', seo.locale);
    upsertMeta('property', 'og:url', url);
    upsertMeta('name', 'robots', !INDEXING_ALLOWED ? NOINDEX_ALL : route === '*' ? 'noindex' : null);
    upsertLink('canonical', url);
  }, [title, entry.description, image, url, route]);

  return jsonLd ? <script type="application/ld+json">{JSON.stringify(jsonLd)}</script> : null;
}
