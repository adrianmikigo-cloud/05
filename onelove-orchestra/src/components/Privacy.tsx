import { useEffect, useState } from 'react';
import { BAND } from '../data';

export function PrivacyLink() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <button className="privacy__open" onClick={() => setOpen(true)}>
        Privacy &amp; cookies
      </button>
      {open ? (
        <div className="privacy" role="dialog" aria-modal="true" aria-label="Privacy and cookies" onClick={() => setOpen(false)}>
          <div className="privacy__panel" onClick={(e) => e.stopPropagation()}>
            <button className="privacy__close" onClick={() => setOpen(false)} aria-label="Close">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
            <p className="privacy__kicker">Privacy &amp; cookies</p>
            <h2>Short and honest</h2>
            <ul>
              <li>
                <strong>No cookies, no trackers, no ads.</strong> This site does not collect analytics or
                store anything about you on a server. There is no backend.
              </li>
              <li>
                <strong>Booking form.</strong> It builds an email in your own mail app. Nothing is sent or
                saved until you press send in your mail client.
              </li>
              <li>
                <strong>YouTube.</strong> Videos load from YouTube only after you tap play, and the player
                uses the privacy-enhanced <code>youtube-nocookie.com</code> domain. YouTube's own policies
                apply once the player loads. Thumbnails are requested from i.ytimg.com.
              </li>
              <li>
                <strong>Sound.</strong> The one-drop groove and video sting are synthesised in your
                browser with the Web Audio API — no audio files are downloaded.
              </li>
              <li>
                <strong>Data on this page.</strong> Show dates and quotes gathered from public listings
                (Bandsintown, Ticketmaster, See Tickets, FixTheMusic) and the band's own site.
              </li>
            </ul>
            <p className="privacy__contact">
              Questions? <a href={`mailto:${BAND.email}`}>{BAND.email}</a>
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
