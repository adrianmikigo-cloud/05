export interface Testimonial {
  quote: { pl: string; en: string };
  name: string;
  role: { pl: string; en: string };
  rating: number;
}

// Demo content — illustrative client feedback for the showcase portfolio.
export const testimonials: Testimonial[] = [
  {
    quote: {
      pl: 'QUBA zrozumiało naszą markę lepiej niż my sami. Efekt przerósł oczekiwania.',
      en: 'QUBA understood our brand better than we did. The result exceeded expectations.',
    },
    name: 'Anna Kowalska',
    role: { pl: 'Dyrektor marketingu, NOVA', en: 'Marketing Director, NOVA' },
    rating: 5,
  },
  {
    quote: {
      pl: 'Najszybsza i najładniejsza strona, jaką mieliśmy. Lighthouse 98.',
      en: 'The fastest and best-looking site we’ve had. Lighthouse 98.',
    },
    name: 'Tomasz Nowak',
    role: { pl: 'Founder, Aurora', en: 'Founder, Aurora' },
    rating: 5,
  },
  {
    quote: {
      pl: 'Kampania wygenerowała realny wzrost pobrań. Kreacja miała znaczenie.',
      en: 'The campaign drove real install growth. The creative mattered.',
    },
    name: 'Marta Wiśniewska',
    role: { pl: 'CMO, Pulse', en: 'CMO, Pulse' },
    rating: 5,
  },
  {
    quote: {
      pl: 'Profesjonalizm, detal i świetny flow pracy. Polecamy każdemu.',
      en: 'Professionalism, detail and a great workflow. We recommend them.',
    },
    name: 'Jakub Lewandowski',
    role: { pl: 'Product Lead, Lumen', en: 'Product Lead, Lumen' },
    rating: 5,
  },
];
