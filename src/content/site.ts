// Every home-page string (03-content.md section 3). No phone number, no em or en dashes, sentence case.
// Counts are derived elsewhere (PROJECT_COUNT), never typed here.
import { PROFILE } from './profile';

export const RESUME_AVAILABLE = false; // flip when public/resume.pdf (phone-free export) exists
export const MAILTO = `mailto:${PROFILE.email}?subject=Project%20enquiry`;
export const LLMS_PATH = '/llms.txt';

export const NAV = [
  { label: 'Work', href: '/projects' },
  { label: 'How I work', href: '/#how' },
  { label: 'Contact', href: '/#contact' },
] as const;

export const HIRE = { logo: 'M. HAMZA', logoLabel: 'M. Hamza, home', label: 'Hire me', href: '/#contact' } as const;

/** Owner-unconfirmed lines. They carry `placeholder: true` and render only in the dev server (or when this flag is set). */
export const SHOW_PLACEHOLDERS: boolean = Boolean(import.meta.env?.DEV);
export interface Placeholder { text: string; placeholder: true }
/** The text of a placeholder line when it may be shown, else null. */
export const shown = (p: Placeholder): string | null => (SHOW_PLACEHOLDERS ? p.text : null);

/** Section anchors, in page order: the dots nav and the top bar read this list. */
export const SECTIONS = [
  { id: 'hero', label: 'Intro' },
  { id: 'build', label: 'What I build' },
  { id: 'work', label: 'Work' },
  { id: 'how', label: 'Method' },
  { id: 'proof', label: 'Proof' },
  { id: 'contact', label: 'Contact' },
] as const;

/** A line of text with highlighted phrases: plain strings and { mark } runs. */
export type Rich = readonly (string | { readonly mark: string })[];

export const HERO = {
  nameLines: ['Mohammad', 'Hamza'],
  /** Heard by screen readers after the name, so the one h1 says who and what. */
  role: 'Senior frontend engineer',
  lead: ['I build ', { mark: '3D websites' }, ', ', { mark: 'Shopify checkouts' }, ' and ', { mark: 'web apps that keep working offline' }, '.'] as Rich,
  accent: 'Six years, one developer, brief to production.',
  chips: ['React', 'Next.js', 'Three.js / GLSL', 'Shopify', 'Web3'],
  ctaPrimary: { label: 'Start a project', href: '#contact' },
  ctaSecondary: { label: 'See the work', href: '#work' },
  /** placeholder: the owner has not confirmed availability yet. */
  badge: { text: 'Open for freelance', placeholder: true } as Placeholder,
  /** Two project captures floating beside the hero on wide screens (decorative). */
  floats: [
    { slug: 'navig', src: '/projects/navig/hero-640.webp' },
    { slug: 'codeslytic-budget', src: '/projects/codeslytic-budget/hero-640.webp' },
  ],
  marquee: ['Shaders', 'Shopify', 'Offline-first', 'Web3', 'Next.js', '144 FPS'],
} as const;

