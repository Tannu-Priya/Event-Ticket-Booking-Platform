import { getCategoryMeta } from '../../utils/eventPresentation';

interface EventCoverVisualProps {
  category: string;
  eventCode: string;
  className?: string;
}

/**
 * Renders crisp, atmospheric vector stage artwork per event category
 * so event covers load instantaneously with zero broken external assets.
 */
export function EventCoverVisual({ category, eventCode, className = '' }: EventCoverVisualProps) {
  const meta = getCategoryMeta(category);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${meta.glowGradient} bg-[#090b16] ${className}`}
    >
      <svg
        viewBox="0 0 600 320"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-110"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`glow-${eventCode}`} cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor={meta.accentHex} stopOpacity="0.45" />
            <stop offset="55%" stopColor={meta.secondaryHex} stopOpacity="0.16" />
            <stop offset="100%" stopColor="#070811" stopOpacity="0.95" />
          </radialGradient>
          <linearGradient id={`beam-${eventCode}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={meta.accentHex} stopOpacity="0.7" />
            <stop offset="100%" stopColor={meta.secondaryHex} stopOpacity="0.1" />
          </linearGradient>
        </defs>

        <rect width="600" height="320" fill="#070812" />
        <rect width="600" height="320" fill={`url(#glow-${eventCode})`} />

        {/* Architectural light grid */}
        <g stroke="rgba(255,255,255,0.06)" strokeWidth="1">
          <line x1="0" y1="220" x2="600" y2="220" />
          <line x1="0" y1="260" x2="600" y2="260" />
          <line x1="120" y1="0" x2="40" y2="320" />
          <line x1="300" y1="0" x2="300" y2="320" />
          <line x1="480" y1="0" x2="560" y2="320" />
        </g>

        {/* Orbital holographic rings */}
        <circle
          cx="300"
          cy="155"
          r="92"
          fill="none"
          stroke={meta.accentHex}
          strokeOpacity="0.38"
          strokeWidth="1.5"
        />
        <circle
          cx="300"
          cy="155"
          r="128"
          fill="none"
          stroke={meta.secondaryHex}
          strokeOpacity="0.22"
          strokeDasharray="6 8"
          strokeWidth="1.2"
        />

        {/* Soundwave / spotlight prism */}
        <polygon
          points="170,320 300,65 430,320"
          fill={`url(#beam-${eventCode})`}
          opacity="0.25"
        />
        <path
          d="M 40 210 Q 150 130 300 185 T 560 155"
          fill="none"
          stroke={meta.secondaryHex}
          strokeOpacity="0.55"
          strokeWidth="2"
        />
        <path
          d="M 40 230 Q 170 280 310 205 T 560 220"
          fill="none"
          stroke={meta.accentHex}
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
      </svg>

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090b15] via-transparent to-black/20" />
    </div>
  );
}
