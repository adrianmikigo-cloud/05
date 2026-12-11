import { useState } from 'react';
import { GUESTS, LEGENDS, MEMBERS, TIMELINE } from '../data';
import { Reveal, SectionHead } from './Reveal';
import { Heart } from './Separator';

export function Band() {
  const [active, setActive] = useState<string | null>(null);
  return (
    <section className="band section" id="band">
      <div className="band__glow" aria-hidden="true" />
      <div className="wrap">
        <div className="band__grid">
          <div className="band__story">
            <SectionHead
              index="03"
              kicker="London · since 2010"
              title={
                <>
                  One crew, <em>one heartbeat</em>
                </>
              }
              lead="Based in London, One Love Orchestra is a multi-instrumental tribute band specialising in the music of Bob Marley & The Wailers — and a backing band for reggae artists across the UK and Europe."
            />
            <Reveal delay={60}>
              <p className="band__body">
                Founded by <strong>Marcin Bobkowski</strong> — musical director and lead guitarist — the band
                is made of the greatest reggae musicians from the London scene. A look that showcases
                diversity, a sound that echoes unifying cultures: an electric yet spiritual vibe that
                propels the listener to dance.
              </p>
            </Reveal>
            <Reveal delay={120} className="band__legends">
              <span className="band__label">Shared stages with</span>
              <ul>
                {LEGENDS.map((legend) => (
                  <li key={legend}>{legend}</li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={160} className="band__guests">
              <span className="band__label">Guest vocalists</span>
              <ul>
                {GUESTS.map((guest) => (
                  <li key={guest}>{guest}</li>
                ))}
              </ul>
            </Reveal>
          </div>

          <Reveal className="band__visual" delay={80}>
            <figure>
              <img src="media/live-01.jpg" alt="One Love Orchestra vocalists on stage" loading="lazy" />
              <figcaption>
                <span>Live at the club</span>
                <span>4 voices / 2 horns / 1 drop</span>
              </figcaption>
            </figure>
            <figure className="band__visual-small">
              <img src="media/stage-portrait.jpg" alt="Guitar and amp on stage" loading="lazy" />
            </figure>
            <div className="band__stamp" aria-hidden="true">
              <svg viewBox="0 0 120 120">
                <defs>
                  <path id="circlePath" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
                </defs>
                <text>
                  <textPath href="#circlePath">ONE LOVE ORCHESTRA • LONDON • EST. 2010 •</textPath>
                </text>
                <circle cx="60" cy="60" r="27" fill="none" stroke="currentColor" strokeWidth=".8" />
              </svg>
              <span><Heart size={18} /></span>
            </div>
          </Reveal>
        </div>

        <Reveal className="band__timeline" delay={60}>
          <ol>
            {TIMELINE.map((item) => (
              <li key={item.year}>
                <span className="year">{item.year}</span>
                <p>{item.text}</p>
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal className="members__head" delay={40}>
          <h3 className="members__title">
            The players <span>({MEMBERS.length})</span>
          </h3>
          <p>Hover a name. Tap on mobile.</p>
        </Reveal>

        <ul className="members">
          {MEMBERS.map((member, i) => (
            <Reveal as="li" key={member.name} delay={Math.min(i * 40, 400)}>
              <button
                className={`member ${active === member.name ? 'is-active' : ''} ${member.accent ? 'is-accent' : ''}`}
                onClick={() => setActive(active === member.name ? null : member.name)}
                onMouseEnter={() => setActive(member.name)}
                onMouseLeave={() => setActive(null)}
                aria-pressed={active === member.name}
              >
                <span className="member__initials" aria-hidden="true">
                  {member.initials}
                </span>
                <span className="member__text">
                  <span className="member__name">{member.name}</span>
                  <span className="member__role">{member.role}</span>
                </span>
              </button>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