export interface BuildCard {
  id: string;
  big: string;
  title: string;
  line: string;
  detail: Rich;
  tone: 'mint' | 'rose' | 'butter' | 'cream' | 'lilac';
  span: 2 | 3;
}
export const BUILD = {
  kicker: 'What I build',
  title: ['Four kinds of work ', { mark: 'clients hire me for' }] as Rich,
  hint: 'Hover or tap for detail',
  cards: [
    {
      id: 'web-3d', big: '25K+', title: '3D and WebGL sites', line: 'Particles that reshape as you scroll, at 144 FPS.',
      detail: [{ mark: 'NAVIG' }, ': a crypto and AI product site. 25,000+ GPU particles turn into ocean waves, waterfalls and data streams. Three.js, GLSL, GSAP. I was the sole frontend developer.'],
      tone: 'mint', span: 3,
    },
    {
      id: 'shopify', big: '11', title: 'Shopify, end to end', line: 'Themes, Functions and checkout extensions.',
      detail: [{ mark: 'Berbanto' }, ' got 11 new store features, all editable in the theme editor. ', { mark: 'Lammle’s' }, ' checkout validates customers and adjusts delivery and payment before they pay.'],
      tone: 'rose', span: 3,
    },
    {
      id: 'offline', big: '1.5K', title: 'Offline-first apps', line: 'Works with no signal. Syncs when back.',
      detail: [{ mark: 'CodesLytic Budget' }, ': many currencies, shared expenses, UPI settle-up. 1,500+ unit and integration tests, 160+ E2E.'],
      tone: 'butter', span: 2,
    },
    {
      id: 'web3', big: '190+', title: 'Web3 interfaces', line: 'Wallets, trading screens, eSIM data.',
      detail: [{ mark: 'GeSIM' }, ' sells eSIM data across 190+ countries. Also trading dashboards and a multi-signature wallet in the style of Safe.'],
      tone: 'cream', span: 2,
    },
    {
      id: 'erp', big: 'Daily', title: 'ERP for factories', line: 'A custom ERPNext app in daily use.',
      detail: ['Replaced manual production tracking and creates weekly ', { mark: 'labour vouchers' }, ' automatically. Private project, in daily use at the factory.'],
      tone: 'lilac', span: 2,
    },
  ] as readonly BuildCard[],
} as const;

export interface WorkCard {
  slug: string;
  /** Large figure and its caption. */
  big: string;
  unit: string;
  title: string;
  text: string;
  tags: readonly string[];
  alt: string;
  /** Intrinsic size of the full-page capture, so the image box is known before it loads. */
  w: number;
  h: number;
}
export const WORK = {
  kicker: 'Selected work',
  title: ['Real products. ', { mark: 'Real numbers.' }] as Rich,
  cards: [
    { slug: 'navig', big: '144', unit: 'frames per second', title: 'NAVIG', text: 'A crypto and AI product site where 25,000+ glowing particles reshape as you scroll. Sole frontend developer.', tags: ['Three.js', 'GLSL', 'GSAP'], alt: 'NAVIG website, full page', w: 860, h: 4181 },
    { slug: 'codeslytic-budget', big: '1,500+', unit: 'automated tests', title: 'CodesLytic Budget', text: 'Budgeting that works offline, tracks many currencies and splits shared expenses. Built end to end.', tags: ['Next.js', 'PostgreSQL', 'IndexedDB'], alt: 'CodesLytic Budget, full page', w: 1200, h: 5833 },
    { slug: 'lammles', big: 'Live', unit: 'in production', title: 'Lammle’s checkout', text: 'Checkout changes that validate details and adjust delivery and payment options before the customer pays.', tags: ['Shopify Functions', 'Checkout UI'], alt: 'Lammle’s checkout, full page', w: 1200, h: 5833 },
    { slug: 'gesim', big: '190+', unit: 'countries of eSIM data', title: 'GeSIM', text: 'The first web MVP of a Web3 eSIM app: wallet connection, purchases and transaction status.', tags: ['React', 'Web3'], alt: 'GeSIM, full page', w: 1200, h: 5833 },
  ] as readonly WorkCard[],
  moreLabel: 'More work',
  more: [
    { slug: 'studio-solyn', label: 'Studio Solyn' },
    { slug: 'berbanto-atelier', label: 'Berbanto Atelier' },
    { slug: 'hefashion', label: 'HE Fashion' },
    { slug: 'downtowns-fashion', label: 'Downtowns Fashion' },
    { slug: 'unified-trading-crm', label: 'Unified Trading CRM, 35% faster' },
    { slug: 'erpnext-manufacturing', label: 'ERPNext for manufacturing' },
    { slug: 'dex-cex-multisig-wallet', label: 'Trading Desk and multi-sig' },
    { slug: 'motiongrid', label: 'MotionGrid' },
    { slug: 'bookease', label: 'BookEase' },
    { slug: 'promenade-medulin', label: 'Promenade Medulin' },
  ],
  all: { href: '/projects', label: (count: number) => `See all ${count} projects` },
  caseLabel: 'Read the case study',
} as const;

