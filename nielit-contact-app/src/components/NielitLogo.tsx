import { useId } from 'react';

interface NielitLogoProps {
  size?: number;
  showWordmark?: boolean;
  bare?: boolean;
}

export function NielitLogo({
  size = 44,
  showWordmark = true,
  bare = false,
}: NielitLogoProps) {
  const uid = useId().replace(/:/g, '');
  const clipId = `nielit-globe-clip-${uid}`;
  const globeGradId = `nielit-globe-grad-${uid}`;
  const glowGradId = `nielit-glow-grad-${uid}`;

  const width = showWordmark ? Math.round(size * 1.56) : size;
  const viewBox = showWordmark ? '0 0 118 74' : '0 0 54 64';

  return (
    <div
      style={{ width, height: size }}
      className={
        bare
          ? 'inline-flex shrink-0 items-center justify-center'
          : 'inline-flex shrink-0 items-center justify-center rounded-xl border border-[#E2E2D9]/80 bg-white px-1.5 py-1 shadow-xs'
      }
      aria-label="NIELIT Gorakhpur logo"
    >
      <svg
        viewBox={viewBox}
        className="h-full w-full"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <ellipse cx="26.5" cy="40.5" rx="14.5" ry="18.2" />
          </clipPath>
          <radialGradient id={globeGradId} cx="36%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#8BF3FF" />
            <stop offset="38%" stopColor="#1DB5F0" />
            <stop offset="76%" stopColor="#1059B5" />
            <stop offset="100%" stopColor="#0C2665" />
          </radialGradient>
          <radialGradient id={glowGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F2B84B" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#F2B84B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle warm upper-left orbital gleam seen on campus signboard */}
        <circle cx="16.5" cy="20.5" r="9.5" fill={`url(#${glowGradId})`} />
        <rect x="13" y="15" width="2" height="2" rx="0.4" fill="#E8AE3B" opacity="0.7" />
        <rect x="16.5" y="13.5" width="1.8" height="1.8" rx="0.4" fill="#1F7CC8" opacity="0.55" />
        <rect x="10.8" y="18.2" width="1.6" height="1.6" rx="0.4" fill="#D5573B" opacity="0.65" />

        {/* Outer thin left orbit arc & red accent dot */}
        <path
          d="M11.5 29 C7.5 36, 7.5 46, 12.2 53"
          fill="none"
          stroke="#1976C8"
          strokeWidth="1.2"
          opacity="0.7"
        />
        <circle cx="10.2" cy="31.5" r="2.2" fill="#C93B34" />

        {/* Top navy pole node */}
        <circle cx="26.5" cy="19.2" r="2.5" fill="#10296A" />
        <rect x="25.6" y="19.5" width="1.8" height="3.2" fill="#10296A" />

        {/* Main NIELIT cyan-blue sphere with diagonal swoosh bands */}
        <g clipPath={`url(#${clipId})`}>
          <ellipse cx="26.5" cy="40.5" rx="14.5" ry="18.2" fill={`url(#${globeGradId})`} />
          <path
            d="M10 51 C19 49.5, 31 41.5, 42 25 L44 62 L9 62 Z"
            fill="#102B6E"
          />
          <path
            d="M11.5 46.5 C21 44.5, 31 36.5, 41 23"
            fill="none"
            stroke="#E5FBFF"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M14 52 C24 49.5, 34 41.5, 42.5 30"
            fill="none"
            stroke="#8AE8FF"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M23.5 22.5 C16.5 31.5, 16.5 48, 23.5 57.5"
            fill="none"
            stroke="#B8F6FF"
            strokeWidth="1.2"
            opacity="0.6"
          />
          <path
            d="M13 35.5 C20 33.5, 29 33.5, 37.5 36.5"
            fill="none"
            stroke="#B8F6FF"
            strokeWidth="1.0"
            opacity="0.45"
          />
        </g>

        <ellipse
          cx="26.5"
          cy="40.5"
          rx="14.5"
          ry="18.2"
          fill="none"
          stroke="#114896"
          strokeWidth="0.7"
          opacity="0.4"
        />

        {showWordmark && (
          <g>
            <text
              x="45.5"
              y="33.5"
              fill="#273B59"
              fontSize="8.8"
              fontWeight="700"
              fontFamily="system-ui, -apple-system, 'Noto Sans Devanagari', sans-serif"
            >
              रा.इ.सू.प्रौ.सं
            </text>
            <text
              x="44.8"
              y="52.5"
              fill="#132B6B"
              fontSize="19.5"
              fontWeight="900"
              fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
              letterSpacing="0.3"
            >
              NIELIT
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
