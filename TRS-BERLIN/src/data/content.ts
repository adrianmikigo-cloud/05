export const sourceContact = 'https://trs-berlin.pl/kontakt/';

export const stats = [
  { value: '2010', label: 'początek działalności spedycyjnej', detail: 'TRS LOGISTIK GmbH' },
  { value: '20+', label: 'krajów Unii Europejskiej', detail: 'szeroki zasięg operacji' },
  { value: '1–9', label: 'klasy ADR', detail: 'ładunki niebezpieczne' },
  { value: '24/7', label: 'całodobowy kontakt', detail: 'opiekun ładunku' },
] as const;

export const services = [
  {
    number: '01',
    title: 'Transport drogowy',
    description: 'Krajowe i międzynarodowe przewozy dopasowane do rytmu Twojej produkcji i dostaw.',
    tag: 'EUROPA · ROAD',
  },
  {
    number: '02',
    title: 'Spedycja intermodalna',
    description: 'Łączenie środków transportu i planowanie trasy z myślą o sprawnym przepływie ładunku.',
    tag: 'MULTIMODAL',
  },
  {
    number: '03',
    title: 'Ładunki ADR',
    description: 'Przewóz towarów niebezpiecznych klas 1–9 pod nadzorem specjalisty i zgodnie z regulacjami UE.',
    tag: 'ADR 1—9',
  },
  {
    number: '04',
    title: 'Kontenery',
    description: 'Organizacja przewozów kontenerowych 20′ i 40′ — także z wykorzystaniem naczep podkontenerowych.',
    tag: '20′ / 40′',
  },
  {
    number: '05',
    title: 'Express · just in time',
    description: 'Szybkie dostawy dla terminów, które nie zostawiają miejsca na przestój.',
    tag: 'EXPRESS',
  },
] as const;

export const fleet = [
  { label: 'BUS', title: 'Dostawcze do 3,5 t', detail: 'DMC · ekspres / just in time' },
  { label: 'CURTAIN', title: 'Zestawy plandekowe', detail: 'ciągnik + naczepa · 13,6 LDM' },
  { label: 'JUMBO', title: 'Zestawy wysokopojemne', detail: 'do 120 cbm' },
  { label: 'TEMP', title: 'Chłodnie i izotermy', detail: '+12°C do −20°C' },
  { label: 'CONTAINER', title: 'Naczepy podkontenerowe', detail: '20′ i 40′' },
] as const;

export const industries = [
  'Automotive',
  'Budownictwo',
  'Spożywcza',
  'Chemiczna',
  'Energetyczna',
] as const;

export const operatingChecks = [
  'organizacja przewozów i nadzór nad przebiegiem operacji',
  'zgodność z przepisami czasu pracy kierowców',
  'kontrola dokumentacji transportowej',
  'bezpieczeństwo realizowanych zleceń',
] as const;

export const benefits = [
  'Doradztwo transportowe',
  'Całodobowy kontakt z opiekunem ładunku',
  'Bieżące alerty o statusie przesyłki',
  'Przejrzyste rozliczenie dokumentów',
  'Terminowe dostawy',
] as const;

export const languages = ['DE', 'EN', 'FR', 'PL', 'RU'] as const;
