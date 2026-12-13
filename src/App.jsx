import { lazy } from 'react';
import { Route, Routes } from 'react-router';
import Layout from './components/layout/Layout.jsx';
import Home from './pages/Home.jsx';

// Route-based code splitting: the landing page ships in the entry chunk,
// every other page loads on demand (and is prefetched on link hover).
const About = lazy(() => import('./pages/About.jsx'));
const Solutions = lazy(() => import('./pages/Solutions.jsx'));
const Industries = lazy(() => import('./pages/Industries.jsx'));
const Leadership = lazy(() => import('./pages/Leadership.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

// Development-only design preview with fictional fixtures. `import.meta.env.DEV`
// is the literal `false` in production builds, so the import (and its chunk) is
// removed there and the path falls through to the 404 page.
const CredibilityPreview = import.meta.env.DEV ? lazy(() => import('./pages/__preview/CredibilityPreview.jsx')) : null;

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="solutions" element={<Solutions />} />
        <Route path="industries" element={<Industries />} />
        <Route path="leadership" element={<Leadership />} />
        <Route path="contact" element={<Contact />} />
        {CredibilityPreview ? <Route path="__preview/credibility" element={<CredibilityPreview />} /> : null}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