/** Approved wording: do not edit without the owner. */
export const HOW = {
  kicker: 'How I work',
  title: ['Four rules ', { mark: 'I do not break' }] as Rich,
  rules: [
    { title: 'Measure first', text: ['Set the number, then prove it. SSR, SSG and code splitting made projects ', { mark: '30 to 50% faster' }, '.'] as Rich },
    { title: 'One owner', text: ['Brief to launch with ', { mark: 'one developer' }, '. No hand-offs, no lost context, one person to call.'] as Rich },
    { title: 'Test the risky parts', text: ['Money, checkout and sync get ', { mark: 'real test suites' }, ': 1,500+ cases on CodesLytic.'] as Rich },
    { title: 'Hand it over editable', text: ['Your team changes it in the ', { mark: 'theme editor' }, ' without calling me.'] as Rich },
  ],
} as const;

export const PROOF = {
  kicker: 'Proof',
  title: ['Numbers, ', { mark: 'not adjectives' }] as Rich,
  stats: [
    { value: 6, suffix: '+', text: 'years building e-commerce, Web3 and interactive web' },
    { value: 35, suffix: '%', text: 'shorter load times after merging trading tools into one Next.js CRM' },
    { value: 30, suffix: '%', text: 'more organic traffic from technical SEO at House of THL' },
  ],
  timeline: [
    { when: '2026 to now', what: 'Frontend and ERP developer, freelance' },
    { when: '2023 to 2025', what: 'Frontend and Web3 engineer, ITH Technologies. Awarded “Promising Newcomer”.' },
    { when: '2022 to 2023', what: 'Shopify and frontend developer, House of THL' },
    { when: '2020 to 2022', what: 'Founder of a Shopify and WooCommerce D2C business' },
  ],
} as const;

export const CONTACT = {
  kicker: 'Contact',
  title: ['Got a build?', 'Say '] as const,
  titleMark: 'hello.',
  email: PROFILE.email,
  mailto: MAILTO,
  project: {
    title: 'For a project',
    body: 'Send the goal, the deadline and a link. I reply with a plan.',
    /** placeholder: the reply time is an owner confirm. */
    reply: { text: 'I reply within two working days.', placeholder: true } as Placeholder,
  },
  team: {
    title: 'For a team',
    before: 'Work history on ',
    linkedin: { label: 'LinkedIn', href: PROFILE.links.linkedin },
    middle: ', code on ',
    github: { label: 'GitHub', href: PROFILE.links.github },
    after: '.',
  },
} as const;

export const FOOTER = {
  name: 'Mohammad Hamza',
  backToTop: 'Back to top',
  links: [
    { label: PROFILE.email, href: `mailto:${PROFILE.email}`, external: false },
    { label: 'LinkedIn', href: PROFILE.links.linkedin, external: true },
    { label: 'GitHub', href: PROFILE.links.github, external: true },
    { label: 'llms.txt', href: LLMS_PATH, external: false },
  ],
  colophon: [
    'Set in Archivo and Newsreader. Built with React, GSAP and Lenis.',
  ],
  credit: 'Technology icons: Simple Icons (CC0), Devicon (MIT); logos are trademarks of their owners.',
} as const;

export const NOT_FOUND = {
  label: 'Dropped frame',
  title: 'Nothing rendered here',
  body: 'This address has no page. The link may be old, or the page moved.',
  home: 'Back to home',
  work: 'See all projects',
} as const;

export const HOME_META = {
  title: 'Mohammad Hamza, frontend engineer for 3D web and Shopify',
  description:
    'Mohammad Hamza builds 3D websites, Shopify stores and checkouts, and React and Next.js apps for brands and product teams. Remote from India, 6+ years.',
} as const;

export const MENU = { open: 'Menu', close: 'Close' } as const;
