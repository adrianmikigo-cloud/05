import { useMemo, useState } from 'react';
import { SETLIST } from '../data';
import { Reveal, SectionHead } from './Reveal';
import { ArrowUpRight } from './Separator';

export function Songs() {
  const [query, setQuery] = useState('');
  const years = useMemo(() => SETLIST.map((s) => Number(s.era)).filter((n) => Number.isFinite(n)), []);
  const min = Math.min(...years);
  const max = Math.max(...years);

  const filtered = SETLIST.filter((song) => song.title.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <section className="songs section" id="songs">
      <div className="wrap">
        <SectionHead
          index="02"
          kicker="The songbook"
          title={
            <>
              Songs that <em>move</em>
            </>
          }
          lead={`${SETLIST.length}+ anthems in the book — from ska-era “Simmer Down” to “Redemption Song”. Tap a title to search it on YouTube.`}
        />

        <div className="songs__bar">
          <label className="songs__search">
            <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
              <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" fill="none" />
              <path d="m11 11 3.2 3.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a song…"
              aria-label="Filter songs"
            />
            {query ? (
              <button onClick={() => setQuery('')} aria-label="Clear search">
                ×
              </button>
            ) : null}
          </label>
          <span className="songs__count">
            {filtered.length} / {SETLIST.length}
          </span>
        </div>

        <ol className="songs__list">
          {filtered.map((song, index) => (
            <Reveal as="li" key={song.title} delay={Math.min(index * 35, 320)} className="song">
              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`Bob Marley ${song.title}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <span className="song__no">{String(index + 1).padStart(2, '0')}</span>
                <span className="song__title">{song.title}</span>
                <span className="song__era">
                  {song.era}
                  <span className="song__year-dot" />
                </span>
                <span className="song__go" aria-hidden="true"><ArrowUpRight /></span>
              </a>
            </Reveal>
          ))}
        </ol>
        {filtered.length === 0 ? <p className="songs__none">No song matches “{query}”. It might still make the set.</p> : null}

        <Reveal className="songs__eras" delay={100}>
          <div className="eras">
            <span className="eras__label">Repertoire span</span>
            <div className="eras__bar">
              <span className="eras__fill" />
              <span className="eras__start">{min}</span>
              <span className="eras__end">{max}</span>
            </div>
          </div>
          <p className="songs__note">
            Sets are built for the room — deep roots for the heads, the big singalongs for everybody. Need a
            specific song? Ask.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
