export const contact = {
  name: 'Stowarzyszenie REKSIO Fight Team Skarszewy',
  phones: [
    { label: 'Przemysław Rekowski', display: '+48 507 730 970', href: 'tel:+48507730970' },
    { label: 'Zapisy · Starogard Gdański', display: '+48 730 133 582', href: 'tel:+48730133582' },
  ],
  email: 'reksiofight@icloud.com',
  instagram: 'https://www.instagram.com/reksio_fight_team/',
  facebook: 'https://www.facebook.com/profile.php?id=100095186708608',
  coachInstagram: 'https://www.instagram.com/przemyslawreksiorekowski/',
  marinaInstagram: 'https://www.instagram.com/maariinaa.maryyy/',
  skarszewyMap: 'https://www.openstreetmap.org/?mlat=54.0675&mlon=18.4470#map=17/54.0675/18.4470',
  starogardMap: 'https://www.openstreetmap.org/search?query=ul.%20Wodna%204%2C%20Starogard%20Gda%C5%84ski',
} as const;

export const coaches = [
  {
    name: 'Przemysław Rekowski',
    nickname: 'REKSIO',
    role: 'Założyciel · trener główny',
    image: 'reksio-profil.png',
    imageAlt: 'Przemysław „Reksio” Rekowski',
    imageClass: 'coach-image--reksio',
    wins: ['18× Mistrz Polski', 'Brązowy medal MŚ', 'GROMDA 9 & 12', 'Fight Mode 2'],
    bio: 'Reprezentant Kadry Narodowej PZKb, zwycięzca GROMDA 9 i 12 oraz Fight Mode 2. Wyróżniony w plebiscycie Trener Roku 2025.',
    instagram: contact.coachInstagram,
  },
  {
    name: 'Marina Marzena Soczek',
    nickname: 'MARINA',
    role: 'Kettlebell · fitness · motoryka',
    image: 'trenerzy-reksio-marina.jpg',
    imageAlt: 'Marina Marzena Soczek podczas treningu REKSIO Fight Team',
    imageClass: 'coach-image--marina',
    wins: ['Licencjonowana instruktorka', 'Sędzia Giriewoj Sport', 'Kettlebell & fitness', 'Trening motoryczny'],
    bio: 'Prowadzi sekcje Kettlebell, BUP, Full Body Workout i Zdrowy Kręgosłup oraz rozwój motoryczny dzieci i młodzieży.',
    instagram: contact.marinaInstagram,
  },
] as const;

export const programs = [
  {
    id: 'kickboxing',
    number: '01',
    name: 'Kickboxing',
    qualifier: 'PZKb · REKREACJA & KADRA',
    image: 'galeria-mistrzostwa.jpg',
    imageAlt: 'Zawodnicy REKSIO Fight Team podczas Mistrzostw Polski Low Kick',
    copy: 'Trening stójkowy od pierwszych kombinacji po przygotowanie turniejowe. Pracujemy nad dynamiką, timingiem i pewnością w ringu.',
    details: ['Light Contact', 'Kick Light', 'Low Kick', 'Full Contact'],
  },
  {
    id: 'boxing',
    number: '02',
    name: 'Boks',
    qualifier: 'TECHNIKA · TARCZE · RING',
    image: 'reksio-akcja-ring.jpg',
    imageAlt: 'Przemysław Rekowski w walce bokserskiej w ringu',
    copy: 'Praca nóg, szczelna garda i kombinacje na tarczach. Trening dopasowany do poziomu — od spokojnej nauki podstaw po zadaniowe sparingi.',
    details: ['Podstawy i technika', 'Praca na tarczach', 'Kombinacje', 'Sparingi zadaniowe'],
  },
  {
    id: 'fitness',
    number: '03',
    name: 'Kettlebell & fitness',
    qualifier: 'SIŁA · KONDYCJA · MOBILNOŚĆ',
    image: 'druzyna-worki.jpg',
    imageAlt: 'Marina Soczek i zawodnicy w sali REKSIO Fight Team',
    copy: 'Wszechstronna praca z odważnikami i treningiem funkcjonalnym. Do wyboru między innymi BUP, Full Body Workout i Zdrowy Kręgosłup.',
    details: ['Kettlebell', 'BUP', 'Full Body Workout', 'Zdrowy Kręgosłup'],
  },
  {
    id: 'youth',
    number: '04',
    name: 'Dzieci & młodzież',
    qualifier: 'RUCH · KOORDYNACJA · PEWNOŚĆ',
    image: 'galeria-dzieci.jpg',
    imageAlt: 'Młodzi zawodnicy ćwiczą technikę pod okiem trenerów',
    copy: 'Trening ogólnorozwojowy z elementami boksu i kickboxingu. Dobra przestrzeń, by budować koordynację, dyscyplinę i sportowe relacje.',
    details: ['Dzieci i kadeci', 'Technika od podstaw', 'Motoryka', 'Nauka współpracy'],
  },
  {
    id: 'personal',
    number: '05',
    name: 'Trening 1 na 1',
    qualifier: 'INDYWIDUALNY PLAN',
    image: 'hero-ring.jpg',
    imageAlt: 'Trening personalny w ringu REKSIO Fight Team',
    copy: 'Praca z Przemysławem Rekowskim lub Mariną Soczek, analiza techniki i plan dopasowany do Twojego celu. Termin ustalany indywidualnie.',
    details: ['Analiza techniki', 'Plan pod cel', 'Elastyczny termin', 'Konsultacje'],
  },
] as const;

export const filters = [
  { id: 'all', label: 'Wszystkie' },
  { id: 'kickboxing', label: 'Kickboxing' },
  { id: 'boxing', label: 'Boks' },
  { id: 'fitness', label: 'Kettlebell & fitness' },
  { id: 'youth', label: 'Dzieci & młodzież' },
  { id: 'personal', label: 'Personalne 1:1' },
] as const;

