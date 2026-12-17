interface NestivaLogoProps {
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md';
}

export function NestivaLogo({ tone = 'light', size = 'md' }: NestivaLogoProps) {
  const textColor = tone === 'light' ? 'text-white' : 'text-[#111814]';
  const strokePrimary = '#B5CE4B';
  const strokeSecondary = tone === 'light' ? '#F8F7F4' : '#14281D';
  const boxSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={`${boxSize} shrink-0`}
      >
        <rect
          width="64"
          height="64"
          rx="14"
          fill={tone === 'light' ? 'rgba(20, 40, 29, 0.92)' : '#14281D'}
        />
        <path
          d="M16 45V25.5L32 14L48 25.5V45"
          stroke={strokePrimary}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M23 45V28L41 42V25"
          stroke={tone === 'light' ? strokeSecondary : '#F8F7F4'}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`font-display text-xl font-semibold tracking-tight ${textColor}`}
      >
        NESTIVA
      </span>
    </span>
  );
}
