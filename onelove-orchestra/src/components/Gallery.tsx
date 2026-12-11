import { useEffect, useState } from 'react';
import { GALLERY } from '../data';
import { useParallax } from '../hooks';
import { Reveal, SectionHead } from './Reveal';
import { ArrowUpRight } from './Separator';

export function Gallery() {
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') setOpen((v) => (v === null ? v : (v + 1) % GALLERY.length));
      if (e.key === 'ArrowLeft') setOpen((v) => (v === null ? v : (v - 1 + GALLERY.length) % GALLERY.length));
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <section className="gallery section" id="gallery">
      <div className="wrap">
        <SectionHead
          index="05"
          kicker="Photo wall"
          title={
            <>
              Faces, horns &amp; <em>gold light</em>
            </>
          }
          lead="A look that showcases diversity. A sound that echoes unifying cultures."
        />

        <div className="gallery__grid">
          {GALLERY.map((image, index) => (
            <Reveal
              key={image.src}
              delay={Math.min(index * 60, 300)}
              className={`gallery__item gallery__item--${image.span ?? 'normal'}`}
            >
              <button onClick={() => setOpen(index)} aria-label={`Open photo: ${image.alt}`}>
                <img src={image.src} alt={image.alt} loading="lazy" />
                <span className="gallery__zoom" aria-hidden="true"><ArrowUpRight size={14} /></span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>

      {open !== null ? (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <button className="lightbox__close" onClick={() => setOpen(null)} aria-label="Close photo">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
          <button
            className="lightbox__nav lightbox__nav--prev"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((open - 1 + GALLERY.length) % GALLERY.length);
            }}
            aria-label="Previous photo"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={GALLERY[open].src} alt={GALLERY[open].alt} />
            <figcaption>
              <span>
                {GALLERY[open].alt}
                {GALLERY[open].credit ? ` — ${GALLERY[open].credit}` : ''}
              </span>
              <span>
                {open + 1} / {GALLERY.length}
              </span>
            </figcaption>
          </figure>
          <button
            className="lightbox__nav lightbox__nav--next"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((open + 1) % GALLERY.length);
            }}
            aria-label="Next photo"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
      ) : null}
    </section>
  );
}

export function VibeQuote() {
  const ref = useParallax(0.14);
  return (
    <section className="vibe" aria-label="The vibe">
      <div className="vibe__bg" ref={ref as React.RefObject<HTMLDivElement>}>
        <img src="media/texture-vibe.jpg" alt="" loading="lazy" />
      </div>
      <div className="vibe__scrim" />
      <div className="wrap vibe__inner">
        <Reveal>
          <p className="vibe__kicker">The one love feeling</p>
        </Reveal>
        <Reveal delay={80}>
          <blockquote className="vibe__quote">
            “Their music creates an atmosphere that evokes an electric yet spiritual vibe that propels
            the listener to dance.”
          </blockquote>
        </Reveal>
        <Reveal delay={140}>
          <p className="vibe__source">— One Love Orchestra, about the band</p>
        </Reveal>
        <Reveal delay={200} className="vibe__stats">
          <div>
            <strong>11</strong>
            <span>pieces on stage</span>
          </div>
          <div>
            <strong>4</strong>
            <span>voices</span>
          </div>
          <div>
            <strong>2×45’</strong>
            <span>or one 90’ set</span>
          </div>
          <div>
            <strong>2010</strong>
            <span>founded in London</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
