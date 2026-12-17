import type { DomainKey } from '@/data/domains';

export function SubjectDoodle({ kind }: { kind: DomainKey }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <svg viewBox="0 0 96 72" className="h-[72px] w-[96px]" aria-hidden="true">
      {kind === 'fullstack' && (
        <g {...common}>
          <rect x="8" y="10" width="74" height="50" rx="9" fill="currentColor" fillOpacity="0.08" />
          <path d="M8 22h74" />
          <circle cx="17" cy="16" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="23" cy="16" r="1.6" fill="currentColor" stroke="none" />
          <path d="M20 32l-4 4 4 4M32 32l4 4-4 4M27 31l-3 10M44 34h24M44 42h17" />
        </g>
      )}
      {kind === 'dsa' && (
        <g {...common}>
          <rect x="9" y="40" width="13" height="22" rx="4" fill="currentColor" fillOpacity="0.14" />
          <rect x="27" y="29" width="13" height="33" rx="4" fill="currentColor" fillOpacity="0.14" />
          <rect x="45" y="19" width="13" height="43" rx="4" fill="currentColor" fillOpacity="0.14" />
          <rect x="63" y="9" width="13" height="53" rx="4" fill="currentColor" fillOpacity="0.14" />
          <circle cx="78" cy="51" r="10" fill="var(--csc-surface)" />
          <path d="M85 58l6 6" />
        </g>
      )}
      {kind === 'web3' && (
        <g {...common}>
          <path d="M25 14l15 8v16l-15 8-15-8V22l15-8z" fill="currentColor" fillOpacity="0.1" />
          <path d="M25 14v46M10 22l30 16M40 22L10 38" opacity="0.5" />
          <path d="M67 26l14 7.5V49L67 56.5 53 49V33.5L67 26z" fill="currentColor" fillOpacity="0.16" />
          <path d="M40 36h13" strokeDasharray="3 4" />
        </g>
      )}
      {kind === 'security' && (
        <g {...common}>
          <path d="M48 9l27 10v17c0 15-11 24-27 29-16-5-27-14-27-29V19l27-10z" fill="currentColor" fillOpacity="0.1" />
          <path d="M35 37l9 9 17-19" strokeWidth="3" />
        </g>
      )}
      {kind === 'ai' && (
        <g {...common}>
          <circle cx="20" cy="20" r="5" fill="currentColor" fillOpacity="0.16" />
          <circle cx="46" cy="13" r="5" fill="currentColor" fillOpacity="0.16" />
          <circle cx="35" cy="42" r="5" fill="currentColor" fillOpacity="0.16" />
          <circle cx="64" cy="34" r="5" fill="currentColor" fillOpacity="0.16" />
          <circle cx="77" cy="56" r="5" fill="currentColor" fillOpacity="0.16" />
          <path d="M25 21l16-5M25 24l8 14M40 40l19-4M50 16l12 14M39 45l33 10" />
          <path d="M82 10v10M77 15h10" strokeWidth="2.6" />
        </g>
      )}
      {kind === 'corecs' && (
        <g {...common}>
          <rect x="25" y="17" width="46" height="38" rx="8" fill="currentColor" fillOpacity="0.1" />
          <rect x="37" y="27" width="22" height="18" rx="4" />
          <path d="M34 10v7M48 10v7M62 10v7M34 55v7M48 55v7M62 55v7M18 26h7M18 36h7M18 46h7M71 26h7M71 36h7M71 46h7" />
        </g>
      )}
      {kind === 'devops' && (
        <g {...common}>
          <path d="M29 44a12 12 0 011-24 17 17 0 0132-4 13 13 0 015 25" fill="currentColor" fillOpacity="0.1" />
          <rect x="24" y="50" width="42" height="13" rx="4" fill="var(--csc-surface)" />
          <path d="M32 56.5h3M40 56.5h3M48 56.5h3M56 56.5h3" />
        </g>
      )}
      {kind === 'advanced' && (
        <g {...common}>
          <ellipse cx="48" cy="36" rx="36" ry="15" transform="rotate(-18 48 36)" />
          <ellipse cx="48" cy="36" rx="36" ry="15" transform="rotate(30 48 36)" opacity="0.55" />
          <circle cx="48" cy="36" r="7" fill="currentColor" fillOpacity="0.18" />
          <path d="M82 12v9M77.5 16.5h9" strokeWidth="2.4" />
        </g>
      )}
    </svg>
  );
}
