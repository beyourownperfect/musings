export function MusingsLogo({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect width="64" height="64" rx="15" fill="#141311" />
      <rect x="2" y="2" width="60" height="60" rx="13" stroke="#332E28" strokeWidth="2" />
      <g transform="translate(12, 12)">
        <rect x="0" y="0" width="8" height="8" rx="2" fill="#2A2723" />
        <rect x="10.67" y="0" width="8" height="8" rx="2" fill="#2A2723" />
        <rect x="21.33" y="0" width="8" height="8" rx="2" fill="#2A2723" />
        <rect x="32" y="0" width="8" height="8" rx="2" fill="#FF5A26" />
        <rect x="0" y="10.67" width="8" height="8" rx="2" fill="#F3EEE3" />
        <rect x="10.67" y="10.67" width="8" height="8" rx="2" fill="#2A2723" />
        <rect x="21.33" y="10.67" width="8" height="8" rx="2" fill="#F3EEE3" />
        <rect x="32" y="10.67" width="8" height="8" rx="2" fill="#FF5A26" opacity="0.72" />
        <rect x="0" y="21.33" width="8" height="8" rx="2" fill="#F3EEE3" />
        <rect x="10.67" y="21.33" width="8" height="8" rx="2" fill="#F5B041" />
        <rect x="21.33" y="21.33" width="8" height="8" rx="2" fill="#F3EEE3" />
        <rect x="32" y="21.33" width="8" height="8" rx="2" fill="#2ED3B7" />
        <rect x="0" y="32" width="8" height="8" rx="2" fill="#F3EEE3" />
        <rect x="10.67" y="32" width="8" height="8" rx="2" fill="#2A2723" />
        <rect x="21.33" y="32" width="8" height="8" rx="2" fill="#2A2723" />
        <rect x="32" y="32" width="8" height="8" rx="2" fill="#F3EEE3" />
      </g>
    </svg>
  );
}
