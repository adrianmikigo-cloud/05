// Small SVG shapes used instead of text glyphs, so they render with every
// font subset and never turn into tofu boxes.
export function Heart({ size = 12, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M12 21s-7.5-4.6-9.7-9.2C.7 8.2 2.6 4.5 6 3.7c2.2-.5 4.4.6 5.4 2.5l.6 1.2.6-1.2c1-1.9 3.2-3 5.4-2.5 3.4.8 5.3 4.5 3.7 8.1C19.5 16.4 12 21 12 21Z" />
    </svg>
  );
}


export function ArrowUpRight({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className="glyph" aria-hidden="true">
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PlayGlyph({ size = 10 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" className="glyph" aria-hidden="true">
      <path d="M4 2.8v10.4L13 8 4 2.8Z" />
    </svg>
  );
}

export function Diamond({ size = 10, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={className} aria-hidden="true" fill="currentColor">
      <path d="M8 0.6 10.9 5.1 16 8l-5.1 2.9L8 15.4 5.1 10.9 0 8l5.1-2.9L8 .6Z" />
    </svg>
  );
}
