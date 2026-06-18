import React from 'react';

interface NeonKnotsLogoProps {
  size?: number | string;
  withText?: boolean;
  className?: string;
}

export const NeonKnotsLogo: React.FC<NeonKnotsLogoProps> = ({
  size = 220,
  withText = false,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 500 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-[0_0_25px_rgba(0,243,255,0.15)] filter"
      >
        <defs>
          {/* Neon Glow Filters */}
          <filter id="neon-glow-thick" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="15" result="blur1" />
            <feGaussianBlur stdDeviation="25" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="neon-glow-medium" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6px" result="blur1" />
            <feGaussianBlur stdDeviation="10px" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="neon-glow-subtle" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Gradients */}
          <linearGradient id="neonBorderGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00f3ff" />
            <stop offset="50%" stopColor="#2e71ff" />
            <stop offset="100%" stopColor="#ff00f0" />
          </linearGradient>

          <linearGradient id="cyanBlueGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00f3ff" />
            <stop offset="100%" stopColor="#0072ff" />
          </linearGradient>

          <linearGradient id="pinkOrangeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff00a0" />
            <stop offset="100%" stopColor="#ff00f0" />
          </linearGradient>

          {/* Clip path for the clean inner grid */}
          <clipPath id="innerGridClip">
            <rect x="64" y="64" width="372" height="372" rx="55" />
          </clipPath>
        </defs>

        {/* Outer Neon Border Frame */}
        <g filter="url(#neon-glow-medium)">
          <rect
            x="64"
            y="64"
            width="372"
            height="372"
            rx="56"
            stroke="url(#neonBorderGradient)"
            strokeWidth="8"
            fill="#030308"
            fillOpacity="0.9"
          />
        </g>

        {/* Clipped Inner Content including Grid background */}
        <g clipPath="url(#innerGridClip)">
          {/* Thin subtle background grid lines */}
          <g opacity="0.35">
            {/* Horizontal Grid lines */}
            {Array.from({ length: 9 }).map((_, idx) => {
              const y = 92 + idx * 39;
              return (
                <line
                  key={`h-grid-${idx}`}
                  x1={80}
                  y1={y}
                  x2={420}
                  y2={y}
                  stroke="#1a2035"
                  strokeWidth="1.5"
                />
              );
            })}
            {/* Vertical Grid lines */}
            {Array.from({ length: 9 }).map((_, idx) => {
              const x = 92 + idx * 39;
              return (
                <line
                  key={`v-grid-${idx}`}
                  x1={x}
                  y1={80}
                  x2={x}
                  y2={420}
                  stroke="#1a2035"
                  strokeWidth="1.5"
                />
              );
            })}
          </g>

          {/* Tiny coordinate points in grid center of each square */}
          <g opacity="0.25">
            {Array.from({ length: 8 }).map((_, r) =>
              Array.from({ length: 8 }).map((_, c) => {
                const cx = 92 + c * 39 + 19.5;
                const cy = 92 + r * 39 + 19.5;
                return (
                  <circle
                    key={`dot-${r}-${c}`}
                    cx={cx}
                    cy={cy}
                    r="2.5"
                    fill="#38bdf8"
                  />
                );
              })
            )}
          </g>
        </g>

        {/* Glowing Interlocking Cyber Knot Loops (Center area) */}
        <g id="glowing-knots" style={{ isolation: 'isolate' }}>
          
          {/* LOOP A: Magenta/Pink vertical-tilted ellipse (Deep Glow) */}
          <g filter="url(#neon-glow-thick)" opacity="0.4">
            <ellipse
              cx="250"
              cy="250"
              rx="105"
              ry="46"
              stroke="#ff00f0"
              strokeWidth="20"
              fill="none"
              transform="rotate(-40, 250, 250)"
            />
          </g>
          {/* LOOP A: Inner tube */}
          <ellipse
            cx="250"
            cy="250"
            rx="105"
            ry="46"
            stroke="#ff00f0"
            strokeWidth="10"
            fill="none"
            transform="rotate(-40, 250, 250)"
          />
          {/* LOOP A: Bright high-contrast center core */}
          <ellipse
            cx="250"
            cy="250"
            rx="105"
            ry="46"
            stroke="#ffffff"
            strokeWidth="3"
            fill="none"
            transform="rotate(-40, 250, 250)"
          />

          {/* LOOP B: Cyan vertical-tilted ellipse (Deep Glow) */}
          <g filter="url(#neon-glow-thick)" opacity="0.4">
            <ellipse
              cx="250"
              cy="250"
              rx="105"
              ry="46"
              stroke="#00f3ff"
              strokeWidth="20"
              fill="none"
              transform="rotate(40, 250, 250)"
            />
          </g>
          {/* LOOP B: Inner tube */}
          <ellipse
            cx="250"
            cy="250"
            rx="105"
            ry="46"
            stroke="#00f3ff"
            strokeWidth="10"
            fill="none"
            transform="rotate(40, 250, 250)"
          />
          {/* LOOP B: Bright high-contrast center core */}
          <ellipse
            cx="250"
            cy="250"
            rx="105"
            ry="46"
            stroke="#ffffff"
            strokeWidth="3"
            fill="none"
            transform="rotate(40, 250, 250)"
          />

          {/* LOOP C: Green horizontal-tilted ellipse (Deep Glow) */}
          <g filter="url(#neon-glow-thick)" opacity="0.4">
            <ellipse
              cx="250"
              cy="250"
              rx="105"
              ry="46"
              stroke="#39ff14"
              strokeWidth="20"
              fill="none"
              transform="rotate(90, 250, 250)"
            />
          </g>
          {/* LOOP C: Inner tube */}
          <ellipse
            cx="250"
            cy="250"
            rx="105"
            ry="46"
            stroke="#39ff14"
            strokeWidth="10"
            fill="none"
            transform="rotate(90, 250, 250)"
          />
          {/* LOOP C: Bright high-contrast center core */}
          <ellipse
            cx="250"
            cy="250"
            rx="105"
            ry="46"
            stroke="#ffffff"
            strokeWidth="3"
            fill="none"
            transform="rotate(90, 250, 250)"
          />

          {/* S-curve crossing strand - Swooshing Cyan helix diagonally (Deep Glow) */}
          <g filter="url(#neon-glow-thick)" opacity="0.4">
            <path
              d="M 90 320 C 150 300, 210 200, 250 250 C 290 300, 350 200, 410 180"
              stroke="#00f3ff"
              strokeWidth="18"
              strokeLinecap="round"
              fill="none"
            />
          </g>
          {/* S-curve: Inner tube */}
          <path
            d="M 90 320 C 150 300, 210 200, 250 250 C 290 300, 350 200, 410 180"
            stroke="#00f3ff"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
          {/* S-curve: Core */}
          <path
            d="M 90 320 C 150 300, 210 200, 250 250 C 290 300, 350 200, 410 180"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Second crossing strand - Lime helper helix diagonally (Deep Glow) */}
          <g filter="url(#neon-glow-thick)" opacity="0.4">
            <path
              d="M 120 380 C 180 280, 320 280, 420 180"
              stroke="#39ff14"
              strokeWidth="18"
              strokeLinecap="round"
              fill="none"
            />
          </g>
          {/* Second: Inner tube */}
          <path
            d="M 120 380 C 180 280, 320 280, 420 180"
            stroke="#39ff14"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
          {/* Second: Core */}
          <path
            d="M 120 380 C 180 280, 320 280, 420 180"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </svg>

      {withText && (
        <div className="text-center mt-6 select-none">
          <h1 className="text-4xl md:text-5xl font-black tracking-widest text-white uppercase drop-shadow-[0_0_15px_rgba(0,243,255,0.7)] font-sans">
            NEON KNOTS
          </h1>
          <h3 className="text-sm font-bold tracking-[0.25em] text-[#39ff14] uppercase drop-shadow-[0_0_8px_rgba(57,255,20,0.5)] font-mono mt-1.5">
            PUZZLE GRID
          </h3>
        </div>
      )}
    </div>
  );
};
