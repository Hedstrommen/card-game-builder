interface BrandProps {
  isCompact?: boolean;
}

export function Brand({ isCompact = false }: BrandProps) {
  return (
    <div className={`brand ${isCompact ? 'brand--compact' : ''}`}>
      <svg className="brand__mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="9" y="5" width="22" height="30" rx="5" fill="currentColor" opacity=".28" transform="rotate(-10 20 20)" />
        <rect x="9" y="5" width="22" height="30" rx="5" fill="currentColor" transform="rotate(8 20 20)" />
        <path d="m20 12 2.2 5.8L28 20l-5.8 2.2L20 28l-2.2-5.8L12 20l5.8-2.2Z" fill="white" />
      </svg>
      {!isCompact && (
        <span className="brand__copy">
          <strong>cardforge</strong>
          <small>GAME DESIGN STUDIO</small>
        </span>
      )}
    </div>
  );
}
