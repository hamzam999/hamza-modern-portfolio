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

/** The phone menu lists the main links plus the arcade (the top bar keeps its three). */
export const MENU_NAV = [...NAV, { label: 'Arcade', href: '/arcade' }] as const;

export const HIRE = { logo: '\u0621', logoLabel: 'Mohammad Hamza', label: 'Hire me', href: '/#contact' } as const;

/** Owner-unconfirmed lines. They carry `placeholder: true` and render only in the dev server (or when this flag is set). */
export const SHOW_PLACEHOLDERS: boolean = Boolean(import.meta.env?.DEV);
export interface Placeholder { text: string; placeholder: true }
/** The text of a placeholder line when it may be shown, else null. */
export const shown = (p: Placeholder): string | null => (SHOW_PLACEHOLDERS ? p.text : null);

/** Section anchors, in page order: the dots nav and the top bar read this list. */
export const SECTIONS = [
  { id: 'hero', label: 'Intro' },
  { id: 'about', label: 'About' },
  { id: 'build', label: 'What I build' },
  { id: 'work', label: 'Work' },
  { id: 'skills', label: 'Skills' },
  { id: 'how', label: 'Method' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
] as const;

/** A line of text with highlighted phrases: plain strings and { mark } runs. */
export type Rich = readonly (string | { readonly mark: string })[];

export const HERO = {
  nameLines: ['Mohammad', 'Hamza'],
  /** Heard by screen readers after the name, so the one h1 says who and what. */
  role: 'Senior frontend engineer',
  /** The visible role line under the name (sourced: PROFILE.title, PROFILE.location, resume "Remote"). */
  roleLine: { role: PROFILE.title, place: `${PROFILE.location} · Remote` },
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
  /** The ticker from the previous site: 13 terms. */
  marquee: [
    'Shopify Functions', 'Checkout Extensions', 'React', 'Next.js', 'TypeScript', 'Three.js', 'WebGL', 'Solana', 'Wagmi', 'ERPNext', 'Frappe', 'GLSL',
    'Online Store 2.0',
  ],
} as const;

export interface BuildCard {
  id: string;
  big: string;
  title: string;
  line: string;
  detail: Rich;
  tone: 'mint' | 'aqua' | 'butter' | 'cream' | 'lilac';
  span: 2 | 3;
  /** The project the back face shows a capture of (a slug in projects.ts). */
  slug: string;
}
export const BUILD = {
  kicker: 'What I build',
  title: ['Four kinds of work ', { mark: 'clients hire me for' }] as Rich,
  hint: 'Hover or tap for detail',
  cards: [
    {
      id: 'web-3d', slug: 'navig', big: '25K+', title: '3D and WebGL sites', line: 'Particles that reshape as you scroll, at 144 FPS.',
      detail: [{ mark: 'NAVIG' }, ': a crypto and AI product site. 25,000+ GPU particles turn into ocean waves, waterfalls and data streams. Three.js, GLSL, GSAP. I was the sole frontend developer.'],
      tone: 'mint', span: 3,
    },
    {
      id: 'shopify', slug: 'berbanto-atelier', big: '11', title: 'Shopify, end to end', line: 'Themes, Functions and checkout extensions.',
      detail: [{ mark: 'Berbanto' }, ' got 11 new store features, all editable in the theme editor. ', { mark: 'Lammle’s' }, ' checkout validates customers and adjusts delivery and payment before they pay.'],
      tone: 'aqua', span: 3,
    },
    {
      id: 'offline', slug: 'codeslytic-budget', big: '1.5K', title: 'Offline-first apps', line: 'Works with no signal. Syncs when back.',
      detail: [{ mark: 'CodesLytic Budget' }, ': many currencies, shared expenses, UPI settle-up. 1,500+ unit and integration tests, 160+ E2E.'],
      tone: 'butter', span: 2,
    },
    {
      id: 'web3', slug: 'gesim', big: '190+', title: 'Web3 interfaces', line: 'Wallets, trading screens, eSIM data.',
      detail: [{ mark: 'GeSIM' }, ' sells eSIM data across 190+ countries. Also trading dashboards and a multi-signature wallet in the style of Safe.'],
      tone: 'cream', span: 2,
    },
    {
      id: 'erp', slug: 'erpnext-manufacturing', big: 'Daily', title: 'ERP for factories', line: 'A custom ERPNext app in daily use.',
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
  moreLabel: 'Every project, by kind of work',
  earlierLabel: 'Earlier work',
  all: { href: '/projects', label: (count: number) => `See all ${count} projects` },
  caseLabel: 'Read the case study',
} as const;

/** The owner's six steps (2026-12-03), wording kept close to theirs. */
export const HOW = {
  kicker: 'How I work',
  title: ['Six steps, ', { mark: 'start to handover' }] as Rich,
  steps: [
    { title: 'Understand', text: ['I learn about the project or the problem and try to ', { mark: 'picture what the client describes' }, '.'] as Rich, color: 'blue' },
    { title: 'Ask', text: ['I ask follow-up questions and ', { mark: 'research the domain' }, '.'] as Rich, color: 'peach' },
    { title: 'Propose', text: ['I propose ', { mark: 'one solution, or several' }, ', depending on the project or the problem.'] as Rich, color: 'lilac' },
    { title: 'Build a first version', text: ['I build the ', { mark: 'MVP' }, ', or a trial demo for ERP work, following industry standards for frontend, backend, data security and scalability.'] as Rich, color: 'aqua' },
    { title: 'Agree the scope', text: ['Once the features are final, I share ', { mark: 'milestones and pricing' }, ' and, for ERP, training for each module.'] as Rich, color: 'mint' },
    { title: 'Hand over', text: ['I hand over ', { mark: 'technical documentation' }, ' and plain-language documentation for future use and troubleshooting.'] as Rich, color: 'cream' },
  ],
} as const;

export const ABOUT = {
  kicker: 'About',
  title: ['From running a D2C store to building ', { mark: 'Web3, ERP and 3D interfaces' }] as Rich,
  statsLabel: 'Highlights',
  factsLabel: 'Quick facts',
  /** Phrases set in bold inside the three summary paragraphs. */
  bold: ['6+ years', 'React, Next.js, TypeScript and Shopify', 'Shopify Store 2.0, Shopify Functions, Shopify Extensions', '30 to 50% gains', 'offline-first apps'],
  facts: [
    ['Role', `${PROFILE.title} (current title: ${PROFILE.currentRole.replace(' (Freelance)', ', freelance')})`],
    ['Experience', '6+ years, since January 2020'],
    ['Focus', 'React, Next.js, TypeScript, Shopify (Online Store 2.0, Functions, Checkout Extensions, custom apps), Web3 (Solana, Ethers.js, Wagmi), ERPNext/Frappe, Three.js and GLSL'],
    ['Education', `${PROFILE.education.degree}, ${PROFILE.education.school}, ${PROFILE.education.city}, ${PROFILE.education.year}`],
    ['Recognition', '“Promising Newcomer” at ITH Technologies, for quickly ramping up on complex Web3 systems and delivering high-impact frontend solutions'],
    ['Based in', PROFILE.location],
    ['Works', 'Remote'],
    ['Email', PROFILE.email],
  ] as readonly (readonly [string, string])[],
} as const;

export const SKILLS = {
  kicker: 'Skills',
  title: ['Every tool, ', { mark: 'and where I used it' }] as Rich,
  intro: 'Pick a category to see its tools and the projects that used them.',
  coreTitle: 'Core stack',
  legend: 'Yellow marks my core skills.',
  tabsLabel: 'Skill categories',
  usedIn: 'Used in',
  noDirect: 'No project names this skill on its own, so these are the category projects.',
  coreLabel: 'core',
  /** Career-anchor evidence ids from skills.ts: id to plain text (the career has no detail page). */
  experience: { ith: 'Career at ITH Technologies', freelance: 'Freelance career' } as Record<string, string>,
} as const;

export const EXPERIENCE = {
  kicker: 'Experience',
  title: ['Four roles, ', { mark: 'six years' }] as Rich,
  hereLabel: 'I am here',
  roadmapLabel: 'Career roadmap, newest first',
  relatedLabel: 'Related projects',
  educationLabel: 'Education',
  awardLabel: 'Recognition',
} as const;

export const CONTACT = {
  kicker: 'Contact',
  title: ['Got a build?', 'Say '] as const,
  titleMark: 'hello.',
  lead: 'Whether it’s a storefront, a dashboard, a 3D landing page, an ERP or anything else, let’s connect and talk it through.',
  copyLabel: 'Copy email',
  copied: 'Email address copied',
  copyFailed: 'Email address selected. Press copy to finish.',
  /** placeholder: availability is an owner confirm (the old site said "Available for collaborations, remote"). */
  availability: { text: 'Available for collaborations, remote', placeholder: true } as Placeholder,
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
    all: { label: 'All projects', href: '/projects' },
  },
} as const;

/** Small card under the contact cards on the home page. */
export const ARCADE_TEASER = {
  title: 'Take a break',
  text: 'Four small games: Pong, Brick Breaker, Snake and Dodge.',
  cta: 'Open the arcade',
  href: '/arcade',
} as const;

export const FOOTER = {
  name: 'Mohammad Hamza',
  roleLine: `${PROFILE.title}, ${PROFILE.location}, remote.`,
  backToTop: 'Back to top',
  links: [
    { label: 'All projects', href: '/projects', external: false, internal: true },
    { label: 'Arcade', href: '/arcade', external: false, internal: true },
    { label: PROFILE.email, href: `mailto:${PROFILE.email}`, external: false },
    { label: 'LinkedIn', href: PROFILE.links.linkedin, external: true },
    { label: 'GitHub', href: PROFILE.links.github, external: true },
    { label: 'llms.txt', href: LLMS_PATH, external: false },
  ],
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
