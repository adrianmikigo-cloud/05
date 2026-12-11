import { BAND, RECENT, SETLIST, UPCOMING, VIDEOS } from '../data';
import { Marquee } from './Reveal';
import { SocialIcons } from './Social';
import { PrivacyLink } from './Privacy';
import { ArrowUpRight } from './Separator';
import { scrollToId } from '../hooks';

export function Footer() {
  return (
    <footer className="footer">
      <Marquee
        items={['one love', 'one heart', "let's get together"]}
        speed={40}
        variant="outline"
        glyph="heart"
      />
      <div className="wrap footer__inner">
        <div className="footer__brand">
          <h2>
            ONE LOVE
            <span>ORCHESTRA</span>
          </h2>
          <p>
            {BAND.tagline} · {BAND.city}, est. {BAND.founded}
          </p>
          <SocialIcons className="footer__social" />
        </div>

        <div className="footer__cols">
          <div>
            <h3>Explore</h3>
            {[
              ['Shows', 'shows'],
              ['Songs', 'songs'],
              ['Band', 'band'],
              ['Videos', 'videos'],
              ['Gallery', 'gallery'],
              ['Book', 'book'],
            ].map(([label, id]) => (
              <button key={id} onClick={() => scrollToId(id)}>
                {label}
              </button>
            ))}
          </div>
          <div>
            <h3>Connect</h3>
            <a href={BAND.youtube} target="_blank" rel="noreferrer">YouTube <ArrowUpRight /></a>
            <a href={BAND.bandsintown} target="_blank" rel="noreferrer">Bandsintown <ArrowUpRight /></a>
            <a href={`mailto:${BAND.email}`}>{BAND.email}</a>
            <a href={`tel:${BAND.phoneHref}`}>{BAND.phone}</a>
            <a href={BAND.site} target="_blank" rel="noreferrer">Original site <ArrowUpRight /></a>
            <a href="promos/" target="_blank" rel="noreferrer">Press kit — grafiki <ArrowUpRight /></a>
            <PrivacyLink />
          </div>
          <div className="footer__stats">
            <h3>In numbers</h3>
            <p><strong>{SETLIST.length}</strong> songs in the book</p>
            <p><strong>{VIDEOS.length}</strong> live videos</p>
            <p><strong>{RECENT.length + UPCOMING.length}</strong> listed 2026–27 shows</p>
          </div>
        </div>
      </div>
      <div className="wrap footer__bottom">
        <p>© {new Date().getFullYear()} One Love Orchestra · All rights reserved</p>
        <p>
          Concept redesign · music is synthesised live in your browser · show, video and band information
          from oneloveorchestra.com, YouTube, Bandsintown and Ticketmaster.
        </p>
      </div>
    </footer>
  );
}
