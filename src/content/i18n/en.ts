// English catalogue: every UI string of the Archive Quest site. It is the source of truth for the shape: the other
// catalogues are typed `Catalogue`, so a missing or extra key fails `npm run typecheck`.
// No phone number, no em or en dashes, sentence case. Counts and names are filled in with {n}, {name}, never typed here.
// Long English strings that only a lazy route needs (arcade, interview framework, shelf) live in en.lazy.ts and are
// merged into `en` when that route's chunk loads (en.register.ts), so the home bundle does not carry them.
import type { EnLazy } from './en.lazy';
import type { enLate } from './en.late';

export const en = {
  name: 'Mohammad Hamza',
  location: 'India',

  ui: {
    skip: 'Skip to content',
    skipProjects: 'Skip to projects',
    homeLabel: '{name}, home',
    menu: 'Menu',
    menuClose: 'Close menu',
    hire: 'Hire me',
    arcade: 'Arcade',
    arcadeNew: 'Arcade · NEW',
    newTag: 'NEW',
    passport: 'Passport',
    settings: 'Settings',
    interview: 'Interview framework',
    allProjects: 'All projects',
    resume: 'Resume (PDF)',
    jumpLevel: 'Jump to a level',
    levelsNav: 'Levels',
    footerLevels: 'Footer levels',
    footerArchive: 'Footer archive',
    breadcrumb: 'Breadcrumb',
    level: 'LEVEL',
    pages: { archive: 'ARCHIVE', arcade: 'ARCADE', interview: 'INTERVIEW FRAMEWORK', lost: 'LOST REEL' },
  },

  lang: {
    label: 'Language',
    menuLabel: 'Choose a language',
  },

  /** The six levels, in order: name (nav, menu, footer, label), descriptive heading and the ruler descriptor. */
  levels: [
    { name: 'Spawn', heading: 'Mohammad Hamza, Senior Frontend Engineer', descriptor: 'introduction' },
    { name: 'Origin', heading: 'From running a D2C store to building Web3, ERP and 3D interfaces', descriptor: 'my story' },
    { name: 'Skill Tree', heading: 'Skill tree: React, Next.js, Shopify, Web3, ERP and 3D', descriptor: 'skills and tools' },
    { name: 'Archive', heading: 'Selected projects', descriptor: 'selected projects' },
    { name: 'Career Path', heading: 'Career path: 6+ years of frontend engineering', descriptor: 'career path' },
    { name: 'Open Door', heading: 'Hire a senior frontend developer', descriptor: 'contact' },
  ],
  rulerMark: 'Level {n}: {name}, {descriptor}',
  levelLabel: { full: '{level} {nn} / 06 · {name}', short: '{nn}/06' },

  hero: {
    title: 'Senior Frontend Engineer',
    tagline: 'Engineering Business Impact.',
    lead: 'Results-driven Frontend Engineer with 6+ years of experience building e-commerce platforms, Web3 applications, ERP interfaces and interactive web experiences.',
    focus: 'Focus',
    availability: 'Available for Collaborations',
    remote: 'Remote',
    start: 'Press start',
    skipProjects: 'Skip to projects',
    hire: 'Hire me',
    note: 'This page is a six-level run. Scroll to play, or turn Play mode off in the passport.',
    credits: 'A {name} build · 2020–2026 · {n} reels in the archive',
    portrait: 'Portrait of {name}',
  },

  ticker: { label: 'Skills ticker', pause: 'Pause', play: 'Play', srPause: 'Pause ticker' },

  origin: {
    facts: {
      role: 'Role',
      roleValue: '{title} (current title: {current})',
      experience: 'Experience',
      experienceValue: '6+ years, since January 2020',
      focus: 'Focus',
      focusValue: 'React, Next.js, TypeScript, Shopify (Online Store 2.0, Functions, Checkout Extensions, custom apps), Web3 (Solana, Ethers.js, Wagmi), ERPNext/Frappe, Three.js and GLSL',
      education: 'Education',
      recognition: 'Recognition',
      recognitionValue: '“Promising Newcomer” at ITH Technologies, for quickly ramping up on complex Web3 systems and delivering high-impact frontend solutions',
      basedIn: 'Based in',
      works: 'Works',
      email: 'Email',
    },
    stats: 'Highlights',
    /** Labels of the five highlight numbers, in the order of ABOUT_STATS. */
    statLabels: [
      'years of experience',
      'projects in the archive',
      'shorter load times after merging trading tools into one Next.js CRM',
      'performance gains from SSR/SSG and code splitting',
      'more organic traffic from technical SEO at House of THL',
    ],
  },

  skills: {
    intro: 'Skills as listed on my resume, linked to the projects where they were used.',
    legend: 'How to read the skill marks',
    core: 'core skill',
    working: 'working skill',
    familiar: 'currently learning',
    count: '{n} skills',
    coreCount: '{n} core',
    workingSkills: 'working skills',
    more: 'Show {n} more skills',
    moreOne: 'Show 1 more skill',
    fewer: 'Show fewer skills',
    hide: 'Hide skills',
    showAll: 'Show {n} skills',
    srIn: ' in {title}',
    seenIn: 'Seen in:',
  },

  archive: {
    intro: '{f} tapes on the shelf, {n} in the archive. Open a tape for the full story.',
    full: 'Full archive',
    open: 'Open the archive page',
    pageEyebrow: 'ARCHIVE',
    pageTitle: 'Project archive',
    pageBody: 'All {n} projects, grouped by kind of work: {f} of them are on the shelf on the home page.',
    showGrid: 'Show as grid',
    showShelf: 'Show as shelf',
    status: { live: 'Live', repo: 'Repo', private: 'Private', oop: 'Out of print' },
    approx: '{year} (approx.)',
  },

  earlier: {
    title: 'Earlier work',
    intro: 'Client stores and tools from earlier years. They have no live links, so they have no pages.',
    summary: 'Earlier work · out of print ({n})',
    oop: 'Out of print',
    relatedLink: 'Earlier client work',
    alts: {
      'Louis Cardin': 'Screenshot of the Louis Cardin Shopify homepage: a perfume bottle on a rock in water',
      'Sedef Anatolia': 'Screenshot of the Sedef Anatolia Shopify homepage: a dark perfume bottle with vanilla and ice cream',
      Slurvo: 'Screenshot of the Slurvo website: pet treat exporter homepage with dogs and treats',
      'WanHam Leathers': 'Screenshot of the WanHam Leathers website: a leather craftsman at work and the company name',
      'Bizthon Cursor': 'Screenshot of the code editor window used to build the Bizthon Cursor extension',
    } as Record<string, string>,
  },

  categories: {
    interactive: 'Interactive web',
    ecommerce: 'E-commerce and Shopify',
    web3: 'Web3',
    product: 'Full-stack and Product',
    ai: 'AI and Automation',
    wordpress: 'WordPress and Client',
  },
  /** Project genre labels by English text; tech names stay, so English needs no entries. */
  genres: {} as Record<string, string>,

  career: {
    now: 'Now: {role}, {company}, since {date}, {location}.',
    education: 'Education',
    degree: 'Degree',
    entry: 'Entry',
    present: 'Present',
    award: '“Promising Newcomer” award.',
    related: 'Related projects:',
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    eduLine: '{degree}, {school}, {city}, {year}.',
  },

  contact: {
    lead: 'Whether it’s a storefront, a dashboard, a 3D landing page, an ERP or anything else, let’s connect and talk it through.',
    chip: 'Available for collaborations, remote',
    label: 'Contact',
    copy: 'Copy email',
    copied: 'Email address copied',
    copyFailed: 'Email address selected. Press copy to finish.',
    resume: 'Download resume (PDF)',
    stamp: 'Let’s connect',
    exit: 'EXIT',
    open: 'Open the red door',
    thanks: 'Thanks for playing.',
    elsewhere: 'Elsewhere',
  },

  footer: {
    levels: 'Levels',
    archive: 'Archive',
    elsewhere: 'Elsewhere',
    extras: 'Extras',
    email: 'Email',
    languages: 'Languages',
    icons: 'Technology icons: Simple Icons (CC0), Devicon (MIT); logos are trademarks of their owners.',
    built: 'Set in Inter Tight and Newsreader. Built with React and Vite. © {year} {name}.',
  },

  settings: {
    play: 'Play mode',
    playHint: 'XP, stamps and toasts. Nothing is locked either way.',
    motion: 'Motion',
    motionSystem: 'Off, because your system asks for reduced motion.',
    cursor: 'Classic cursor',
    reset: 'Reset progress',
    resetGroup: 'Confirm reset',
    resetText: 'This clears your XP and stamps on this device.',
    resetYes: 'Yes, reset',
    cancel: 'Cancel',
  },

  passport: {
    title: 'Passport',
    close: 'Close passport',
    intro: 'Your run so far: XP and a stamp for each level. Nothing is locked.',
    frames: '{xp} of {max} frames',
    playOff: ' (Play mode is off, so progress is paused)',
    xpSr: ' Total experience points: {n}.',
    complete: 'Run complete.',
    completeRest: ' All six levels cleared.',
    slot: 'Level {n}, {name}: {status}',
    cleared: 'cleared on {date}',
    notYet: 'not yet',
    arcadeSlot: 'Arcade, Reel Pong champion: {status}',
    won: 'won on {date}',
  },

  xp: {
    fr: 'FR',
    open: 'Open passport, {xp} frames',
    newStamp: ', new stamp',
    title: '{xp} of {max} frames. Open your passport.',
  },

  stamp: {
    rim: 'LEVEL {nn} CLEARED',
    rimArcade: 'REEL PONG CHAMPION',
    emptyLevel: 'Level {n} stamp, not yet earned',
    emptyArcade: 'Reel Pong stamp, not yet earned',
    doneLevel: 'Level {n} cleared',
    doneArcade: 'Reel Pong champion',
  },

  game: {
    toastDoor: 'Let’s connect: pick email or LinkedIn',
    cleared: 'Level {n} cleared. Stamp added to your passport.',
    unlocked: ' Arcade unlocked: Reel Pong.',
  },

  notFound: {
    eyebrow: '404',
    title: 'Lost reel',
    body: 'This tape is not in the archive. It may have been renamed or never existed.',
    home: 'Home',
  },

  meta: {
    homeTitle: 'Mohammad Hamza · Senior Frontend Developer (React, Next.js)',
    homeDescription: 'Senior frontend engineer in India with 6+ years building React and Next.js apps, Shopify storefronts, Web3 dashboards and Three.js sites. Remote.',
    projectsTitle: 'Project archive: React, Shopify, Web3 and 3D work | Mohammad Hamza',
    projectsDescription: '{n} projects by Mohammad Hamza: Shopify checkouts and storefronts, Web3 dashboards and wallets, Three.js sites, Next.js and ERPNext products, WordPress builds.',
    arcadeTitle: 'Arcade: Pong, Brick Breaker, Snake, Dodge | Mohammad Hamza',
    arcadeDescription: 'Play four small games built for this portfolio: Reel Pong, Brick Breaker, Snake and Dodge. Touch, mouse and keyboard supported.',
    interviewTitle: 'Frontend interview questions: React, Next.js, JS | Mohammad Hamza',
    interviewDescription: 'A searchable set of frontend interview questions and short answers on JavaScript, TypeScript, React, Next.js, Angular and Shopify. Answers are in English.',
    notFoundTitle: 'Lost reel | Mohammad Hamza',
    ogAltDefault: 'The hero of the portfolio of Mohammad Hamza, Senior Frontend Engineer: his name and title beside a collage of project prints',
    ogAltProjects: 'Project archive of Mohammad Hamza: Shopify, Web3, 3D and full-stack work',
    ogAltArcade: 'The arcade on the portfolio of Mohammad Hamza: Reel Pong, Brick Breaker, Snake and Dodge',
    ogAltInterview: 'Frontend interview questions on JavaScript, React and Next.js',
    crumbHome: 'Home',
    crumbProjects: 'Projects',
    profileName: 'Mohammad Hamza · Senior Frontend Developer',
    logoCaption: 'Mohammad Hamza logo: the Urdu letter hamza on a green ticket',
    ogLocale: 'en_US',
  },
};

export type Catalogue = typeof en & EnLazy & typeof enLate;
