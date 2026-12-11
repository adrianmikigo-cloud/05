// All band content lives here. Facts come from oneloveorchestra.com
// (home, about, gallery, contact), the band's YouTube channel, Bandsintown and
// Ticketmaster. Dates marked "source" are external event listings.

export const BAND = {
  name: 'One Love Orchestra',
  tagline: 'Bob Marley & The Wailers Tribute',
  claim: 'One band. One love. Pure roots reggae.',
  founded: 2010,
  city: 'London',
  country: 'United Kingdom',
  email: 'soundflower@hotmail.co.uk',
  phone: '+44 757 058 9781',
  phoneHref: '+447570589781',
  youtube: 'https://www.youtube.com/@oneloveorchestra265',
  youtubeEmbed: 'https://www.youtube-nocookie.com/embed/',
  site: 'https://www.oneloveorchestra.com/',
  bandsintown: 'https://www.bandsintown.com/a/7262799-one-love-orchestra',
  instagram: 'https://www.instagram.com/', // TODO: replace with the band's profile when known
  facebook: 'https://www.facebook.com/', // TODO: replace with the band's page when known
  setlength: '2 × 45 min or 1 × 90 min',
};

export type Show = {
  date: string; // ISO
  dateLabel: string;
  weekday: string;
  title: string;
  venue: string;
  city: string;
  country: string;
  lineup?: string;
  tickets?: string;
  note?: string;
  source?: string;
  sourceUrl?: string;
};

export const UPCOMING: Show[] = [
  {
    date: '2027-06-26',
    dateLabel: '26 JUN 2027',
    weekday: 'SAT',
    title: 'Rum & Reggae Fest',
    venue: 'Colwick Park',
    city: 'Nottingham',
    country: 'UK',
    lineup: 'Julian Marley · Goldie · Mungo’s Hi Fi · DJ Hype · Reggae Roast · David Rodigan & more',
    tickets: 'https://www.bandsintown.com/e/1041120173-one-love-orchestra-at-colwick-park',
    note: 'Two stages, rum, Jamaican food and big vibes.',
    source: 'Bandsintown',
    sourceUrl: 'https://www.bandsintown.com/a/7262799-one-love-orchestra',
  },
];

export const RECENT: Show[] = [
  {
    date: '2026-11-07',
    dateLabel: '07 NOV 2026',
    weekday: 'SAT',
    title: 'Tanni Browne & One Love Orchestra',
    venue: 'Soul Mama',
    city: 'Stratford, London',
    country: 'UK',
    source: 'Ticketmaster',
    sourceUrl: 'https://events.extrachill.com/events/tanni-browne-one-love-orchestra',
  },
  {
    date: '2026-08-16',
    dateLabel: '16 AUG 2026',
    weekday: 'SUN',
    title: 'Tanni Browne & One Love Orchestra',
    venue: 'Soul Mama Islington',
    city: 'London',
    country: 'UK',
    source: 'Ticketmaster',
    sourceUrl: 'https://www.ticketmaster.com.mx/browse/reggae-catid-825/conciertos-rid-10001/guadalajara-dma-804?page=15',
  },
  {
    date: '2026-07-18',
    dateLabel: '18 JUL 2026',
    weekday: 'SAT',
    title: 'Rum & Reggae',
    venue: 'The Prospect Building',
    city: 'Bristol',
    country: 'UK',
    lineup: 'General Levy · David Rodigan · The Skints · Don Letts & more',
    source: 'See Tickets',
    sourceUrl: 'https://www.seetickets.com/town/bristol/list/5/70',
  },
  {
    date: '2026-07-25',
    dateLabel: '25 JUL 2026',
    weekday: 'SAT',
    title: 'One Love Orchestra',
    venue: 'Project House',
    city: 'Leeds',
    country: 'UK',
    lineup: 'David Rodigan · Reggae Roast · Janet Kay · Don Letts',
    source: 'Bandsintown',
    sourceUrl: 'https://www.bandsintown.com/e/1037147080-one-love-orchestra-at-project-house',
  },
];

