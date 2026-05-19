'use client';

interface EkgLineProps {
  width?: number;
  height?: number;
}

export default function EkgLine({ width = 220, height = 44 }: EkgLineProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 220 44"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <filter id="ekg-glow">
          <feGaussianBlur stdDeviation="1.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path
        d="M0,22 L30,22 L38,22 L42,8 L46,36 L50,4 L54,40 L58,22 L66,22 L220,22"
        stroke="#38bdf8"
        strokeWidth="1.5"
        fill="none"
        filter="url(#ekg-glow)"
        style={{
          strokeDasharray: 500,
          animation: 'ekg-draw 2.5s ease-in-out infinite',
          filter: 'drop-shadow(0 0 3px #38bdf8)',
        }}
      />
    </svg>
  );
}
