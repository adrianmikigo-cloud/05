import { FormEvent, useMemo, useState } from 'react';
import { BAND, FAQ, OFFER } from '../data';
import { Reveal, SectionHead } from './Reveal';

const EVENT_TYPES = ['Private party', 'Wedding', 'Festival', 'Club / venue', 'Corporate', 'Backing band', 'Other'];

export function Booking() {
  const [type, setType] = useState(EVENT_TYPES[0]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [date, setDate] = useState('');
  const [place, setPlace] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [faqOpen, setFaqOpen] = useState<number | null>(0);

  const mailto = useMemo(() => {
    const subject = `Booking enquiry — ${type}${place ? ` in ${place}` : ''}`;
    const body = [
      `Hi One Love Orchestra,`,
      '',
      `I'd love to talk about ${type.toLowerCase()}${date ? ` on ${date}` : ''}${place ? ` in ${place}` : ''}.`,
      '',
      message,
      '',
      `— ${name}${email ? ` (${email})` : ''}`,
    ].join('\n');
    return `mailto:${BAND.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [type, date, place, message, name, email]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || !message.trim()) {
      setError('Add your name, a valid email and a few words about the event.');
      return;
    }
    setError('');
    setSent(true);
  };

  return (
    <section className="book section" id="book">
      <div className="wrap">
        <SectionHead
          index="06"
          kicker="Booking & enquiries"
          title={
            <>
              Bring the <em>one love</em> to your stage
            </>
          }
          lead="Weddings, private parties, festivals, club nights and artist backing — the band is based in London and travels across the UK and Europe."
        />

        <div className="book__grid">
          <Reveal className="book__offer">
            <ul>
              {OFFER.map((item) => (
                <li key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </li>
              ))}
            </ul>

            <div className="book__contact">
              <a href={`mailto:${BAND.email}`}>
                <span className="book__contact-label">Email</span>
                <strong>{BAND.email}</strong>
              </a>
              <a href={`tel:${BAND.phoneHref}`}>
                <span className="book__contact-label">Phone</span>
                <strong>{BAND.phone}</strong>
              </a>
            </div>

            <div className="faq">
              <h3 className="faq__title">Good to know</h3>
              {FAQ.map((item, index) => (
                <div key={item.q} className={`faq__item ${faqOpen === index ? 'is-open' : ''}`}>
                  <button onClick={() => setFaqOpen(faqOpen === index ? null : index)} aria-expanded={faqOpen === index}>
                    {item.q}
                    <span aria-hidden="true">{faqOpen === index ? '−' : '+'}</span>
                  </button>
                  <div className="faq__a">
                    <p>{item.a}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal className="book__form-wrap" delay={100}>
            {sent ? (
              <div className="book__sent" role="status">
                <span className="book__sent-icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-9.7-9.2C.7 8.2 2.6 4.5 6 3.7c2.2-.5 4.4.6 5.4 2.5l.6 1.2.6-1.2c1-1.9 3.2-3 5.4-2.5 3.4.8 5.3 4.5 3.7 8.1C19.5 16.4 12 21 12 21Z" /></svg>
                </span>
                <h3>Yes I — let’s make it happen</h3>
                <p>
                  Your enquiry is ready. Open it in your email app, or copy it and send it to{' '}
                  <a href={`mailto:${BAND.email}`}>{BAND.email}</a>. We normally reply within a couple of
                  days.
                </p>
                <div className="book__sent-actions">
                  <a className="btn btn--solid" href={mailto}>
                    Open email app
                  </a>
                  <button
                    className="btn btn--ghost"
                    onClick={() => {
                      void navigator.clipboard?.writeText(
                        `To: ${BAND.email}\nSubject: Booking enquiry — ${type}\n\n${message}\n\n— ${name} (${email})`,
                      );
                    }}
                  >
                    Copy details
                  </button>
                  <button className="link-arrow" onClick={() => setSent(false)}>
                    Edit enquiry
                  </button>
                </div>
              </div>
            ) : (
              <form className="book__form" onSubmit={submit} noValidate>
                <div className="book__row">
                  <label>
                    <span>Your name *</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Name" />
                  </label>
                  <label>
                    <span>Email *</span>
                    <input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      type="email"
                      autoComplete="email"
                      placeholder="you@email.com"
                    />
                  </label>
                </div>
                <div className="book__row">
                  <label>
                    <span>Event type</span>
                    <select value={type} onChange={(e) => setType(e.target.value)}>
                      {EVENT_TYPES.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Date</span>
                    <input value={date} onChange={(e) => setDate(e.target.value)} type="date" />
                  </label>
                </div>
                <label>
                  <span>City / venue</span>
                  <input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Where is the party?" />
                </label>
                <label>
                  <span>Tell us about it *</span>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={4}
                    placeholder="Crowd size, timings, the vibe you're after…"
                  />
                </label>
                {error ? <p className="book__error">{error}</p> : null}
                <button className="btn btn--solid book__submit" type="submit">
                  Prepare enquiry
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 3.5 13 8l-4.5 4.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
                <p className="book__fine">
                  This form does not store anything. It prepares an email for you to send — no account, no
                  tracking.
                </p>
              </form>
            )}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
