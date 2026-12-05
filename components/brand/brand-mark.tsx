/**
 * Marca de Sonfaste: una casa dentro de la teja de marca. Hereda los tokens
 * de color para funcionar en modo claro y oscuro.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="brand-tile"
          x1="2"
          y1="1"
          x2="38"
          y2="39"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="var(--brand)" />
          <stop offset="1" stopColor="var(--brand-deep)" />
        </linearGradient>
        <linearGradient
          id="brand-gloss"
          x1="20"
          y1="1"
          x2="20"
          y2="23"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect x="1" y="1" width="38" height="38" rx="11.5" fill="url(#brand-tile)" />
      <rect x="1" y="1" width="38" height="38" rx="11.5" fill="url(#brand-gloss)" />
      <path
        d="M20 9.5 30 18v11.5a1.5 1.5 0 0 1-1.5 1.5H23v-7.5h-6V31h-5.5A1.5 1.5 0 0 1 10 29.5V18l10-8.5Z"
        fill="#ffffff"
      />
      <path
        d="M20 9.5 30 18"
        stroke="#ffffff"
        strokeOpacity="0.35"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="11"
        stroke="#ffffff"
        strokeOpacity="0.22"
      />
    </svg>
  );
}
