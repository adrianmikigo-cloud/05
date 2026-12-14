export interface Step {
  n: string;
  title: { pl: string; en: string };
  desc: { pl: string; en: string };
}

export const processSteps: Step[] = [
  {
    n: '01',
    title: { pl: 'Discovery', en: 'Discovery' },
    desc: {
      pl: 'Rozmawiamy o celach, grupach docelowych i ograniczeniach.',
      en: 'We talk goals, audiences and constraints.',
    },
  },
  {
    n: '02',
    title: { pl: 'Research', en: 'Research' },
    desc: {
      pl: 'Analiza rynku, konkurencji i inspiracji.',
      en: 'Market, competitor and inspiration analysis.',
    },
  },
  {
    n: '03',
    title: { pl: 'Concept', en: 'Concept' },
    desc: {
      pl: 'Pierwsze kierunki i szkice wielkich idei.',
      en: 'First directions and sketches of big ideas.',
    },
  },
  {
    n: '04',
    title: { pl: 'Design', en: 'Design' },
    desc: {
      pl: 'Systemy wizualne, typografia i detale.',
      en: 'Visual systems, typography and detail.',
    },
  },
  {
    n: '05',
    title: { pl: 'Development', en: 'Development' },
    desc: {
      pl: 'Budujemy działający produkt — szybko i czysto.',
      en: 'We build the working product — fast and clean.',
    },
  },
  {
    n: '06',
    title: { pl: 'Testing', en: 'Testing' },
    desc: {
      pl: 'Sprawdzamy na urządzeniach, w przeglądarkach i z ludźmi.',
      en: 'We test on devices, browsers and with people.',
    },
  },
  {
    n: '07',
    title: { pl: 'Launch', en: 'Launch' },
    desc: {
      pl: 'Premiera, monitoring i dalszy rozwój.',
      en: 'Launch, monitoring and further growth.',
    },
  },
];