export const SETLIST: { title: string; artist?: string; era: string }[] = [
  { title: 'One Love / People Get Ready', era: '1977' },
  { title: 'Get Up, Stand Up', era: '1973' },
  { title: 'Three Little Birds', era: '1977' },
  { title: 'Is This Love', era: '1978' },
  { title: 'Could You Be Loved', era: '1980' },
  { title: 'No Woman, No Cry', era: '1974' },
  { title: 'Redemption Song', era: '1980' },
  { title: 'Buffalo Soldier', era: '1983' },
  { title: 'Jamming', era: '1977' },
  { title: 'Waiting in Vain', era: '1977' },
  { title: 'Exodus', era: '1977' },
  { title: 'Stir It Up', era: '1973' },
  { title: 'I Shot the Sheriff', era: '1973' },
  { title: 'Lively Up Yourself', era: '1974' },
  { title: 'Simmer Down', era: '1964' },
  { title: 'Positive Vibration', era: '1976' },
  { title: 'Roots, Rock, Reggae', era: '1976' },
  { title: 'Punky Reggae Party', era: '1977' },
  { title: 'The Heathen', era: '1964' },
  { title: 'Sun Is Shining', era: '1971' },
  { title: 'One Drop', era: '1978' },
  { title: 'Natural Mystic', era: '1975' },
  { title: 'Soul Rebel', era: '1970' },
  { title: 'Small Axe', era: '1973' },
  { title: 'Turn Your Lights Down Low', era: '1977' },
  { title: 'Mr. Brown', era: '1970' },
];

export type Member = { name: string; role: string; initials: string; accent?: boolean };

export const MEMBERS: Member[] = [
  { name: 'Marcin Bobkowski', role: 'Founder · Musical Director · Lead Guitar', initials: 'MB', accent: true },
  { name: 'Oli Greety', role: 'Lead Vocals · Guitar', initials: 'OG' },
  { name: 'Tanni Browne', role: 'Lead Vocals', initials: 'TB', accent: true },
  { name: 'Errol Dunn', role: 'Bass', initials: 'ED' },
  { name: 'Gabbi Dan Souljah', role: 'Drums', initials: 'GD' },
  { name: 'Anders Grys', role: 'Keys', initials: 'AG' },
  { name: 'Roberto Vianello', role: 'Keys', initials: 'RV' },
  { name: 'Nana Genesis', role: 'Backing Vocals', initials: 'NG' },
  { name: 'Mitsy June', role: 'Backing Vocals', initials: 'MJ' },
  { name: 'Audrey Litchmore', role: 'Backing Vocals', initials: 'AL' },
  { name: 'Gareth John', role: 'Trumpet', initials: 'GJ' },
  { name: 'Richard Harding', role: 'Saxophone', initials: 'RH' },
];

export const GUESTS = [
  'Tanni Browne',
  'Cuttie Williams',
  'Donna Hinds',
  'Winstone Reedy',
  'Gidon',
];

export const LEGENDS = [
  'The Wailers',
  'Max Romeo',
  'Johnny Osbourne',
  'Lee “Scratch” Perry',
  'Junior Marvin',
  'UB40',
];

export type Video = { id: string; title: string; artist: string; song: string };

export const VIDEOS: Video[] = [
  { id: '7obIZLcaG8Y', title: 'Get Up, Stand Up', artist: 'Tanni Browne', song: 'Get Up, Stand Up' },
  { id: 's2YvLG1Ef94', title: 'Waiting in Vain', artist: 'Cuttie Williams', song: 'Waiting in Vain' },
  { id: 'm0p0vxG1hsU', title: 'Positive Vibration', artist: 'Tanni Browne', song: 'Positive Vibration' },
  { id: 'pbnRQ7w_hco', title: 'The Heathen', artist: 'Tanni Browne', song: 'The Heathen' },
  { id: 'p4ondKb_iEo', title: 'Could You Be Loved', artist: 'Donna Hinds', song: 'Could You Be Loved' },
  { id: 'cDQH8vIsMAA', title: 'Roots, Rock, Reggae', artist: 'Gidon', song: 'Roots, Rock, Reggae' },
  { id: 'h_k-1ivKNJU', title: 'Simmer Down', artist: 'Winstone Reedy', song: 'Simmer Down' },
  { id: 'SB1GdUiUbAg', title: 'Punky Reggae Party', artist: 'Gidon', song: 'Punky Reggae Party' },
  { id: '2V9IAailCyQ', title: 'Cuttie Williams & One Love Orchestra', artist: 'Cuttie Williams', song: 'Live' },
];

