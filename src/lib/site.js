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

// Set to true only when all three clients have agreed to be shown.
// Until then the GitHub build stops, so this design cannot be published.
export const CLIENT_PERMISSION_CONFIRMED = false;

// `page` holds the sizes of each project's long page image.
export const PROJECTS = [
  {
    id: 'oryn', name: 'Oryn', tag: 'Patisserie', url: 'https://orynpatisserie.in/', host: 'orynpatisserie.in',
    headline: 'A patisserie that tells stories',
    line: 'A storytelling website where every collection of bakes has its own page and mood.',
    page: { desktop: [1100, 3667], mobile: [520, 4533] }
  },
  {
    id: 'after8', name: 'After8', tag: 'Curated evenings', url: 'https://after8.in/', host: 'after8.in',
    headline: 'An evening that starts on the homepage',
    line: 'A dark, intimate site that takes guests from a personality quiz to a seat at the table.',
    page: { desktop: [1100, 2110], mobile: [520, 4320] }
  },
  {
    id: 'colorsflare', name: 'Colorsflare', tag: 'Menswear', url: 'https://colorsflare.com/', host: 'colorsflare.com',
    headline: 'Craft you can almost feel',
    line: 'An online store that puts Kantha, appliqué and khadi craft before the product grid.',
    page: { desktop: [1100, 3483], mobile: [520, 4227] }
  }
];
