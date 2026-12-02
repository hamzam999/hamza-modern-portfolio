// Every home-page string (03-content.md section 3). No phone number, no em or en dashes, sentence case.
// Counts are derived elsewhere (PROJECT_COUNT), never typed here.
import { PROFILE } from './profile';

export const RESUME_AVAILABLE = false; // flip when public/resume.pdf (phone-free export) exists
export const MAILTO = `mailto:${PROFILE.email}?subject=Project%20enquiry`;
export const LLMS_PATH = '/llms.txt';

export const NAV = [
  { label: 'Work', href: '/projects' },
  { label: 'About', href: '/#about' },
  { label: 'Contact', href: '/#contact' },
] as const;

export const HERO = {
  nameLines: ['Mohammad', 'Hamza'],
  tail: 'Senior frontend engineer',
  positioning: 'I build 3D websites, Shopify checkouts and web apps that keep working offline.',
  support: '6+ years with brands, startups and product teams. Freelance since January 2026, based in India, working remotely.',
  /** placeholder: owner has not confirmed availability yet. */
  status: { text: 'Taking on freelance projects. Open to full-time frontend roles.', placeholder: true },
  ctaPrimary: { label: 'Start a project', href: MAILTO },
  ctaSecondary: { label: 'Selected work', href: '#work' },
  hiring: RESUME_AVAILABLE
    ? { label: 'Hiring? Read the résumé', href: '/resume.pdf' }
    : { label: 'Hiring? See my LinkedIn', href: PROFILE.links.linkedin },
} as const;

export interface CapabilityGroup {
  id: string;
  title: string;
  promise: string;
  tools: string;
  seenIn: readonly string[]; // project slugs
}

export const CAPABILITIES_TITLE = 'What I build';
export const CAPABILITIES: readonly CapabilityGroup[] = [
  {
    id: 'web-3d',
    title: '3D and interactive websites',
    promise: 'Scroll scenes, particle systems and motion that run smoothly in the browser.',
    tools: 'Three.js, WebGL, GLSL, GSAP, Framer.',
    seenIn: ['navig', 'studio-solyn', 'motiongrid'],
  },
  {
    id: 'shopify',
    title: 'Shopify stores and checkouts',
    promise: 'Full store builds, theme features your team can edit, and checkout logic that runs before payment.',
    tools:
      'Online Store 2.0, Dawn and Atelier themes, Liquid, Checkout Extensions, Shopify Functions, custom apps with Remix and Polaris, Admin and Storefront APIs.',
    seenIn: ['lammles', 'berbanto-atelier', 'nighat-ahmad-official', 'hefashion', 'downtowns-fashion'],
  },
  {
    id: 'web-apps',
    title: 'Web apps and product frontends',
    promise: 'Apps that work offline, keep each customer’s data separate, and ship with tests.',
    tools: 'React, Next.js, TypeScript, TanStack Query, Tailwind CSS, IndexedDB and PWA, Playwright, Docker, GitHub Actions, AWS EC2.',
    seenIn: ['codeslytic-budget', 'unified-trading-crm', 'muftimaaz'],
  },
  {
    id: 'web3',
    title: 'Web3 frontends',
    promise: 'Wallet connection, purchases, transaction status and live trading screens.',
    tools: 'Ethers.js, Wagmi, Web3.js, Solana Web3.js, SPL tokens, Raydium SDK.',
    seenIn: ['gesim', 'dex-cex-multisig-wallet', 'nft-marketplace'],
  },
  {
    id: 'erp-wp',
    title: 'ERP, WordPress and automation',
    promise: 'Business tools that replace manual work, booking plugins, multilingual sites and AI agent workflows with a person approving every output.',
    tools: 'ERPNext and Frappe, Python, WordPress and PHP, n8n.',
    seenIn: ['erpnext-manufacturing', 'bookease', 'promenade-medulin', 'agent-workflows'],
  },
];
export const CAPABILITIES_FOOTNOTE =
  'Also fluent in accessibility to WCAG 2.2, responsive layouts and performance work (SSR, SSG, code splitting).';

export const ALL_PROJECTS_LINK = { href: '/projects', label: (count: number) => `See all ${count} projects` };

export const ABOUT = {
  title: 'About',
  statement: 'Code is my material: shaders for the visuals, Liquid for the store, TypeScript for the rest.',
  bio:
    'I started in 2020 by building and running my own D2C store on Shopify and WooCommerce. Then I built Shopify themes from Figma designs at House of THL, and trading dashboards, wallet integrations and a multi-signature wallet at ITH Technologies, where I was named Promising Newcomer. Since January 2026 I work freelance, on projects that range from a particle website to an ERPNext app a factory uses every day. I studied computer science at CSJM University, Kanpur.',
  howIWorkTitle: 'How I work',
  howIWork: [
    {
      lead: 'Vague briefs are fine.',
      text: 'Many projects reach me with no design direction. I define the interface, the motion and the frontend architecture, then ship it.',
    },
    {
      lead: 'I check the numbers.',
      text: 'Frame rate on the NAVIG particle scene, load time on the trading CRM, 1,500+ unit and integration tests on CodesLytic Budget.',
    },
    {
      lead: 'You keep control after launch.',
      text: 'Store features you can edit in Shopify’s theme editor, bookings your staff can export, and code in your repository with CI already set up.',
    },
  ],
  /** Measured results already stated elsewhere in this content (NAVIG claim, CRM claim, bio, experience). Nothing new. */
  readoutsTitle: 'Measured',
  readouts: [
    { value: '144', unit: 'FPS', label: 'on the NAVIG particle scene' },
    { value: '35%', unit: '', label: 'shorter load times on the trading CRM' },
    { value: '1,500+', unit: '', label: 'unit and integration tests on CodesLytic Budget' },
    { value: '30%', unit: '', label: 'more organic traffic at House of THL' },
  ],
  quickFactsTitle: 'Quick facts',
  quickFacts: [
    { label: 'Based in', value: 'India' },
    { label: 'Works', value: 'remotely' },
    { label: 'Education', value: 'Bachelor of Computer Science, CSJM University, 2020' },
    { label: 'Recognition', value: 'Promising Newcomer, ITH Technologies' },
    { label: 'Learning now', value: 'backend with Node.js, Express and PostgreSQL' },
  ],
} as const;

