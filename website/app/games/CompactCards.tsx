export function CompactCards({ compact, onToggle }: { compact: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="compact-cards" aria-pressed={compact} aria-label="Compact cards"
      title={compact ? "Show large cards" : "Show compact cards"} onClick={onToggle}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <rect x="2" y="4" width="7" height="7" rx="1.5" />
        <rect x="2" y="14" width="7" height="7" rx="1.5" />
        <path stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" d="M13 7.5h8m-8 10h8" />
      </svg>
      Compact
    </button>
  );
}
