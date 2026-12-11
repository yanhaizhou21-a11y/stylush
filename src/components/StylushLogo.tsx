import type { SVGProps } from 'react';

interface StylushLogoProps extends SVGProps<SVGSVGElement> {
  size?: number;
  showWordmark?: boolean;
}

/**
 * Stylush S-Brush brand mark composed from the reference SVG ribbon & nib geometry.
 * Uses currentColor for the S-stroke so it adapts cleanly to Darkroom and Paper themes.
 */
export function StylushMark({ size = 24, className = '', ...props }: StylushLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M 184 36 C 184 36 116 36 88 36 C 52.654 36 24 64.654 24 100 C 24 135.346 52.654 164 88 164 L 160 164 C 173.255 164 184 174.745 184 188 C 184 201.255 173.255 212 160 212 L 52 212 C 38.745 212 28 222.745 28 236 L 168 236 C 203.346 236 232 207.346 232 172 C 232 136.654 203.346 108 168 108 L 96 108 C 82.745 108 72 97.255 72 84 C 72 70.745 82.745 60 96 60 L 164 60 C 175.046 60 184 51.046 184 40 Z"
        fill="currentColor"
      />
      <path
        d="M 232 24 C 232 59.346 203.346 88 168 88 C 168 52.654 196.654 24 232 24 Z"
        fill="var(--accent)"
      />
      <path
        d="M 24 232 C 24 205.49 45.49 184 72 184 C 72 210.51 50.51 232 24 232 Z"
        fill="var(--accent)"
        fillOpacity={0.72}
      />
    </svg>
  );
}

export function StylushLogo({ size = 24, showWordmark = true, className = '' }: StylushLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <StylushMark size={size} />
      {showWordmark && (
        <span
          className="font-semibold tracking-[-0.03em] text-[var(--ink-primary)]"
          style={{ fontFamily: 'var(--font-display)', fontSize: Math.round(size * 0.78) }}
        >
          Stylush
        </span>
      )}
    </span>
  );
}
