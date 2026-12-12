import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router';
import RouteErrorBoundary from './RouteErrorBoundary.jsx';
import SmoothScroll from '../motion/SmoothScroll.jsx';
import Cursor from '../motion/Cursor.jsx';
import { TransitionProvider } from '../motion/PageTransition.jsx';
import StartupSequence from '../loader/StartupSequence.jsx';
import StageHost from '../../three/StageHost.jsx';
import Header from './Header.jsx';
import MobileMenu from './MobileMenu.jsx';
import Footer from './Footer.jsx';
import ScrollProgress from './ScrollProgress.jsx';

function PageFallback() {
  return <div className="min-h-[100svh]" aria-busy="true" />;
}

export default function Layout() {
  const { pathname } = useLocation();
  return (
    <SmoothScroll>
      <TransitionProvider>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <StageHost />
        <Header />
        <MobileMenu />
        <main id="main" tabIndex={-1} className="relative z-[1] outline-none">
          <RouteErrorBoundary resetKey={pathname}>
            <Suspense fallback={<PageFallback />}>
              <Outlet />
            </Suspense>
          </RouteErrorBoundary>
        </main>
        <Footer />
        <ScrollProgress />
        <Cursor />
        <StartupSequence />
      </TransitionProvider>
    </SmoothScroll>
  );
}
