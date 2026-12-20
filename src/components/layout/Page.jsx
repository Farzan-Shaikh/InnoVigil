import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ScrollTrigger } from '../../lib/motion.js';
import { appStore, waitFor } from '../../lib/store.js';
import { canonicalHash, hashTarget, isAliasHash } from '../../lib/hashTarget.js';
import { signalPageReady } from '../motion/PageTransition.jsx';
import { scrollToElement } from '../motion/SmoothScroll.jsx';
import Seo from './Seo.jsx';

/**
 * Wraps every route: sets document metadata, tells the route transition the
 * page has rendered and refreshes ScrollTrigger measurements.
 */
export default function Page({ route, children, jsonLd }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    signalPageReady(pathname);
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    // Fonts can change line breaks after first paint.
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    // Deep link on a direct load (route transitions handle their own hashes).
    const hash = window.location.hash.slice(1);
    if (hash && appStore.get().transition === 'idle') {
      // A renamed id (an old inbound link): show the current fragment in the address bar.
      if (isAliasHash(hash)) {
        navigate({ pathname, search: window.location.search, hash: `#${canonicalHash(hash)}` }, { replace: true });
      }
      const go = () => scrollToElement(hashTarget(hash), { immediate: true });
      // After the intro, once layout has settled (two frames), and again after
      // web fonts, which can change line breaks and therefore the target's offset.
      waitFor((s) => s.intro === 'done').then(() => {
        requestAnimationFrame(() => requestAnimationFrame(go));
        document.fonts?.ready.then(() => requestAnimationFrame(go));
      });
    }
    return () => cancelAnimationFrame(id);
    // `navigate` is stable for the router's lifetime; the effect runs per route.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <>
      <Seo route={route} jsonLd={jsonLd} />
      {children}
    </>
  );
}
