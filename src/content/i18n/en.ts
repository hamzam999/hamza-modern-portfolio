// English catalogue: every UI string and all home-page copy. It is the source of truth for the shape: the other
// catalogues are typed `Catalogue`, so a missing or extra key fails `npm run typecheck`.
// No phone number, no em or en dashes, sentence case. Counts are filled in with {n}, never typed here.
import { R, type Rich } from '../../i18n/types';
import { CATEGORY_LABEL } from '../../types/content';

const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * The part of the English catalogue every page needs. The strings of the project page and the arcade live in en.routes.ts
 * and are added to this object when those route chunks load (see `useT()`), so the home page bundle does not carry them.
 */
export const en = {
  ui: {
    skip: 'Skip to content',
    mainNav: 'Main',
    sectionsNav: 'Sections',
    menu: { open: 'Menu', close: 'Close', label: 'Menu' },
    nav: { work: 'Work', how: 'How I work', contact: 'Contact', arcade: 'Arcade' },
    hire: 'Hire me',
    logoLabel: 'Mohammad Hamza, home',
    /** Section names for the dots rail, in page order (ids live in site.ts). */
    sections: { hero: 'Intro', about: 'About', build: 'What I build', work: 'Work', skills: 'Skills', how: 'Method', experience: 'Experience', contact: 'Contact' },
    curtain: { home: 'Home', work: 'Work', arcade: 'Arcade', ready: 'ready in {ms} ms' },
    motion: { on: 'Motion: on', off: 'Motion: off', system: 'Motion: off (system setting)' },
    footer: {
      roleLine: 'Senior Frontend Engineer, India, remote.',
      backToTop: 'Back to top',
      allProjects: 'All projects',
      arcade: 'Arcade',
      llms: 'llms.txt',
      languages: 'Languages',
      copyright: '© Mohammad Hamza {year}',
    },
    abSwitch: 'Switch to the classic version',
    switcher: {
      label: 'Language',
      menuLabel: 'Choose a language',
    },
    notFound: {
      label: 'Dropped frame',
      title: 'Nothing rendered here',
      body: 'This address has no page. The link may be old, or the page moved.',
      home: 'Back to home',
      work: 'See all projects',
    },
    placeholderAvailability: 'confirm availability',
    placeholderReply: 'confirm reply time',
    number: { to: 'to', present: 'present', month },
  },

  hero: {
    nameLines: ['Mohammad', 'Hamza'] as [string, string],
    role: 'Senior frontend engineer',
    roleLine: { role: 'Senior Frontend Engineer', place: 'India · Remote' },
    lead: R('I build ', { mark: '3D websites' }, ', ', { mark: 'Shopify checkouts' }, ' and ', { mark: 'web apps that keep working offline' }, '.'),
    accent: 'Six years, one developer, brief to production.',
    chipsLabel: 'Main tools',
    ctaPrimary: 'Start a project',
    ctaSecondary: 'See the work',
    badge: 'Open for freelance',
    floatLabel: '{title}, project details',
  },

  build: {
    kicker: 'What I build',
    title: R('Four kinds of work ', { mark: 'clients hire me for' }),
    hint: 'Hover or tap for detail',
    cards: [
      { title: '3D and WebGL sites', big: '25K+', line: 'Particles that reshape as you scroll, at 144 FPS.', detail: R({ mark: 'NAVIG' }, ': a crypto and AI product site. 25,000+ GPU particles turn into ocean waves, waterfalls and data streams. Three.js, GLSL, GSAP. I was the sole frontend developer.') },
      { title: 'Shopify, end to end', big: '11', line: 'Themes, Functions and checkout extensions.', detail: R({ mark: 'Berbanto' }, ' got 11 new store features, all editable in the theme editor. ', { mark: 'Lammle’s' }, ' checkout validates customers and adjusts delivery and payment before they pay.') },
      { title: 'Offline-first apps', big: '1.5K', line: 'Works with no signal. Syncs when back.', detail: R({ mark: 'CodesLytic Budget' }, ': many currencies, shared expenses, UPI settle-up. 1,500+ unit and integration tests, 160+ E2E.') },
      { title: 'Web3 interfaces', big: '190+', line: 'Wallets, trading screens, eSIM data.', detail: R({ mark: 'GeSIM' }, ' sells eSIM data across 190+ countries. Also trading dashboards and a multi-signature wallet in the style of Safe.') },
      { title: 'ERP for factories', big: 'Daily', line: 'A custom ERPNext app in daily use.', detail: R('Replaced manual production tracking and creates weekly ', { mark: 'labour vouchers' }, ' automatically. Private project, in daily use at the factory.') },
    ],
  },

  work: {
    kicker: 'Selected work',
    title: R('Real products. ', { mark: 'Real numbers.' }),
    cards: [
      { big: '144', unit: 'frames per second', title: 'NAVIG', text: 'A crypto and AI product site where 25,000+ glowing particles reshape as you scroll. Sole frontend developer.', alt: 'NAVIG website, full page' },
      { big: '1,500+', unit: 'automated tests', title: 'CodesLytic Budget', text: 'Budgeting that works offline, tracks many currencies and splits shared expenses. Built end to end.', alt: 'CodesLytic Budget, full page' },
      { big: 'Live', unit: 'in production', title: 'Lammle’s checkout', text: 'Checkout changes that validate details and adjust delivery and payment options before the customer pays.', alt: 'Lammle’s checkout, full page' },
      { big: '190+', unit: 'countries of eSIM data', title: 'GeSIM', text: 'The first web MVP of a Web3 eSIM app: wallet connection, purchases and transaction status.', alt: 'GeSIM, full page' },
    ],
    moreLabel: 'Every project, by kind of work',
    frameNote: 'A frame lasts 16.7 ms at 60 FPS and 6.94 ms at 144 FPS. The first project above runs at 144.',
    earlierLabel: 'Earlier work',
    projectOne: '{n} project',
    projectMany: '{n} projects',
    seeAll: 'See all {n} projects',
    caseLabel: 'Read the case study',
  },

  how: {
    kicker: 'How I work',
    title: R('Six steps, ', { mark: 'start to handover' }),
    steps: [
      { title: 'Understand', text: R('I learn about the project or the problem and try to ', { mark: 'picture what the client describes' }, '.') },
      { title: 'Ask', text: R('I ask follow-up questions and ', { mark: 'research the domain' }, '.') },
      { title: 'Propose', text: R('I propose ', { mark: 'one solution, or several' }, ', depending on the project or the problem.') },
      { title: 'Build a first version', text: R('I build the ', { mark: 'MVP' }, ', or a trial demo for ERP work, following industry standards for frontend, backend, data security and scalability.') },
      { title: 'Agree the scope', text: R('Once the features are final, I share ', { mark: 'milestones and pricing' }, ' and, for ERP, training for each module.') },
      { title: 'Hand over', text: R('I hand over ', { mark: 'technical documentation' }, ' and plain-language documentation for future use and troubleshooting.') },
    ],
  },

  about: {
    kicker: 'About',
    title: R('From running a D2C store to building ', { mark: 'Web3, ERP and 3D interfaces' }),
    statsLabel: 'Highlights',
    factsLabel: 'Quick facts',
    /** Phrases set in bold inside the three summary paragraphs (they must appear in that language's summary). */
    bold: ['6+ years', 'React, Next.js, TypeScript and Shopify', 'Shopify Store 2.0, Shopify Functions, Shopify Extensions', '30 to 50% gains', 'offline-first apps'],
    emailLabel: 'Email',
    facts: [
      ['Role', 'Senior Frontend Engineer (current title: Frontend & ERP Developer, freelance)'],
      ['Experience', '6+ years, since January 2020'],
      ['Focus', 'React, Next.js, TypeScript, Shopify (Online Store 2.0, Functions, Checkout Extensions, custom apps), Web3 (Solana, Ethers.js, Wagmi), ERPNext/Frappe, Three.js and GLSL'],
      ['Education', 'Bachelor of Computer Science, CSJM University, Kanpur, 2020'],
      ['Recognition', '“Promising Newcomer” at ITH Technologies, for quickly ramping up on complex Web3 systems and delivering high-impact frontend solutions'],
      ['Based in', 'India'],
      ['Works', 'Remote'],
    ],
    /** Labels of the five highlight numbers, in the order of ABOUT_STATS. */
    stats: [
      'years of experience',
      'projects in the archive',
      'shorter load times after merging trading tools into one Next.js CRM',
      'performance gains from SSR/SSG and code splitting',
      'more organic traffic from technical SEO at House of THL',
    ],
  },

  skills: {
    kicker: 'Skills',
    title: R('Every tool, ', { mark: 'and where I used it' }),
    intro: 'Pick a category to see its tools and the projects that used them.',
    coreTitle: 'Core stack',
    legend: 'Yellow marks my core skills.',
    tabsLabel: 'Skill categories',
    usedIn: 'Used in',
    noDirect: 'No project names this skill on its own, so these are the category projects.',
    skillsWord: 'skills',
    skillsCount: '{n} skills',
    skillsOf: '{title} skills',
    career: 'Career',
    experience: { ith: 'Career at ITH Technologies', freelance: 'Freelance career' } as Record<string, string>,
  },

  experience: {
    kicker: 'Experience',
    title: R('Four roles, ', { mark: 'six years' }),
    hereLabel: 'I am here',
    roadmapLabel: 'Career roadmap, newest first',
    relatedLabel: 'Related projects',
    educationLabel: 'Education',
    awardLabel: 'Recognition',
    range: '{from} to {to}',
    eduLine: '{degree}, {school}, {city}, {year}.',
  },

  contact: {
    kicker: 'Contact',
    title: ['Got a build?', 'Say '] as readonly string[],
    titleMark: 'hello.',
    lead: 'Whether it’s a storefront, a dashboard, a 3D landing page, an ERP or anything else, let’s connect and talk it through.',
    copyLabel: 'Copy email',
    copied: 'Email address copied',
    copyFailed: 'Email address selected. Press copy to finish.',
    availability: 'Available for collaborations, remote',
    projectTitle: 'For a project',
    projectBody: 'Send the goal, the deadline and a link. I reply with a plan.',
    reply: 'I reply within two working days.',
    teamTitle: 'For a team',
    teamBefore: 'Work history on ',
    teamMiddle: ', code on ',
    teamAfter: '.',
    allProjects: 'All projects',
  },

  arcadeTeaser: {
    title: 'Take a break',
    text: 'Four small games: Pong, Brick Breaker, Snake and Dodge.',
    cta: 'Open the arcade',
  },

  /** The /projects index page. */
  index: {
    title: 'Work',
    count: '{n} projects, {from} to {to}',
    filterLabel: 'Filter projects by category',
    all: 'All',
    showing: 'Showing {n} projects',
    earlier: 'Earlier work',
  },

  device: {
    desktop: 'Desktop',
    tablet: 'Tablet',
    phone: 'Phone',
    open: 'Open live site',
    openNote: ' ({host}, opens in a new tab)',
    skip: 'Skip live preview',
    expand: 'Expand',
    close: 'Close',
    expandLabel: 'Expand {kind} preview',
    closeLabel: 'Close {kind} preview',
    iframeTitle: 'Live site preview',
    blockedCapture: 'This site blocks embedding, so you see a recording.',
    videoLabel: '{title}, screen recording, {device} view',
    tryLive: 'Try it live',
    backToVideo: 'Show recording',
    play: 'Play recording',
    pause: 'Pause recording',
    loading: 'Loading recording',
    liveTitle: '{title}, live site preview',
    livePhoneTitle: '{title}, live site preview, phone layout',
    posterAlt: '{title} website, first screen',
    phoneAlt: '{title} website, phone layout',
  },

  cards: {
    /** One fact per capture-less project. */
    keyFacts: {
      'unified-trading-crm': '35% shorter load times',
      'dex-cex-multisig-wallet': 'Real-time DEX and CEX trading screens',
      'nft-marketplace': 'ERC-721 and ERC-1155 on Base',
      'erpnext-manufacturing': 'Weekly labour vouchers, in daily use',
      'agent-workflows': 'A person approves every output',
      bookease: 'Free slots, confirmation emails, CSV export',
    } as Record<string, string>,
    metricUnits: { navig: 'FPS', 'codeslytic-budget': 'tests', 'unified-trading-crm': 'shorter loads', gesim: 'countries', 'berbanto-atelier': 'new features' } as Record<string, string>,
    link: { live: 'Live', repo: 'Repository', privateRepo: 'Private repository', privateClient: 'Private client work', offline: 'Shut down' },
    noCaptureOffline: 'Shut down, no public capture',
    noCaptureRepo: 'No public capture',
    noCapturePrivate: 'Private work, no public capture',
    coverLabel: '{title}, {note}: {fact}',
    categories: CATEGORY_LABEL,
    /** Case-study "Idea" notes appear here once the owner writes them (never invented). */
  },
};

export type Catalogue = typeof en & typeof import('./en.routes').enRoutes & typeof import('./en.late').enLate;
export type { Rich };
