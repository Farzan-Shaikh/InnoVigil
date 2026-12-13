import { Component } from 'react';
import { isChunkLoadError, reloadOnceForStaleChunks } from '../../lib/chunkReload.js';

/**
 * Keeps the header and footer usable when a route fails to render: shows a
 * plain recovery panel instead of blanking the whole application.
 */
export default class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    if (isChunkLoadError(error) && reloadOnceForStaleChunks()) return;
    console.error('[route] render failed', error);
  }

  componentDidUpdate(prevProps) {
    // Navigating elsewhere clears the error.
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section data-theme="dark" className="flex min-h-[80svh] items-center" aria-labelledby="route-error-title">
        <div className="shell py-32">
          <h1 id="route-error-title" className="type-display text-display-lg">
            This page could not be loaded.
          </h1>
          <p className="mt-8 max-w-[34rem] text-lede text-slate-300">Please check your connection and reload the page.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-10 inline-flex min-h-12 items-center border border-paper/50 px-6 text-[0.9375rem] font-semibold transition-colors hover:border-paper hover:bg-paper/[0.06]"
          >
            Reload page
          </button>
        </div>
      </section>
    );
  }
}