export const OFFER = [
  { title: 'Full 11-piece', text: 'Lead vocal, three backing vocals, guitar, bass, drums, two keyboards and two brass.' },
  { title: '9-piece', text: 'The same power without the brass section — tighter stages, same energy.' },
  { title: 'Sets', text: 'Two 45-minute sets or one 90-minute set, built around the Marley songbook.' },
  { title: 'Backing band', text: 'Backing band for reggae artists and festival lineups across the UK and Europe.' },
];

export const GALLERY: { src: string; alt: string; span?: string; credit?: string }[] = [
  { src: 'media/live-01.jpg', alt: 'One Love Orchestra vocalists live', span: 'tall', credit: 'One Love Orchestra' },
  { src: 'media/live-02.jpg', alt: 'One Love Orchestra on stage with green and gold lights', credit: 'One Love Orchestra' },
  { src: 'media/live-03.jpg', alt: 'One Love Orchestra live at a club', credit: 'One Love Orchestra' },
  { src: 'media/stage.jpg', alt: 'Guitar, amp and vinyl waiting backstage' },
  { src: 'media/hero.jpg', alt: 'Festival crowd at a One Love Orchestra show', span: 'wide' },
  { src: 'media/texture-vibe.jpg', alt: 'Guitar and amp close-up on stage', span: 'wide' },
  { src: 'media/texture-vinyl.jpg', alt: 'Spinning vinyl on a turntable' },
];

// Editorial "press desk" quotes — the band's own words plus verified booking
// reviews from FixTheMusic (September 2025 / May 2026).
export const PRESS = [
  {
    quote:
      'The vibe, the atmosphere, the talented band will have you bopping all night. I can highly recommend — the ultimate experience.',
    who: 'Philly Ava',
    meta: 'Verified booking · London',
  },
  {
    quote:
      'The band were super professional and charmed the audience right from the first song. The partygoers wanted it to go on all night.',
    who: 'Stephen Hotz',
    meta: '50th birthday · London',
  },
  {
    quote:
      'The nicest people ever bring love and the true Marley vibe through music and talent. Best night that we have had.',
    who: 'Michelle Parkinson',
    meta: 'Verified booking · London',
  },
];

// External listings shown in the "find us at" strip. Venue links point at the
// ticketing listing that was used as the source.
export const VENUES = [
  { name: 'Soul Mama', city: 'London', note: 'Marley nights with Tanni Browne' },
  { name: 'Rum & Reggae', city: 'Nottingham · Bristol · Leeds', note: 'Festival stages' },
  { name: 'Project House', city: 'Leeds', note: 'Reggae all-dayer' },
  { name: 'The Prospect Building', city: 'Bristol', note: 'Rum & Reggae' },
];

export const TIMELINE = [
  { year: '2010', text: 'Founded in London by Marcin Bobkowski — musical director and lead guitarist.' },
  { year: '2013+', text: 'From tribute band to backing band: working with reggae artists across the UK and Europe.' },
  { year: 'Live', text: 'Shared stages and studio time with The Wailers, Max Romeo, Lee “Scratch” Perry, Junior Marvin and UB40.' },
  { year: 'Now', text: 'A multi-instrumental collective — 11 pieces, four voices, two horns, one heartbeat.' },
];

export const FAQ = [
  {
    q: 'Where is the band based?',
    a: 'London, United Kingdom. Since 2010 the band has played across the UK and Europe.',
  },
  {
    q: 'How big is the band?',
    a: 'Full formation is an 11-piece band: lead vocal, three backing vocals, guitar, bass, drums, two keyboards and two brass. A 9-piece version without brass is available.',
  },
  {
    q: 'What happens at a show?',
    a: 'Two 45-minute sets or one 90-minute set — the Marley songbook from Simmer Down to Redemption Song, performed with the original roots reggae energy.',
  },
  {
    q: 'Can they back an artist or play a festival?',
    a: 'Yes. One Love Orchestra is a backing band for reggae artists and has played festival stages including Rum & Reggae (Nottingham, Bristol, Leeds).',
  },
];
