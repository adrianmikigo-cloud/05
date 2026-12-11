import { useEffect, useMemo, useRef, useState } from 'react';
import { BAND, HERO_IMAGE_REMOTE, UPCOMING } from '../data';
import { HERO_PHOTO } from '../gallery-photos';
import { createGroove } from '../audio';
import { pad, scrollToId, useCountdown, useParallax } from '../hooks';

const TITLE_TOP = 'ONE LOVE';
const TITLE_BOTTOM = 'ORCHESTRA';

export function Hero() {
  const bgRef = useParallax(0.1);
  const next = UPCOMING[0];
  const countdown = useCountdown(next ? `${next.date}T13:00:00+01:00` : new Date().toISOString());

  return (
    <section className="hero" id="top" aria-label="One Love Orchestra">
      <div className="hero__bg" ref={bgRef as React.RefObject<HTMLDivElement>}>
        <img
          src={HERO_PHOTO}
          fetchPriority="high"
          decoding="async"
          alt="One Love Orchestra live — four voices, two horns, one heartbeat"
          onError={(e) => {
            const img = e.currentTarget;
            if (img.dataset.stage === 'remote') return;
            if (img.dataset.stage !== 'local') {
              img.dataset.stage = 'local';
              img.src = HERO_IMAGE_REMOTE;
              return;
            }
            img.dataset.stage = 'remote';
            img.src = 'media/live-01.jpg';
          }}
        />
        <div className="hero__scrim" />
      </div>
      <div className="hero__stripes" aria-hidden="true">
        <i /><i /><i />
      </div>

      <div className="hero__inner">
        <div className="hero__eyebrow reveal is-in">
          <span className="tick" /> {BAND.city} · est. {BAND.founded} · roots reggae
        </div>

        <h1 className="hero__title" aria-label={`${BAND.name} — ${BAND.tagline}`}>
          <SplitWord text={TITLE_TOP} className="hero__line hero__line--1" />
          <SplitWord text={TITLE_BOTTOM} className="hero__line hero__line--2" />
          <span className="hero__script" aria-hidden="true">
            Bob Marley &amp; The Wailers tribute
          </span>
        </h1>

        <div className="hero__bottom">
          <p className="hero__lead">
            The UK’s multi-instrumental tribute to Bob Marley &amp; The Wailers — and a backing
            band for reggae legends. Four voices, two horns, one heartbeat.
          </p>

          <div className="hero__cta">
            <button className="btn btn--solid" onClick={() => scrollToId('shows')}>
              See the shows
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 3.5 13 8l-4.5 4.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button className="btn btn--ghost" onClick={() => scrollToId('book')}>
              Book the band
            </button>
          </div>

          <GroovePlayer />
        </div>
      </div>

      {next ? (
        <div className="hero__next">
          <span className="hero__next-label">Next show</span>
          <span className="hero__next-date">{next.dateLabel}</span>
          <span className="hero__next-venue">
            {next.title} · {next.city}
          </span>
          <div className="countdown" aria-label="Time to the next show">
            <Cell value={countdown.days} label="days" />
            <Cell value={countdown.hours} label="hrs" />
            <Cell value={countdown.minutes} label="min" />
            <Cell value={countdown.seconds} label="sec" />
          </div>
        </div>
      ) : null}

      <button className="hero__scroll" onClick={() => scrollToId('shows')} aria-label="Scroll to shows">
        <span />
      </button>
    </section>
  );
}

function Cell({ value, label }: { value: number; label: string }) {
  return (
    <div className="countdown__cell">
      <strong>{pad(value)}</strong>
      <span>{label}</span>
    </div>
  );
}

function SplitWord({ text, className }: { text: string; className: string }) {
  return (
    <span className={className}>
      {text.split('').map((ch, i) => (
        <span className="hero__char" style={{ animationDelay: `${120 + i * 38}ms` }} key={`${ch}-${i}`}>
          {ch === ' ' ? '\u00A0' : ch}
        </span>
      ))}
    </span>
  );
}

function GroovePlayer() {
  const engineRef = useRef<ReturnType<typeof createGroove> | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const bars = useMemo(() => Array.from({ length: 22 }, (_, i) => 0.3 + Math.abs(Math.sin(i * 0.9)) * 0.7), []);

  useEffect(() => () => engineRef.current?.stop(), []);

  const toggle = () => {
    if (!engineRef.current) engineRef.current = createGroove();
    if (playing) engineRef.current.stop();
    else engineRef.current.start();
    setPlaying(!playing);
  };

  const toggleMute = () => {
    setMuted(!muted);
    engineRef.current?.setMuted(!muted);
  };

  return (
    <div className={`groove ${playing ? 'is-playing' : ''}`}>
      <button className="groove__play" onClick={toggle} aria-label={playing ? 'Stop the one-drop' : 'Play the one-drop groove'}>
        {playing ? (
          <svg viewBox="0 0 16 16" width="13" height="13"><rect x="3" y="3" width="3.4" height="10" rx="1" fill="currentColor" /><rect x="9.6" y="3" width="3.4" height="10" rx="1" fill="currentColor" /></svg>
        ) : (
          <svg viewBox="0 0 16 16" width="13" height="13"><path d="M4 2.8v10.4L13 8 4 2.8Z" fill="currentColor" /></svg>
        )}
      </button>
      <div className="groove__meta">
        <span className="groove__title">One Drop</span>
        <span className="groove__sub">live from the browser · 76 bpm · click-free</span>
      </div>
      <div className="groove__wave" aria-hidden="true">
        {bars.map((h, i) => (
          <i key={i} style={{ height: `${h * 100}%`, animationDelay: `${i * 70}ms` }} />
        ))}
      </div>
      <button className="groove__mute" onClick={toggleMute} aria-label={muted ? 'Unmute' : 'Mute'}>
        {muted ? (
          <svg viewBox="0 0 16 16" width="15" height="15"><path d="M2 6h2.5L8 3v10L4.5 10H2V6Z" fill="currentColor" /><path d="m10.5 6 3 4M13.5 6l-3 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
        ) : (
          <svg viewBox="0 0 16 16" width="15" height="15"><path d="M2 6h2.5L8 3v10L4.5 10H2V6Z" fill="currentColor" /><path d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.5 3.6a6 6 0 0 1 0 8.8" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" /></svg>
        )}
      </button>
    </div>
  );
}
