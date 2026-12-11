import { useState } from 'react';
import { BAND, VIDEOS } from '../data';
import { playSting } from '../audio-extra';
import { Reveal, SectionHead } from './Reveal';
import { ArrowUpRight, PlayGlyph } from './Separator';

// i.ytimg.com is not reachable from every network (and ad blockers block it),
// so each thumbnail gets a graceful local fallback.
const FALLBACK_SRC = 'media/live-01.jpg';

export function Videos() {
  const [playing, setPlaying] = useState<string | null>(null);
  const [active, setActive] = useState(VIDEOS[0].id);
  const current = VIDEOS.find((v) => v.id === active)!;

  return (
    <section className="videos section" id="videos">
      <div className="wrap">
        <SectionHead
          index="04"
          kicker="Live from the stage"
          title={
            <>
              Watch the <em>vibe</em>
            </>
          }
          lead="Eleven years of Marley birthday parties, club nights and festival stages — captured on camera."
        />

        <div className="videos__grid">
          <Reveal className="videos__stage">
            <div className="video-frame">
              {playing === current.id ? (
                <iframe
                  src={`${BAND.youtubeEmbed}${current.id}?autoplay=1&rel=0`}
                  title={`${current.title} — ${current.artist} & One Love Orchestra`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <button className="video-frame__poster" onClick={() => setPlaying(current.id)} aria-label={`Play ${current.title}`}>
                  <img
                    src={`https://i.ytimg.com/vi/${current.id}/hqdefault.jpg`}
                    alt=""
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (!img.dataset.fallback) {
                        img.dataset.fallback = '1';
                        img.src = FALLBACK_SRC;
                      }
                    }}
                  />
                  <span className="video-frame__play">
                    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                      <path d="M8 5.5v13L19 12 8 5.5Z" fill="currentColor" />
                    </svg>
                  </span>
                  <span className="video-frame__info">
                    <strong>{current.title}</strong>
                    <span>{current.artist} &amp; One Love Orchestra</span>
                  </span>
                </button>
              )}
            </div>

            <div className="video-list">
              {VIDEOS.map((video, index) => (
                <button
                  key={video.id}
                  className={`video ${active === video.id ? 'is-active' : ''}`}
                  onClick={() => {
                    playSting();
                    setActive(video.id);
                    setPlaying(video.id);
                  }}
                >
                  <span className="video__thumb">
                    <img
                      src={`https://i.ytimg.com/vi/${video.id}/default.jpg`}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (!img.dataset.fallback) {
                          img.dataset.fallback = '1';
                          img.src = FALLBACK_SRC;
                        }
                      }}
                    />
                    <span className="video__no">{String(index + 1).padStart(2, '0')}</span>
                  </span>
                  <span className="video__text">
                    <strong>{video.title}</strong>
                    <span>{video.artist}</span>
                  </span>
                  <span className="video__arrow" aria-hidden="true"><PlayGlyph size={9} /></span>
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        <Reveal className="videos__cta" delay={80}>
          <a className="link-arrow" href={BAND.youtube} target="_blank" rel="noreferrer">
            Full channel on YouTube <ArrowUpRight />
          </a>
        </Reveal>
      </div>
    </section>
  );
}
