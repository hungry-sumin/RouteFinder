interface VerifiedOrgMarkProps {
  size?: 'xs' | 'sm';
  showLabel?: boolean;
  className?: string;
}

export function VerifiedOrgMark({
  size = 'sm',
  showLabel = false,
  className = '',
}: VerifiedOrgMarkProps) {
  const iconSize = size === 'xs' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <span
      title="관리자 인증 공식 단체"
      className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--rf-accent)] px-1.5 py-0.5 text-[10px] font-extrabold text-[var(--rf-text)] ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={iconSize}
      >
        <path d="M13.5 4.2a1 1 0 0 0-1.72 0L7.3 11.7 5.65 9.1a1 1 0 0 0-1.7.02L1.18 13.7A1.5 1.5 0 0 0 2.47 16h19.06a1.5 1.5 0 0 0 1.28-2.29l-9.3-9.51ZM12.64 6.6l3.48 5.4-2.12 1.2-1.95-1.95a1 1 0 0 0-1.42 0l-1.5 1.5 3.51-6.15Z" />
      </svg>
      {showLabel && <span>공식</span>}
    </span>
  );
}
