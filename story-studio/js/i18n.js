/* ==========================================================================
   STORY STUDIO — bilingual UI dictionary (PL default, EN mirror).
   Content authored by the user is never translated; only chrome and
   system labels are. Module views request labels via t('key') or use the
   `L` helper for {pl,en} content objects.
   ========================================================================== */

const DICT = {
  pl: {
    'app.name': 'STORY STUDIO',
    'app.tagline': 'Studio filmowe i opowieści — lokalne, trwałe, produkcyjne',
    'nav.dashboard': 'Dashboard',
    'nav.projects': 'Projekty',
    'nav.script': 'Scenariusz',
    'nav.scenes': 'Sceny',
    'nav.characters': 'Postacie',
    'nav.storyboard': 'Storyboard',
    'nav.media': 'Multimedia',
    'nav.audio': 'Audio Studio',
    'nav.prompts': 'Prompty AI',
    'nav.timeline': 'Oś czasu',
    'nav.notes': 'Notatki',
    'nav.settings': 'Ustawienia',
    'nav.portfolio': 'Portfolio',
    'search.placeholder': 'Szukaj scen, postaci, materiałów…',
    'search.palette': 'Szukaj i polecenia',
    'search.noResults': 'Brak wyników',
    'search.hint': 'Wpisz nazwę sceny, postaci, materiału lub polecenie…',
    'common.save': 'Zapisz',
    'common.saved': 'Zapisano',
    'common.saving': 'Zapisywanie…',
    'common.saveError': 'Błąd zapisu',
    'common.cancel': 'Anuluj',
    'common.close': 'Zamknij',
    'common.delete': 'Usuń',
    'common.edit': 'Edytuj',
    'common.add': 'Dodaj',
    'common.new': 'Nowy',
    'common.open': 'Otwórz',
    'common.duplicate': 'Duplikuj',
    'common.export': 'Eksport',
    'common.import': 'Import',
    'common.copy': 'Kopiuj',
    'common.copied': 'Skopiowano do schowka',
    'common.search': 'Szukaj',
    'common.filter': 'Filtry',
    'common.sort': 'Sortuj',
    'common.all': 'Wszystko',
    'common.none': 'Brak',
    'common.yes': 'Tak',
    'common.no': 'Nie',
    'common.more': 'Więcej',
    'common.back': 'Wstecz',
    'common.confirm': 'Potwierdź',
    'common.preview': 'Podgląd',
    'common.details': 'Szczegóły',
    'common.notes': 'Notatki',
    'common.status': 'Status',
    'common.title': 'Tytuł',
    'common.name': 'Nazwa',
    'common.description': 'Opis',
    'common.tags': 'Tagi',
    'common.date': 'Data',
    'common.duration': 'Czas trwania',
    'common.favorite': 'Ulubione',
    'common.demo': 'Dane przykładowe',
    'common.empty': 'Brak danych',
    'common.loading': 'Wczytywanie…',
    'common.demoBadge': 'Przykład',
    'common.optional': 'opcjonalne',
    'common.required': 'wymagane',
    'common.characters': 'znaki',
    'common.words': 'słowa',
    'common.min': 'min',
    'common.sec': 's',
    'common.noneSelected': 'Nic nie wybrano',
    'common.select': 'Wybierz',
    'common.change': 'Zmień',
    'common.remove': 'Usuń',
    'common.upload': 'Wgraj plik',
    'common.file': 'Plik',
    'common.size': 'Rozmiar',
    'common.type': 'Typ',
    'storage.local': 'Dane zapisywane lokalnie w tej przeglądarce',
    'storage.memory': 'Tryb pamięci — dane znikną po odświeżeniu!',
    'storage.label': 'Pamięć lokalna',
    'save.saved': 'Wszystko zapisane',
    'save.saving': 'Zapisywanie…',
    'save.local': 'Zapis lokalny',
    'dashboard.title': 'Dashboard produkcji',
    'dashboard.sub': 'Wszystkie projekty, postęp produkcji i brakujące materiały w jednym miejscu.',
    'dashboard.newProject': 'Nowy projekt',
    'dashboard.recent': 'Ostatnio edytowane',
    'dashboard.activity': 'Ostatnie zmiany',
    'dashboard.library': 'Biblioteka multimediów',
    'dashboard.missing': 'Brakujące materiały',
    'dashboard.status': 'Status produkcji',
    'dashboard.quickScript': 'Szybki dostęp do scenariusza',
    'projects.title': 'Projekty',
    'projects.sub': 'Każdy projekt ma własne środowisko pracy i własną bibliotekę zasobów.',
    'script.title': 'Scenariusz',
    'scenes.title': 'Sceny',
    'characters.title': 'Postacie',
    'storyboard.title': 'Storyboard i planowanie ujęć',
    'media.title': 'Biblioteka multimediów',
    'audio.title': 'Audio Studio',
    'prompts.title': 'Prompty AI',
    'timeline.title': 'Montaż i oś czasu',
    'notes.title': 'Notatki',
    'settings.title': 'Ustawienia',
    'settings.appearance': 'Wygląd',
    'settings.layout': 'Układ interfejsu',
    'settings.theme': 'Kolorystyka',
    'settings.language': 'Język',
    'settings.data': 'Dane i bezpieczeństwo',
    'settings.system': 'System',
    'settings.about': 'O aplikacji',
  },
  en: {
    'app.name': 'STORY STUDIO',
    'app.tagline': 'Film & story studio — local-first, persistent, production-grade',
    'nav.dashboard': 'Dashboard',
    'nav.projects': 'Projects',
    'nav.script': 'Screenplay',
    'nav.scenes': 'Scenes',
    'nav.characters': 'Characters',
    'nav.storyboard': 'Storyboard',
    'nav.media': 'Media library',
    'nav.audio': 'Audio Studio',
    'nav.prompts': 'AI prompts',
    'nav.timeline': 'Timeline',
    'nav.notes': 'Notes',
    'nav.settings': 'Settings',
    'nav.portfolio': 'Portfolio',
    'search.placeholder': 'Search scenes, characters, media…',
    'search.palette': 'Search & commands',
    'search.noResults': 'No results',
    'search.hint': 'Type a scene, character, media name or a command…',
    'common.save': 'Save',
    'common.saved': 'Saved',
    'common.saving': 'Saving…',
    'common.saveError': 'Save failed',
    'common.cancel': 'Cancel',
    'common.close': 'Close',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.add': 'Add',
    'common.new': 'New',
    'common.open': 'Open',
    'common.duplicate': 'Duplicate',
    'common.export': 'Export',
    'common.import': 'Import',
    'common.copy': 'Copy',
    'common.copied': 'Copied to clipboard',
    'common.search': 'Search',
    'common.filter': 'Filters',
    'common.sort': 'Sort',
    'common.all': 'All',
    'common.none': 'None',
    'common.yes': 'Yes',
    'common.no': 'No',
    'common.more': 'More',
    'common.back': 'Back',
    'common.confirm': 'Confirm',
    'common.preview': 'Preview',
    'common.details': 'Details',
    'common.notes': 'Notes',
    'common.status': 'Status',
    'common.title': 'Title',
    'common.name': 'Name',
    'common.description': 'Description',
    'common.tags': 'Tags',
    'common.date': 'Date',
    'common.duration': 'Duration',
    'common.favorite': 'Favourite',
    'common.demo': 'Sample data',
    'common.empty': 'No data',
    'common.loading': 'Loading…',
    'common.demoBadge': 'Sample',
    'common.optional': 'optional',
    'common.required': 'required',
    'common.characters': 'characters',
    'common.words': 'words',
    'common.min': 'min',
    'common.sec': 's',
    'common.noneSelected': 'Nothing selected',
    'common.select': 'Select',
    'common.change': 'Change',
    'common.remove': 'Remove',
    'common.upload': 'Upload file',
    'common.file': 'File',
    'common.size': 'Size',
    'common.type': 'Type',
    'storage.local': 'Data is stored locally in this browser',
    'storage.memory': 'Memory mode — data will be lost on refresh!',
    'storage.label': 'Local storage',
    'save.saved': 'All changes saved',
    'save.saving': 'Saving…',
    'save.local': 'Saved locally',
    'dashboard.title': 'Production dashboard',
    'dashboard.sub': 'All projects, production progress and missing materials in one place.',
    'dashboard.newProject': 'New project',
    'dashboard.recent': 'Recently edited',
    'dashboard.activity': 'Recent changes',
    'dashboard.library': 'Media library',
    'dashboard.missing': 'Missing materials',
    'dashboard.status': 'Production status',
    'dashboard.quickScript': 'Quick screenplay access',
    'projects.title': 'Projects',
    'projects.sub': 'Every project has its own workspace and its own asset library.',
    'script.title': 'Screenplay',
    'scenes.title': 'Scenes',
    'characters.title': 'Characters',
    'storyboard.title': 'Storyboard & shot planning',
    'media.title': 'Media library',
    'audio.title': 'Audio Studio',
    'prompts.title': 'AI prompts',
    'timeline.title': 'Edit & timeline',
    'notes.title': 'Notes',
    'settings.title': 'Settings',
    'settings.appearance': 'Appearance',
    'settings.layout': 'Interface layout',
    'settings.theme': 'Colour palette',
    'settings.language': 'Language',
    'settings.data': 'Data & safety',
    'settings.system': 'System',
    'settings.about': 'About',
  },
};

let lang = 'pl';

export function setLanguage(next) {
  lang = next === 'en' ? 'en' : 'pl';
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;
}

export const getLanguage = () => lang;

export function t(key, fallback) {
  const table = DICT[lang] || DICT.pl;
  const v = table[key];
  if (v != null) return v;
  if (DICT.pl[key] != null) return DICT.pl[key];
  return fallback != null ? fallback : key;
}

/** Pick the language-specific value from a {pl, en} pair (or plain value). */
export function L(v) {
  if (v == null) return '';
  if (typeof v === 'object' && ('pl' in v || 'en' in v)) return v[lang] || v.pl || v.en || '';
  return v;
}

/** Bilingual literal: choose by current UI language. */
export function bi(pl, en) {
  return lang === 'en' ? en : pl;
}

export const LOCALES = { pl: 'pl-PL', en: 'en-GB' };

export function applyStaticI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const label = t(key);
    if (label) el.textContent = label;
  });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
  });
}
