import { useState } from 'react';
import { BAND, PRESS, RECENT, Show, UPCOMING, VENUES } from '../data';
import { Reveal, SectionHead } from './Reveal';
import { useCountdown } from '../hooks';
import { ArrowUpRight } from './Separator';

export function Shows() {
  const [past, setPast] = useState(false);
  return (
    <section className="shows section" id="shows">
      <div className="wrap">
        <SectionHead
          index="01"
          kicker="One love on the road"
          title={
            <>
              Live <em>shows</em>
            </>
          }
          lead="Big festival stages and intimate club nights — wherever the reggae family gathers. New dates are confirmed all the time."
        />

        <Reveal className="shows__ticker" delay={40}>
          <Ticker />
        </Reveal>

        <Reveal className="shows__toggle" delay={80}>
          <button className={!past ? 'is-on' : ''} onClick={() => setPast(false)}>
            Upcoming <span>{UPCOMING.length}</span>
          </button>
          <button className={past ? 'is-on' : ''} onClick={() => setPast(true)}>
            2026 played <span>{RECENT.length}</span>
          </button>
        </Reveal>

        <div className="shows__list">
          {(past ? RECENT : UPCOMING).map((show, index) => (
            <ShowRow key={`${show.date}-${show.venue}`} show={show} index={index} past={past} />
          ))}
          {!past && UPCOMING.length === 0 ? (
            <Reveal className="shows__empty">
              <p>New dates coming soon. Want One Love Orchestra at your event?</p>
            </Reveal>
          ) : null}
        </div>

        <Reveal className="shows__foot" delay={120}>
          <p>
            Past shows are listings from {RECENT.map((r) => r.source).filter((v, i, a) => a.indexOf(v) === i).join(' / ')}.
            Always confirm details with the venue before travelling.
          </p>
          <a className="link-arrow" href={BAND.bandsintown} target="_blank" rel="noreferrer">
            Follow on Bandsintown <ArrowUpRight />
          </a>
        </Reveal>

        <div className="shows__bottom">
          <Reveal className="venues" delay={60}>
            <span className="venues__label">Find the band at</span>
            <div className="venues__grid">
              {VENUES.map((venue) => (
                <div key={venue.name} className="venues__item">
                  <strong>{venue.name}</strong>
                  <span>{venue.city}</span>
                  <em>{venue.note}</em>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal className="press" delay={100}>
            <div className="press__head">
              <span className="venues__label">What people say</span>
              <span className="press__stars" aria-label="Five stars">★★★★★</span>
            </div>
            <ul className="press__list">
              {PRESS.map((quote) => (
                <li key={quote.who}>
                  <blockquote>“{quote.quote}”</blockquote>
                  <span className="press__who">
                    <strong>{quote.who}</strong> · {quote.meta}
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Ticker() {
  const next = UPCOMING[0];
  const { days } = useCountdown(next ? `${next.date}T13:00:00+01:00` : new Date().toISOString());
  return (
    <div className="ticker">
      <span className="ticker__pulse" aria-hidden="true" />
      <span className="ticker__text">
        <strong>Next: {next ? next.title : 'To be announced'}</strong>
        {next ? ` · ${next.venue}, ${next.city} · ${next.dateLabel}` : ''}
      </span>
      <span className="ticker__days">{next ? `${days} days to go` : 'New dates soon'}</span>
    </div>
  );
}

function ShowRow({ show, index, past }: { show: Show; index: number; past: boolean }) {
  const [open, setOpen] = useState(false);
  const date = new Date(show.date);
  const day = date.toLocaleDateString('en-GB', { day: '2-digit' });
  const month = date.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase();
  const year = date.getFullYear();

  return (
    <Reveal as="article" delay={index * 70} className={`show ${open ? 'is-open' : ''} ${past ? 'is-past' : ''}`}>
      <button className="show__head" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="show__date">
          <span className="show__day">{day}</span>
          <span className="show__month">{month}</span>
          <span className="show__year">{year}</span>
        </span>
        <span className="show__main">
          <span className="show__title">{show.title}</span>
          <span className="show__meta">
            {show.weekday} · {show.venue} · {show.city}, {show.country}
          </span>
        </span>
        {!past ? <span className="show__badge">Tickets</span> : <span className="show__badge show__badge--past">Played</span>}
        <span className="show__chevron" aria-hidden="true">+</span>
      </button>
      <div className="show__panel">
        <div className="show__panel-inner">
          {show.lineup ? (
            <div className="show__field">
              <span className="show__label">Line-up</span>
              <p>{show.lineup}</p>
            </div>
          ) : null}
          {show.note ? (
            <div className="show__field">
              <span className="show__label">About</span>
              <p>{show.note}</p>
            </div>
          ) : null}
          <div className="show__panel-actions">
            {show.tickets ? (
              <a className="btn btn--solid btn--sm" href={show.tickets} target="_blank" rel="noreferrer">
                Get tickets <ArrowUpRight />
              </a>
            ) : null}
            {show.sourceUrl ? (
              <a className="link-arrow" href={show.sourceUrl} target="_blank" rel="noreferrer">
                Listed on {show.source} <ArrowUpRight />
              </a>
            ) : null}
            <a className="link-arrow" href={`mailto:${BAND.email}?subject=${encodeURIComponent(`One Love Orchestra — ${show.city}`)}`}>
              Enquire about this show
            </a>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
