import { Component, ErrorInfo, lazy, ReactNode, Suspense, useEffect, useState } from 'react';
import { Sparkles as SparklesIcon, Ticket } from 'lucide-react';

const LazyTicketSceneCanvas = lazy(() => import('./TicketSceneCanvas'));

interface BoundaryState {
  hasError: boolean;
}

class WebGLBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Gracefully fall back to lightweight CSS 3D ticket
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function CssFallbackTicket({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`relative mx-auto w-full ${
        compact ? 'max-w-sm' : 'max-w-md'
      } overflow-hidden rounded-3xl border border-violet-400/30 bg-gradient-to-br from-[#141530] via-[#0b0d1d] to-[#081524] p-6 shadow-2xl shadow-violet-600/20`}
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-violet-500/25 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-cyan-500/20 blur-2xl" />

      <div className="relative flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 px-3 py-1 font-mono text-xs text-violet-300 ring-1 ring-violet-400/30">
          <SparklesIcon className="h-3.5 w-3.5 text-cyan-300" />
          HOLOGRAPHIC PASS
        </span>
        <Ticket className="h-5 w-5 text-cyan-300" />
      </div>

      <div className="relative mt-6">
        <p className="font-display text-2xl font-bold tracking-[0.2em] text-white">EVENTRA</p>
        <p className="mt-1 text-xs uppercase tracking-widest text-cyan-300">
          VIP • FRONT ROW • VERIFIED ENTRY
        </p>
      </div>

      <div className="relative mt-6 flex items-center justify-between border-t border-dashed border-white/15 pt-4 font-mono text-xs text-slate-300">
        <span>PASS ID: EVT-2026</span>
        <span className="text-emerald-300">ACTIVE</span>
      </div>
    </div>
  );
}

function canUseWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (window.innerWidth < 768) return false;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function HolographicTicket3D({ compact = false }: { compact?: boolean }) {
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    setWebglReady(canUseWebGL());
  }, []);

  if (!webglReady) {
    return <CssFallbackTicket compact={compact} />;
  }

  return (
    <div
      className={`relative w-full ${compact ? 'h-64' : 'h-[360px] sm:h-[420px]'}`}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        setPointer({ x, y });
      }}
      onMouseLeave={() => setPointer({ x: 0, y: 0 })}
    >
      <WebGLBoundary fallback={<CssFallbackTicket compact={compact} />}>
        <Suspense fallback={<CssFallbackTicket compact={compact} />}>
          <LazyTicketSceneCanvas pointer={pointer} />
        </Suspense>
      </WebGLBoundary>
    </div>
  );
}
