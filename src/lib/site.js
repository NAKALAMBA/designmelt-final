export const WHATSAPP_NUMBER = '918108811733';
export const WHATSAPP_URL =
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi DesignMelt, I'd like to talk about my website")}`;
export const EMAIL = 'designmelt1715@gmail.com';

export const NAV = [
  { href: '#work', label: 'Work' },
  { href: '#services', label: 'Services' },
  { href: '#process', label: 'Process' },
  { href: '#about', label: 'About' }
];

// Promises and permissions only the owner can confirm. Set each to true once confirmed.
// While any is false the GitHub build stops, so this design cannot be published.
const CONFIRMED = {
  'all three clients agree to be shown': false,
  'process: what the client gets at each step': false,
  'question: what will it cost': false,
  'question: how long will it take': false,
  'question: can you improve my website': false,
  'question: do I need my text and photos ready': false,
  'privacy page matches how the site works': false
};
export const UNCONFIRMED = Object.keys(CONFIRMED).filter((item) => !CONFIRMED[item]);

// `page` holds the sizes of each project's long page image. `end` is where its scroll stops,
// in pixels from the top of that image; without it the scroll runs to the bottom.
export const PROJECTS = [
  {
    id: 'oryn', name: 'Oryn', tag: 'Patisserie', url: 'https://orynpatisserie.in/', host: 'orynpatisserie.in',
    headline: 'A patisserie that tells stories',
    line: 'Tiny chefs climb the cupcakes and every bake has a name and a mood. It feels like opening a storybook, with the order button always close by.',
    alt: 'The Oryn home page, from the cupcake scene to its best sellers and cookies',
    page: { desktop: [1100, 3667], mobile: [520, 4533] }
  },
  {
    id: 'after8', name: 'After8', tag: 'Curated evenings', url: 'https://after8.in/', host: 'after8.in',
    headline: 'An evening that starts on the homepage',
    line: 'Low light, a personality quiz and a seat waiting at the table. Guests get a taste of the night before they book it.',
    alt: 'The After8 home page, from its opening scene to how guests are seated',
    page: { desktop: [1100, 2158], mobile: [520, 4320] },
    end: { desktop: 1468, mobile: 2366 }
  },
  {
    id: 'colorsflare', name: 'Colorsflare', tag: 'Menswear', url: 'https://colorsflare.com/', host: 'colorsflare.com',
    headline: 'Craft you can almost feel',
    line: 'Kantha, appliqué, khadi and French knots, shown close enough to count the stitches. The craft comes first, and the shop follows naturally.',
    alt: 'The Colorsflare home page, from a hand-stitched shirt to its latest pieces',
    page: { desktop: [1100, 3483], mobile: [520, 4227] }
  }
];