export const trainingDays = [
  {
    day: 'Poniedziałek',
    code: 'PN',
    location: 'Skarszewy · Skarszewskie Centrum Sportu',
    sessions: [
      { time: '17:00', end: '18:15', category: 'youth', group: 'Dzieci / kadeci', name: 'Kickboxing Kids & Kadet' },
      { time: '18:30', end: '20:00', category: 'kickboxing', group: 'Kickboxing', name: 'Grupa open' },
      { time: '20:00', end: '21:15', category: 'boxing', group: 'Boks', name: 'Technika i tarcze' },
    ],
  },
  {
    day: 'Wtorek',
    code: 'WT',
    location: 'Starogard Gdański / Skarszewy',
    sessions: [
      { time: '09:00', end: '15:00', category: 'personal', group: '1 na 1', name: 'Trening personalny · Przemysław Rekowski' },
      { time: '18:30', end: '19:45', category: 'youth', group: 'Starogard Gdański', name: 'Boks & kickboxing · dzieci i młodzież' },
      { time: '19:45', end: '20:45', category: 'fitness', group: 'Fitness', name: 'Kettlebell & BUP · Marina Soczek' },
    ],
  },
  {
    day: 'Środa',
    code: 'ŚR',
    location: 'Skarszewy · Skarszewskie Centrum Sportu',
    sessions: [
      { time: '17:00', end: '18:15', category: 'youth', group: 'Dzieci / kadeci', name: 'Kickboxing Kids & Kadet' },
      { time: '18:30', end: '20:00', category: 'kickboxing', group: 'Kickboxing', name: 'Kick Light / Low Kick · grupa PZKb' },
      { time: '20:00', end: '21:15', category: 'boxing', group: 'Boks', name: 'Kombinacje i praca w ringu' },
    ],
  },
  {
    day: 'Czwartek',
    code: 'CZ',
    location: 'Starogard Gdański / Skarszewy',
    sessions: [
      { time: '09:00', end: '15:00', category: 'personal', group: '1 na 1', name: 'Tarcze / motoryka · trening personalny' },
      { time: '18:30', end: '19:45', category: 'youth', group: 'Starogard Gdański', name: 'Boks & kickboxing · dzieci i młodzież' },
      { time: '19:45', end: '20:45', category: 'fitness', group: 'Fitness', name: 'Full Body Workout & Zdrowy Kręgosłup' },
    ],
  },
  {
    day: 'Piątek',
    code: 'PT',
    location: 'Skarszewy · Skarszewskie Centrum Sportu',
    sessions: [
      { time: '17:00', end: '18:15', category: 'youth', group: 'Młodzież', name: 'Technika i motoryka kadetów' },
      { time: '18:30', end: '20:00', category: 'kickboxing', group: 'Kickboxing', name: 'Sparingi zadaniowe · boks & kickboxing' },
      { time: '20:00', end: '21:00', category: 'fitness', group: 'Kettlebell', name: 'Siła i kondycja' },
    ],
  },
  {
    day: 'Sobota',
    code: 'SO',
    location: 'Skarszewy · sala ringowa',
    sessions: [
      { time: '10:00', end: '11:30', category: 'boxing', group: 'Sparingi', name: 'Otwarta mata · sparingi międzyklubowe' },
      { time: '12:00', end: '14:00', category: 'personal', group: '1 na 1', name: 'Konsultacje / wyjazdy PZKb' },
    ],
  },
] as const;

export const gallery = [
  { image: 'hero-team.jpg', alt: 'Drużyna REKSIO Fight Team wraz z trenerami na macie', label: 'Jedna drużyna', kind: 'TEAM' },
  { image: 'hero-ring.jpg', alt: 'Przemysław „Reksio” Rekowski w ringu', label: 'Fight night', kind: 'RING' },
  { image: 'galeria-mistrzostwa.jpg', alt: 'REKSIO Fight Team na Mistrzostwach Polski Low Kick', label: 'PZKb · Mistrzostwa Polski', kind: 'TURNIEJ' },
  { image: 'galeria-dzieci.jpg', alt: 'Trening dziecięcej sekcji boksu i kickboxingu', label: 'Młodzi na macie', kind: 'KIDS' },
  { image: 'galeria-gromda-win.jpg', alt: 'Przemysław Rekowski po zwycięskiej walce', label: 'Zwycięski wieczór', kind: 'GROMDA' },
  { image: 'galeria-puchary-dfn.jpg', alt: 'Puchary i medale zawodników podczas turnieju DFN', label: 'Puchar DFN', kind: 'MEDALE' },
  { image: 'galeria-druzyna.jpg', alt: 'Zespół REKSIO Fight Team po wspólnym treningu', label: 'Po rundzie', kind: 'TEAM' },
  { image: 'hero-gala.jpg', alt: 'Ring przygotowany do wydarzenia sportowego REKSIO Fight Team', label: 'Gala · Skarszewy', kind: 'GALA' },
  { image: 'ring-widok-gora.jpg', alt: 'Widok z góry na ring i trening REKSIO Fight Team', label: 'Widok z narożnika', kind: 'TRAINING' },
] as const;

export const results = [
  { label: '18×', detail: 'Mistrz Polski · Przemysław Rekowski' },
  { label: 'BRĄZ', detail: 'Mistrzostwa Świata w kickboxingu' },
  { label: 'GROMDA', detail: 'Zwycięstwa · edycje 9 i 12' },
  { label: 'PZKb', detail: 'Licencjonowany klub kickboxingu' },
] as const;
