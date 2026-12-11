// All band content lives here. Facts come from oneloveorchestra.com
// (home, about, gallery, contact), the band's YouTube channel, Bandsintown and
// Ticketmaster. Dates marked "source" are external event listings.

// Real, unedited live photograph of the band (2592×1728), downloaded from the
// band's own CDN and bundled locally so it always loads instantly.
export const HERO_IMAGE = 'media/hero-real.jpg';
export const HERO_IMAGE_REMOTE =
  'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/e0f4908499554a28a3d1e57385c94902';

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

export const SETLIST: { title: string; era: string }[] = [
  { title: 'One Love / People Get Ready', era: '1977' },
  { title: '400 Years', era: '—' },
  { title: 'Acoustic Medley', era: '—' },
  { title: 'Adam And Eve', era: '—' },
  { title: 'Africa Unite', era: '1979' },
  { title: 'African Herbsman', era: '—' },
  { title: 'All Day All Night', era: '—' },
  { title: 'All In One', era: '—' },
  { title: 'Ambush In The Night', era: '1979' },
  { title: 'Amen', era: '—' },
  { title: 'Baby We\'ve Got A Date (Rock It Baby)', era: '—' },
  { title: 'Babylon System', era: '1979' },
  { title: 'Back Out', era: '—' },
  { title: 'Bad Card', era: '1980' },
  { title: 'Bend Down Low', era: '—' },
  { title: 'Blackman Redemption', era: '—' },
  { title: 'Brain Washing', era: '—' },
  { title: 'Brand New Second Hand', era: '—' },
  { title: 'Buffalo Soldier', era: '1983' },
  { title: 'Burnin\' And Lootin\'', era: '1973' },
  { title: 'Bus Dem Shut (Pyaka)', era: '—' },
  { title: 'Caution', era: '—' },
  { title: 'Chances Are', era: '—' },
  { title: 'Chant Down Babylon', era: '—' },
  { title: 'Cheer Up', era: '—' },
  { title: 'Coming In From The Cold', era: '1980' },
  { title: 'Comma Comma', era: '—' },
  { title: 'Concrete Jungle', era: '1972' },
  { title: 'Could You Be Loved', era: '1980' },
  { title: 'Craven Choke Puppy', era: '—' },
  { title: 'Crazy Baldheads', era: '—' },
  { title: 'Crisis', era: '—' },
  { title: 'Cry To Me', era: '—' },
  { title: 'Dewdrops', era: '—' },
  { title: 'Do It Twice', era: '—' },
  { title: 'Don\'t Rock The Boat', era: '—' },
  { title: 'Donna', era: '—' },
  { title: 'Dreamland', era: '—' },
  { title: 'Duppy Conqueror', era: '1970' },
  { title: 'Easy Skanking', era: '—' },
  { title: 'Exodus', era: '1977' },
  { title: 'Forever Loving Jah', era: '1980' },
  { title: 'Freedom Time', era: '—' },
  { title: 'Fussing And Fighting', era: '—' },
  { title: 'Get Up', era: '—' },
  { title: 'Stand Up', era: '—' },
  { title: 'Give Thanks And Praises', era: '—' },
  { title: 'Gonna Get You', era: '—' },
  { title: 'Guava Jelly', era: '—' },
  { title: 'Guiltiness', era: '—' },
  { title: 'Hallelujah', era: '—' },
  { title: 'Hammer', era: '—' },
  { title: 'High Tide Or Low Tide', era: '—' },
  { title: 'How Many Times', era: '—' },
  { title: 'Hypocrites', era: '—' },
  { title: 'I Am Going Home', era: '—' },
  { title: 'I Can See Clearly', era: '—' },
  { title: 'I Know', era: '—' },
  { title: 'I Know A Place', era: '—' },
  { title: 'I Made A Mistake', era: '—' },
  { title: 'I Shot The Sheriff', era: '1973' },
  { title: 'I\'m Hurting Inside', era: '—' },
  { title: 'Iron Lion Zion', era: '—' },
  { title: 'Is This Love', era: '1978' },
  { title: 'It Hurts To Be Alone', era: '—' },
  { title: 'Jah Live', era: '—' },
  { title: 'Jailhouse', era: '—' },
  { title: 'Jammin', era: '1977' },
  { title: 'Johnny Was', era: '—' },
  { title: 'Judge Not', era: '—' },
  { title: 'Jump Nyabinghi', era: '—' },
  { title: 'Kaya', era: '1971' },
  { title: 'Keep On Moving', era: '1973' },
  { title: 'Kinky Reggae', era: '—' },
  { title: 'Let Him Go', era: '—' },
  { title: 'Lively Up Yourself', era: '1974' },
  { title: 'Love And Affection', era: '—' },
  { title: 'Mellow Mood', era: '—' },
  { title: 'Midnight Ravers', era: '—' },
  { title: 'Misty Morning', era: '—' },
  { title: 'Mr. Brown', era: '—' },
  { title: 'Natty Dread', era: '—' },
  { title: 'Natural Mystic', era: '1975' },
  { title: 'Night Shift', era: '—' },
  { title: 'No More Trouble', era: '1973' },
  { title: 'No Woman No Cry', era: '1974' },
  { title: 'One Drop', era: '1978' },
  { title: 'One Foundation', era: '1965' },
  { title: 'Positive Vibration', era: '1976' },
  { title: 'Punky Reggae Party', era: '1977' },
  { title: 'Put It On', era: '1965' },
  { title: 'Rainbow Country', era: '1974' },
  { title: 'Real Situation', era: '1980' },
  { title: 'Rebel Music (3 O\'Clock Roadblock)', era: '—' },
  { title: 'Redemption Song', era: '1980' },
  { title: 'Revolution', era: '—' },
  { title: 'Ride Natty Ride', era: '—' },
  { title: 'Riding High', era: '—' },
  { title: 'Rock It Baby', era: '—' },
  { title: 'Rocking Steady', era: '1963' },
  { title: 'Running Away', era: '—' },
  { title: 'Satisfy My Soul', era: '—' },
  { title: 'She\'s Gone', era: '—' },
  { title: 'Shock Of Mighty', era: '—' },
  { title: 'Simmer Down', era: '1964' },
  { title: 'Small Axe', era: '1973' },
  { title: 'Smile Jamaica', era: '1976' },
  { title: 'So Jah Seh', era: '1975' },
  { title: 'So Much Things To Say', era: '—' },
  { title: 'So Much Trouble In The World', era: '1979' },
  { title: 'Soul Almighty', era: '—' },
  { title: 'Soul Rebel', era: '1970' },
  { title: 'Soul Shakedown Party', era: '—' },
  { title: 'Stir It Up', era: '1973' },
  { title: 'Stop That Train', era: '1970' },
  { title: 'Sun Is Shining', era: '1971' },
  { title: 'Survival', era: '1979' },
  { title: 'Talkin\' Blues', era: '—' },
  { title: 'Teenager In Love', era: '—' },
  { title: 'Thank You Lord', era: '—' },
  { title: 'The Heathen', era: '1976' },
  { title: 'Them Belly Full (But We Hungry)', era: '—' },
  { title: 'There She Goes', era: '—' },
  { title: 'Three Little Birds', era: '1977' },
  { title: 'Trenchtown Rock', era: '1971' },
  { title: 'Try Me', era: '—' },
  { title: 'Turn Your Lights Down Low', era: '1977' },
  { title: 'Waiting In Vain', era: '1977' },
  { title: 'Wake Up And Live', era: '1979' },
  { title: 'Want More', era: '1976' },
  { title: 'Who The Cap Fit', era: '1976' },
  { title: 'Why Should I', era: '—' },
  { title: 'Work', era: '1979' },
  { title: 'Zion Train', era: '1980' },
  { title: 'Rude Boy', era: '—' },
  { title: 'Slogans', era: '—' },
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

export const GALLERY: { src: string; remote?: string; alt: string; credit?: string }[] = [
  { src: 'media/orig/photo-01.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/702424a953054de796772a286f5cbb0f', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-02.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/b056739900214195a63dc7b74b67e321', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-03.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/d1edce4664f045aba77e30f10a3729ed', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-04.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/f6661ca9477b435fa8bee63abc869258', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-05.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/fca746018a924f25b570ceda7b452f32', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-06.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/d148e00dc6e84391880be92f62448fc9', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-07.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/c3dc884a880647d099411621fa34683e', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-08.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/87b63a6954ac4a8a86bde6813fc819a5', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-09.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/5341b81aca3d4b9489e3366b7fd229a4', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-10.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/acf8a473f93c4120b13f73b55b7d5767', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-11.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/c548adb9961241459b7c9d0b4134e982', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-12.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/6513e881058942ae966775a7e59f0efa', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-13.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/1e0b4b3b5f9d42d3993ec9f7c40fc525', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-14.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/2026b65969584265908f3642bce2f421', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-15.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/03e9ca94211142cd9dc6586496b0384f', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-16.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-1/201/2049201/P8wQqmMX/c734a84582294455b1595bc3d9d0b3bc', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
  { src: 'media/orig/photo-17.jpg', remote: 'https://storage.googleapis.com/production-domaincom-v1-0-0/080/707080/iCSaURXT/9f8169786873498b927c95ef9db10382', alt: 'One Love Orchestra live', credit: 'One Love Orchestra' },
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
  { name: 'Skegness Reggae Fest', city: 'Skegness', note: 'Soundsystem stage' },
  { name: 'Carfax', city: 'Horsham', note: 'Sussex Sounds open-air' },
];

export const TIMELINE = [
  { year: '2010', text: 'Founded in London by Marcin Bobkowski — musical director and lead guitarist.' },
  { year: '2013+', text: 'From tribute band to backing band: working with reggae artists across the UK and Europe.' },
  { year: 'Live', text: 'Shared stages and studio time with The Wailers, Max Romeo, Lee “Scratch” Perry, Junior Marvin and UB40.' },
  { year: 'UK', text: 'Birthday parties, Soundsystem stages and open-air shows — Camden, Horsham, Skegness and beyond.' },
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
