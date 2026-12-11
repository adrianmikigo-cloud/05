import { useEffect, useRef, useState } from 'react';
import { BAND, SETLIST, VIDEOS, UPCOMING } from '../data';
import { scrollToId } from '../hooks';
import { ArrowUpRight } from './Separator';

const SECTIONS = [
  { id: 'shows', label: 'Shows' },
  { id: 'songs', label: 'Songs' },
  { id: 'band', label: 'Band' },
  { id: 'videos', label: 'Videos' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'book', label: 'Book' },
];

export function Header({ scrolled, progress }: { scrolled: boolean; progress: number }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('shows');
  const sectionRef = useRef<Map<string, Element>>(new Map());

  useEffect(() => {
    const cleanups: (() => void)[] = [];
    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return;
      sectionRef.current.set(id, el);
      if (typeof IntersectionObserver === 'undefined') return;
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActive(id);
          });
        },
        { rootMargin: '-45% 0px -50% 0px', threshold: 0 },
      );
      io.observe(el);
      cleanups.push(() => io.disconnect());
    });
    return () => cleanups.forEach((fn) => fn());
  }, []);

  useEffect(() => {
    document.body.classList.toggle('nav-open', open);
    return () => document.body.classList.remove('nav-open');
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    window.setTimeout(() => scrollToId(id), 40);
  };

  return (
    <header className={`header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="header__bar">
        <button className="brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="One Love Orchestra — back to top">
          <span className="brand__badge" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="26" height="26">
              <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="1.4" opacity=".55" />
              <path
                d="M16 5c1.5 3.9 1.5 7.6 0 11.2M16 27c-1.5-3.9-1.5-7.6 0-11.2M5 16c3.9-1.5 7.6-1.5 11.2 0M27 16c-3.9 1.5-7.6 1.5-11.2 0"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </span>
          <span className="brand__text">
            <strong>ONE LOVE</strong>
            <span>ORCHESTRA</span>
          </span>
        </button>

        <nav className="header__nav" aria-label="Main">
          {SECTIONS.map((s) => (
            <button key={s.id} className={active === s.id ? 'is-active' : ''} onClick={() => go(s.id)}>
              {s.label}
            </button>
          ))}
        </nav>

        <div className="header__actions">
          <a
            className="header__tickets"
            href={UPCOMING[0]?.tickets ?? '#'}
            target="_blank"
            rel="noreferrer"
          >
            <span className="dot" aria-hidden="true" />
            Next show
          </a>
          <button className="header__burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <span />
            <span />
          </button>
        </div>
      </div>
      <div className="header__progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />

      <div className={`mobile-menu ${open ? 'is-open' : ''}`} aria-hidden={!open}>
        <div className="mobile-menu__inner">
          {SECTIONS.map((s, i) => (
            <button key={s.id} onClick={() => go(s.id)} style={{ transitionDelay: `${80 + i * 45}ms` }}>
              <span className="num">0{i + 1}</span>
              {s.label}
            </button>
          ))}
          <a href={`mailto:${BAND.email}`} className="mobile-menu__mail">
            {BAND.email}
          </a>
          <a href={BAND.youtube} target="_blank" rel="noreferrer">
            {VIDEOS.length} live videos on YouTube <ArrowUpRight />
          </a>
          <p className="mobile-menu__meta">
            {BAND.city} · est. {BAND.founded} · {SETLIST.length}+ songs in the book
          </p>
        </div>
      </div>
    </header>
  );
}