export interface ExperienceEntry {
  id: string;
  dates: string;
  title: string;
  place: string;
  paragraphs: readonly string[];
  /** Decimal years for the waterfall bar; end is the present for a current role. */
  start: number;
  end: number;
  kind: 'role' | 'education';
  /** Length label for the waterfall bar, counted from the dates in `dates` (months inclusive). Roles only. */
  duration?: string;
}

export const EXPERIENCE_TITLE = 'Experience';
export const EXPERIENCE_COPY: readonly ExperienceEntry[] = [
  {
    id: 'freelance',
    dates: 'Jan 2026 to now',
    title: 'Frontend and ERP developer, freelance',
    place: 'Remote',
    paragraphs: [
      'Built CodesLytic Budget end to end as a solo developer. Customised ERPNext for a manufacturer, replacing manual processes. Built custom Shopify apps, checkout extensions and Shopify Functions, plus Online Store 2.0 storefronts and 3D websites with Three.js and GSAP. Built n8n automations for lead generation and social content.',
    ],
    start: 2026,
    end: 2026.9,
    kind: 'role',
    duration: 'ongoing',
  },
  {
    id: 'ith',
    dates: 'Feb 2023 to Dec 2025',
    title: 'Frontend and Web3 engineer, ITH Technologies',
    place: 'Kanpur',
    paragraphs: [
      'Merged several trading platforms into one Next.js CRM with multi-tenant access control, cutting load times by 35%. Improved performance by 30 to 50% with SSR, SSG and code splitting. Built DEX and CEX trading dashboards with real-time data, integrated Solana exchanges, and developed a multi-signature wallet. Named Promising Newcomer.',
    ],
    start: 2023.1,
    end: 2025.95,
    kind: 'role',
    duration: '2 yrs 11 mos',
  },
  {
    id: 'thl',
    dates: 'Mar 2022 to Jan 2023',
    title: 'Shopify and frontend developer, House of THL',
    place: 'Kanpur',
    paragraphs: [
      'Built responsive Shopify themes from Figma and XD designs. Grew organic traffic by 30% through technical SEO, structured data and performance work. Built cart features that lifted average order value.',
    ],
    start: 2022.2,
    end: 2023.05,
    kind: 'role',
    duration: '11 mos',
  },
  {
    id: 'founder',
    dates: 'Jan 2020 to Jan 2022',
    title: 'Founder, Shopify and WordPress developer, self-employed',
    place: '',
    paragraphs: [
      'Built and grew my own D2C store on Shopify and WooCommerce, with custom themes, custom checkout logic and SEO.',
    ],
    start: 2020,
    end: 2022.05,
    kind: 'role',
    duration: '2 yrs',
  },
  {
    id: 'education',
    dates: '2020',
    title: 'Bachelor of Computer Science, CSJM University',
    place: 'Kanpur',
    paragraphs: [],
    start: 2020,
    end: 2020.9,
    kind: 'education',
  },
];
/** Waterfall axis: 2020 to now. */
export const EXPERIENCE_AXIS = { start: 2020, end: 2027, ticks: [2020, 2021, 2022, 2023, 2024, 2025, 2026] } as const;

export const CONTACT = {
  title: 'Let’s work together',
  clients: {
    title: 'For clients',
    // placeholder: reply time and hours overlap are owner confirms (03-content section 5)
    body: 'Have a site, store or app in mind? Send me a few lines: what it is, who it is for, and when you need it.',
    reply: { text: 'I reply within two working days.', placeholder: true },
    remote: 'I work remotely from India with clients abroad.',
    cta: { label: 'Start a project', href: MAILTO },
    next: 'Next: your project',
    laneLabel: 'Freelance',
  },
  hiring: {
    title: 'For hiring teams',
    body: 'Looking for a senior frontend engineer for React, Next.js, Shopify or Web3? Here is the short version.',
    resume: RESUME_AVAILABLE ? { label: 'Hiring? Read the résumé', href: '/resume.pdf' } : null,
    linkedin: { label: 'LinkedIn', href: PROFILE.links.linkedin },
    github: { label: 'GitHub', href: PROFILE.links.github },
    fallback: { label: 'Hiring? See my LinkedIn', href: PROFILE.links.linkedin },
    email: PROFILE.email,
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
    'Set in Archivo and Martian Mono. Built with React, GSAP, Lenis and OGL. The meter at the top measures the work in this page’s last frame on your device.',
    'Drawn by your GPU, with a still version when motion is off.',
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
