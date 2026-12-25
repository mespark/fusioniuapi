/**
 * fusioniuApi mark — two interlocking arcs (buyer + seller) closed by a
 * confirmation check. Original SVG, scales from favicon to hero.
 */
export function Logo({ size = 38, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="fusioniuApi logo"
      className={className}
    >
      <defs>
        <linearGradient id="fusion-mark" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3ef0b8" />
          <stop offset="0.55" stopColor="#2dd4c4" />
          <stop offset="1" stopColor="#8b7cff" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#0a100f" />
      <rect x="2" y="2" width="60" height="60" rx="16" fill="none" stroke="url(#fusion-mark)" strokeOpacity="0.55" strokeWidth="2" />
      {/* interlocking arcs */}
      <path
        d="M24 18a13 13 0 1 0 0 28"
        fill="none"
        stroke="url(#fusion-mark)"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d="M40 18a13 13 0 1 1 0 28"
        fill="none"
        stroke="url(#fusion-mark)"
        strokeWidth="5.5"
        strokeLinecap="round"
        opacity="0.75"
      />
      {/* confirmation check */}
      <path
        d="M25.5 32.5l4.6 4.6L39 28"
        fill="none"
        stroke="#eafff6"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-bold tracking-tight ${className}`}>
      fusioniu<span className="gradient-text">Api</span>
    </span>
  );
}
