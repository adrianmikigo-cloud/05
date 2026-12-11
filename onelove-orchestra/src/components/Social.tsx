export function SocialIcons({ className = '' }: { className?: string }) {
  return (
    <div className={`social ${className}`}>
      <a
        className="social__link"
        href="https://www.youtube.com/@oneloveorchestra265"
        target="_blank"
        rel="noreferrer"
        aria-label="YouTube"
        title="YouTube"
      >
        <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
          <path d="M23 12s0-3.4-.4-5c-.3-1-1-1.7-2-2C18.9 4.6 12 4.6 12 4.6s-6.9 0-8.6.4c-1 .3-1.7 1-2 2C1 8.6 1 12 1 12s0 3.4.4 5c.3 1 1 1.7 2 2 1.7.4 8.6.4 8.6.4s6.9 0 8.6-.4c1-.3 1.7-1 2-2 .4-1.6.4-5 .4-5ZM9.8 15.5v-7l6 3.5-6 3.5Z" />
        </svg>
      </a>
      <a
        className="social__link"
        href="https://www.instagram.com/"
        target="_blank"
        rel="noreferrer"
        aria-label="Instagram"
        title="Instagram"
      >
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.4" cy="6.6" r="1.15" fill="currentColor" stroke="none" />
        </svg>
      </a>
      <a
        className="social__link"
        href="https://www.facebook.com/"
        target="_blank"
        rel="noreferrer"
        aria-label="Facebook"
        title="Facebook"
      >
        <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
          <path d="M14 22v-8h2.7l.4-3.2H14V8.7c0-.9.3-1.6 1.6-1.6h1.7V4.2C17 4.1 16 4 14.9 4 12.4 4 10.7 5.5 10.7 8.4v2.4H8v3.2h2.7V22H14Z" />
        </svg>
      </a>
    </div>
  );
}

export function BackToTop({ visible }: { visible: boolean }) {
  return (
    <button
      className={`back-top ${visible ? 'is-visible' : ''}`}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      tabIndex={visible ? 0 : -1}
    >
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
        <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>Top</span>
    </button>
  );
}
