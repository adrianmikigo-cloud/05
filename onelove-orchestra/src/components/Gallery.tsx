import { CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { GALLERY_PHOTOS, handlePhotoError, photoSrc } from '../gallery-photos';
import { useParallax, useReducedMotion } from '../hooks';
import { Reveal, SectionHead } from './Reveal';
import { ArrowUpRight } from './Separator';

const keyIcon = (dir: 'left' | 'right') => (
  <svg viewBox="0 0 24 24" width="9" height="9" fill="none" aria-hidden="true">
    <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const COUNT = GALLERY_PHOTOS.length;
const wrap = (n: number) => (n + COUNT) % COUNT;

/**
 * A photo wall that behaves like a gallery, not a grid of thumbnails.
 *
 *  · the grid drifts with the page (staggered columns), tiles tilt on hover;
 *  · opening a photo flies the full-size image out of its own tile — the same
 *    rectangle animates to the middle of the screen;
 *  · inside, arrow keys / swipe / the filmstrip move between photos, and each
 *    change slides the old picture out and the new one in;
 *  · on mobile the open photo scrolls the strip and can be swiped away.
 */
export function Gallery() {
  const [open, setOpen] = useState<number | null>(null);
  const [move, setMove] = useState<'fly' | 'next' | 'prev'>('fly');
  const [origin, setOrigin] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const touchX = useRef<number | null>(null);
  const touchY = useRef<number | null>(null);
  const reduced = useReducedMotion();

  const openAt = useCallback((index: number, tile?: HTMLElement | null) => {
    const rect = tile?.getBoundingClientRect();
    setOrigin(
      rect
        ? { x: rect.left, y: rect.top, w: rect.width, h: rect.height }
        : { x: window.innerWidth / 2 - 200, y: window.innerHeight / 2 - 140, w: 400, h: 280 },
    );
    setMove('fly');
    setOpen(index);
  }, []);

  const step = useCallback((delta: number) => {
    setMove(delta > 0 ? 'next' : 'prev');
    setOpen((v) => (v === null ? v : wrap(v + delta)));
  }, []);

  /** Keyboard + scroll lock while a photo is open. */
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open !== null, step]);

  /** Keep the open thumbnail visible in the strip. */
  useEffect(() => {
    if (open === null || !stripRef.current) return;
    const node = stripRef.current.querySelector<HTMLElement>(`[data-thumb="${open}"]`);
    node?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  }, [open, reduced]);

  /** Preload the neighbours so a swipe never waits for the network. */
  useEffect(() => {
    if (open === null) return;
    [1, -1].forEach((d) => {
      const photo = GALLERY_PHOTOS[wrap(open + d)];
      const img = new Image();
      img.src = photoSrc(photo);
    });
  }, [open]);

  const swipeEnd = (x: number, y: number) => {
    if (touchX.current === null || touchY.current === null) return;
    const dx = x - touchX.current;
    const dy = y - touchY.current;
    touchX.current = null;
    touchY.current = null;
    if (Math.abs(dy) > 90 && Math.abs(dy) > Math.abs(dx)) {
      setOpen(null); // a decisive vertical flick closes
      return;
    }
    if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1);
  };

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

        <div className="gallery__ctl">
          <span className="gallery__hint">
            <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none">
              <path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            Kliknij zdjęcie, żeby je otworzyć
            <span className="gallery__hint-keys" aria-hidden="true">
              <kbd>{keyIcon('left')}</kbd>
              <kbd>{keyIcon('right')}</kbd>
            </span>
            zmienia kadr
          </span>
          <button className="gallery__start" onClick={() => openAt(0, document.querySelector<HTMLElement>('.gallery__item button'))}>
            Otwórz galerię
            <ArrowUpRight size={13} />
          </button>
        </div>

        <div className="gallery__grid" style={{ '--n': COUNT } as CSSProperties}>
          {GALLERY_PHOTOS.map((image, index) => (
            <Reveal
              key={image.src}
              delay={Math.min(index * 45, 260)}
              className={`gallery__item gallery__item--${(index % 3) + 1}`}
            >
              <button
                onClick={(event) => openAt(index, event.currentTarget)}
                aria-label={`Open photo ${index + 1} of ${COUNT}: ${image.alt}`}
              >
                <span className="gallery__frame">
                  <img
                    src={photoSrc(image)}
                    alt={image.alt}
                    width={1200}
                    height={800}
                    loading={index < 6 ? 'eager' : 'lazy'}
                    decoding="async"
                    onError={(event) => handlePhotoError(event, image)}
                  />
                </span>
                <span className="gallery__no" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="gallery__zoom" aria-hidden="true">
                  <ArrowUpRight size={14} />
                </span>
              </button>
              <span className="gallery__meta">
                <span>Live · One Love Orchestra</span>
                <span>Photo {String(index + 1).padStart(2, '0')}</span>
              </span>
            </Reveal>
          ))}
        </div>
      </div>

      {open !== null ? (
        <div
          className="shot"
          role="dialog"
          aria-modal="true"
          aria-label={`Photo ${open + 1} of ${COUNT}`}
          onPointerDown={(e) => {
            touchX.current = e.clientX;
            touchY.current = e.clientY;
          }}
          onPointerUp={(e) => swipeEnd(e.clientX, e.clientY)}
        >
          <div className="shot__scrim" onClick={() => setOpen(null)} />

          {/* Thumbnails of the same photo, blurred, filling the screen. */}
          <div className="shot__ambient" aria-hidden="true" key={`ambient-${open}`}>
            <img src={photoSrc(GALLERY_PHOTOS[open])} alt="" onError={(event) => handlePhotoError(event, GALLERY_PHOTOS[open])} />
          </div>

          <header className="shot__bar">
            <span className="shot__count">
              <b>{String(open + 1).padStart(2, '0')}</b>
              <i>/ {COUNT}</i>
            </span>
            <span className="shot__caption">
              {GALLERY_PHOTOS[open].alt}
              {GALLERY_PHOTOS[open].credit ? ` — ${GALLERY_PHOTOS[open].credit}` : ''}
            </span>
            <button className="shot__close" onClick={() => setOpen(null)} aria-label="Close photo">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </header>

          <div className="shot__stage" ref={stageRef}>
            <button className="shot__nav shot__nav--prev" onClick={() => step(-1)} aria-label="Previous photo">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <figure
              key={open}
              className={`shot__figure is-${move}`}
              style={
                origin
                  ? ({ '--from-x': `${origin.x}px`, '--from-y': `${origin.y}px`, '--from-w': `${origin.w}px`, '--from-h': `${origin.h}px` } as CSSProperties)
                  : undefined
              }
            >
              <img
                src={photoSrc(GALLERY_PHOTOS[open])}
                alt={GALLERY_PHOTOS[open].alt}
                decoding="async"
                onError={(event) => handlePhotoError(event, GALLERY_PHOTOS[open])}
              />
            </figure>

            <button className="shot__nav shot__nav--next" onClick={() => step(1)} aria-label="Next photo">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          <div className="shot__strip" ref={stripRef} role="tablist" aria-label="All photos">
            {GALLERY_PHOTOS.map((photo, index) => (
              <button
                key={photo.src}
                data-thumb={index}
                role="tab"
                aria-selected={index === open}
                className={`shot__thumb ${index === open ? 'is-active' : ''}`}
                onClick={() => {
                  setMove(index > open ? 'next' : 'prev');
                  setOpen(index);
                }}
              >
                <img src={photoSrc(photo)} alt="" loading="lazy" onError={(event) => handlePhotoError(event, photo)} />
                <span>{String(index + 1).padStart(2, '0')}</span>
              </button>
            ))}
          </div>

          <p className="shot__hint">
            <span className="shot__keys" aria-hidden="true">
              <kbd>{keyIcon('left')}</kbd>
              <kbd>{keyIcon('right')}</kbd>
            </span>
            <span className="shot__word">zmiana</span>
            <i aria-hidden="true">·</i>
            <kbd>Esc</kbd>
            <span className="shot__word">zamyka</span>
            <i aria-hidden="true">·</i>
            <span className="shot__word">przesuń palcem</span>
          </p>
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
        <img src="media/real/live-green-room.jpg" alt="One Love Orchestra live under green stage light" loading="lazy" />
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
