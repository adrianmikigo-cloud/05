// Controls — one list of everything the story listens to.
//
// The Settings drawer renders it, the intro shows the short version, and
// `tests/cinematic-controls.mjs` parses the real `keydown` handler in
// `app.js` to prove that the list has not drifted from the code. Adding a
// shortcut without adding it here fails the test.

// Swipe thresholds live here and are imported by the slider engine, so the
// gesture that is documented is literally the gesture that is implemented.
export const SWIPE = { minPx: 65, slope: 1.2 };

// How a key from `event.key` is spelled on screen. Anything not listed is
// shown as-is, so a new shortcut is documented the moment it is added.
export const KEY_ALIASES = {
  ' ': 'Spacja',
  ArrowRight: '→',
  ArrowLeft: '←',
  Backspace: '⌫',
  Escape: 'Esc',
  Enter: 'Enter',
  Tab: 'Tab',
  p: 'P',
  P: 'P',
  m: 'M',
  M: 'M',
  a: 'A',
  A: 'A',
  k: 'K',
  K: 'K',
  d: 'D',
  D: 'D',
};

export function aliasKey(key) {
  return KEY_ALIASES[key] || key;
}

export const CONTROL_GROUPS = [
  {
    key: 'story',
    title: 'Czytanie sceny',
    rows: [
      { keys: ['ArrowRight', ' '], label: 'Dalej — dokańcza linię, potem przechodzi do następnej sceny' },
      { keys: ['ArrowLeft', 'Backspace'], label: 'Wróć do poprzedniej sceny' },
      { keys: ['klik w tekst'], label: 'Dokańcza wyświetlane zdanie' },
    ],
  },
  {
    key: 'touch',
    title: 'Dotyk',
    rows: [
      { keys: ['przesuń w bok'], label: `Poziome przesunięcie od ${SWIPE.minPx} px — w lewo dalej, w prawo wstecz` },
      { keys: ['dotknij tekst'], label: 'Dokańcza zdanie bez czekania na animację' },
    ],
  },
  {
    key: 'panels',
    title: 'Panele',
    rows: [
      { keys: ['M'], label: 'Dziennik misji' },
      { keys: ['A'], label: 'Atlas ulicy' },
      { keys: ['K'], label: 'Kodeks sprawy' },
      { keys: ['D'], label: 'Tryb reżysera — podgląd dowolnej sceny bez zapisu' },
      { keys: ['P'], label: 'Pauza' },
      { keys: ['Escape'], label: 'Zamyka panel, zwiastun lub pauzę' },
      { keys: ['Tab'], label: 'Fokus krąży wewnątrz otwartego panelu' },
    ],
  },
  {
    key: 'film',
    title: 'Karta rozdziału i zwiastun',
    rows: [
      { keys: [' ', 'Enter', 'ArrowRight', 'Escape'], label: 'Pomija kartę rozdziału' },
      { keys: ['ArrowRight', ' '], label: 'Zwiastun: następny kadr' },
      { keys: ['P'], label: 'Zwiastun: pauza' },
    ],
  },
];

// Every key the interface promises to handle, in display form.
export function documentedKeys() {
  const keys = new Set();
  for (const group of CONTROL_GROUPS) {
    for (const row of group.rows) {
      for (const key of row.keys) {
        if (KEY_ALIASES[key]) keys.add(KEY_ALIASES[key]);
        else if (Object.values(KEY_ALIASES).includes(key)) keys.add(key);
      }
    }
  }
  return [...keys].sort();
}

// The one line on the first screen — enough to start without opening Settings.
export function introHint() {
  return `Strzałki, spacja lub przesunięcie palcem — dalej. Pełna lista skrótów w Ustawieniach.`;
}
