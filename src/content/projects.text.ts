import type { OwnerClaim, ProjectSeo } from '../types/content';
import type { ProjectSlug } from './projects.core';

/** The long English case-study text of every project (loaded by the project page, the SEO build and the scripts, not by the home page). */
export interface ProjectLongText {
  synopsis: string;
  engagement: string;
  role: string | null;
  highlights?: readonly string[];
  claims?: readonly OwnerClaim[];
  productScope?: readonly string[];
  seo: ProjectSeo;
  flags?: readonly string[];
}

export const PROJECT_TEXT: Record<ProjectSlug, ProjectLongText> = {
  navig: {
    synopsis: 'A visually rich website for a crypto and AI intelligence product. As you scroll, a 3D scene of 25,000+ glowing particles reshapes itself into ocean waves, waterfalls and data streams, and it runs at 144 frames per second.',
    engagement: 'Freelance client project',
    role: 'Sole frontend developer. Owned the frontend architecture and design direction from an abstract product brief.',
    highlights: [
      'Cinematic 3D scroll-driven web experience, built around a GPU-driven particle scene',
      'Procedural shader-based visual states and WebGL blending work',
    ],
    claims: [
      { text: '25,000+ GPU-driven particles at 144 FPS', source: 'resume' },
    ],
    seo: {
      title: 'NAVIG: Three.js and GLSL particle website | Mohammad Hamza',
      description: 'NAVIG, a scroll-driven Three.js and GLSL website for a crypto and AI product: 25,000+ particles morph into waves and data streams. Built by Mohammad Hamza.',
      llmsSummary: 'Scroll-driven Three.js and GLSL website with 25,000+ GPU-driven particles at 144 FPS.',
      schemaType: 'CreativeWork',
    },
  },
  'codeslytic-budget': {
    synopsis: 'A budgeting app that keeps working without internet and syncs when you are back online. It tracks money in many currencies, repeats monthly bills on its own, and splits shared expenses between friends, including paying each other back through UPI.',
    engagement: 'Built for a client',
    role: 'Built end to end by me as the sole developer, for a client',
    highlights: [
      'Accounts, nested categories, multi-currency tracking, monthly budgets with alerts and projections, recurring transactions on a background worker (time zones, DST, month-end safe)',
      'Splitwise-style group expenses (equal, exact, percentage, share) with exact-sum rounding, debt simplification, settlements and UPI settle-up',
      'Offline-first sync engine (IndexedDB, idempotent outbox, field-level merge, conflict inbox) and an installable PWA with WCAG 2.2 work',
      'Money stored as integer minor units with a shared TypeScript domain core; rotating refresh tokens, Argon2, CSRF checks and multi-tenant access control (per-user data isolation)',
      'GitHub Actions CI/CD with Docker deploy to AWS EC2 and automatic rollback',
    ],
    claims: [
      { text: '1,500+ unit/integration and 160+ E2E test cases', source: 'resume' },
    ],
    seo: {
      title: 'CodesLytic Budget: offline-first Next.js app | Mohammad Hamza',
      description: 'CodesLytic Budget: an offline-first Next.js budgeting app with multi-currency, recurring bills and UPI expense splitting, covered by 160+ end-to-end tests.',
      llmsSummary: 'Offline-first Next.js budgeting app with multi-currency tracking, UPI expense splitting and 160+ E2E tests.',
      schemaType: 'SoftwareApplication',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
    },
  },
  lammles: {
    synopsis: 'Changes to the checkout of Lammle’s Shopify store. It checks the customer’s details before they pay and adjusts which delivery and payment options show up.',
    engagement: 'Client: Lammle’s',
    role: 'Sole developer for the checkout work',
    highlights: [
      'A Shopify Checkout Extension with checkout form validation',
      'Delivery and payment options customised via Shopify Functions',
    ],
    seo: {
      title: 'Lammle’s: Shopify checkout extensions | Mohammad Hamza',
      description: 'Shopify checkout extensions and Shopify Functions for Lammle’s: validating customer details and tailoring delivery and payment options before payment.',
      llmsSummary: 'Shopify Checkout Extension with form validation and Shopify Functions for delivery and payment options.',
      schemaType: 'CreativeWork',
    },
  },
  gesim: {
    synopsis: 'The first MVP of GeSIM, a Web3 app for global eSIM mobile data. I built the web app in React, mainly the blockchain integration: wallet connection, purchases, transactions and their status. I also worked on blockchain integration in the React Native mobile app. The web app is live; the mobile app is not published.',
    engagement: 'Freelance for the GeSIM team',
    role: 'Built the first MVP (the web app) in React, mainly the blockchain integration: transactions, their status, purchases and wallet connection. Also worked on the blockchain integration of the React Native mobile app.',
    highlights: [
      'Web MVP live at gesim.xyz; the React Native mobile app is not published',
    ],
    productScope: [
      'Global eSIM mobile data across 190+ countries without traditional carrier ID requirements',
      'Built-in VPN, virtual numbers, global spending cards, and access to global and tokenized markets',
    ],
    seo: {
      title: 'GeSIM: Web3 eSIM web MVP in React | Mohammad Hamza',
      description: 'GeSIM Web3 eSIM MVP: wallet connection, purchases and transaction status built in React for the web app, plus blockchain work in the React Native mobile app.',
      llmsSummary: 'Web3 eSIM MVP: wallet connection, purchases and transaction status in React and React Native.',
      schemaType: 'SoftwareApplication',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web',
    },
  },
  'studio-solyn': {
    synopsis: 'The website of Studio Solyn, a contemporary product design studio for furniture, lighting and functional objects, was first built for desktop only. I designed and built all the mobile screens for the whole website in Framer.',
    engagement: 'Client',
    role: 'Designed and built, in Framer, all the mobile screens of the whole website',
    productScope: [
      'The studio’s work blends material experimentation, geometric forms and craftsmanship',
    ],
    seo: {
      title: 'Studio Solyn: mobile design for a Framer site | Mohammad Hamza',
      description: 'Mobile screens designed and built in Framer by Mohammad Hamza for Studio Solyn, a product design studio’s website that was originally desktop only.',
      llmsSummary: 'Mobile screens designed and built in Framer for a product design studio’s website.',
      schemaType: 'CreativeWork',
    },
  },
  'dex-cex-multisig-wallet': {
    synopsis: 'Live trading screens for crypto exchanges that show prices as they change, and a multi-signature smart-contract wallet in the style of Safe (formerly Gnosis Safe) that requires approvals from a set minimum number of owners (such as 2 of 3) before any transaction runs. It removes single points of failure for individuals, teams and DAOs managing digital assets on Ethereum and compatible chains.',
    engagement: 'Employer: ITH Technologies',
    role: 'Frontend developer in a team. Built DEX & CEX trading dashboards with real-time data and wallet integrations; integrated Solana exchanges (Raydium SDK, SPL tokens, RPCs). Developed a multi-signature wallet with secure transaction workflows; worked with Node.js backend services and APIs alongside the frontend.',
    highlights: [
      'Real-time DEX and CEX trading dashboards with wallet integrations',
      'Solana exchange integrations (Raydium SDK, SPL tokens, RPCs)',
      'A multi-signature wallet with secure transaction workflows',
    ],
    seo: {
      title: 'DEX/CEX dashboards and multi-sig wallet | Mohammad Hamza',
      description: 'Real-time DEX and CEX trading dashboards and a multi-signature wallet frontend built with React, Next.js, Ethers.js, Wagmi and the Raydium SDK. Private work.',
      llmsSummary: 'Private work: real-time DEX and CEX trading dashboards and a multi-signature wallet frontend.',
      schemaType: 'CreativeWork',
    },
  },
  'nighat-ahmad-official': {
    synopsis: 'An online store for an external fashion brand that sells to customers in India and abroad. I customised the Shopify theme and added features, keeping it fast and right on a phone.',
    engagement: 'Client: an external fashion brand',
    role: 'Customised the Shopify theme and added features',
    seo: {
      title: 'Nighat Ahmad Official: Shopify fashion store | Mohammad Hamza',
      description: 'Nighat Ahmad Official: a fast, mobile-first Shopify Online Store 2.0 storefront on Dawn for a fashion brand selling in India and abroad.',
      llmsSummary: 'Fast, mobile-first Shopify Online Store 2.0 storefront on Dawn for a fashion brand.',
      schemaType: 'CreativeWork',
    },
  },
  'unified-trading-crm': {
    synopsis: 'Several separate trading tools built on Angular were merged into one Next.js CRM, with multi-tenant access control so each client account sees only what it should. Load times dropped by 35%, and performance improved by 30 to 50% with SSR/SSG and code splitting.',
    engagement: 'Employer: ITH Technologies',
    role: 'Developer in a team. Merged multiple trading platforms into one Next.js CRM with multi-tenant access control, reducing load times by 35%.',
    claims: [
      { text: 'reducing load times by 35%', source: 'resume' },
      {
        text: 'Improved performance by 30-50% using SSR/SSG and code splitting',
        source: 'resume',
      },
    ],
    seo: {
      title: 'Angular to Next.js trading CRM | Mohammad Hamza',
      description: 'Several Angular trading tools merged into one Next.js CRM with multi-tenant access control, cutting load times by 35%. Private client project by Mohammad Hamza.',
      llmsSummary: 'Private work: Angular trading tools merged into one Next.js CRM, load times down 35%.',
      schemaType: 'CreativeWork',
    },
  },
  'nft-marketplace': {
    synopsis: 'A marketplace, similar to OpenSea, where creators make, buy and sell digital collectibles. It used ERC-721 and ERC-1155 contracts on Base, with Sui and Solana supported alongside. It had minting and trading flows, lazy minting (listing an item before it is minted), auctions and fixed-price sales, and creator dashboards, and the platform covered the network fee when creators minted. I was the main frontend developer and led the blockchain integration of the smart contracts, which were written by others. The project has since shut down.',
    engagement: 'Employer: ITH Technologies',
    role: 'Main frontend developer, leading the blockchain integration of the smart contracts. The contracts were written by others.',
    highlights: [
      'Marketplace supporting ERC-721 and ERC-1155 with minting and trading flows',
      'Lazy minting, auctions and creator dashboards',
    ],
    seo: {
      title: 'NFT marketplace on Base, Sui and Solana | Mohammad Hamza',
      description: 'An NFT marketplace with ERC-721 and ERC-1155 contracts on Base plus Sui and Solana support: lazy minting, auctions, creator dashboards. Now shut down.',
      llmsSummary: 'Shut-down NFT marketplace: ERC-721 and ERC-1155 on Base, plus Sui and Solana; lazy minting and auctions.',
      schemaType: 'CreativeWork',
    },
    flags: [
      'Never claim ERC standards on Sui or Solana',
      'Contracts were written by others',
    ],
  },
  'berbanto-atelier': {
    synopsis: 'Eleven new features for a client’s online store, such as category carousels, popups and a tilted scrolling banner. The store owner can edit all of them from Shopify’s visual editor.',
    engagement: 'Client',
    role: 'Built eleven features for the store, all editable in Shopify’s theme editor',
    claims: [
      { text: 'Eleven new features', source: 'csv' },
    ],
    seo: {
      title: 'Shopify Atelier theme customization | Mohammad Hamza',
      description: 'Eleven custom features for a Shopify store on the Atelier theme, from category carousels to a tilted scrolling banner, all editable in the theme editor.',
      llmsSummary: 'Eleven custom features for a Shopify store on the Atelier theme, editable in the theme editor.',
      schemaType: 'CreativeWork',
    },
  },
  hefashion: {
    synopsis: 'A full Shopify store build for a multi-brand fashion store, including customer reviews and popularity notices on products.',
    engagement: 'Client',
    role: 'Full store build on Shopify',
    seo: {
      title: 'HE Fashion: Shopify fashion store build | Mohammad Hamza',
      description: 'A full Shopify store build for HE Fashion, a multi-brand fashion store, with customer reviews and product popularity notices, built with Liquid and GraphQL.',
      llmsSummary: 'Full Shopify store build for a multi-brand fashion store: reviews and popularity notices.',
      schemaType: 'CreativeWork',
    },
  },
  'downtowns-fashion': {
    synopsis: 'A full Shopify store build for Downtowns Fashion, a multi-brand fashion store.',
    engagement: 'Client',
    role: 'Full store build on Shopify',
    seo: {
      title: 'Downtowns Fashion: Shopify store build | Mohammad Hamza',
      description: 'Downtowns Fashion: a full Shopify store build for a multi-brand fashion store, delivered by Mohammad Hamza as a freelance frontend and Shopify developer.',
      llmsSummary: 'Full Shopify store build for a multi-brand fashion store.',
      schemaType: 'CreativeWork',
    },
  },
  'erpnext-manufacturing': {
    synopsis: 'A custom app built on ERPNext that replaced a factory’s manual production tracking by reproducing the existing workflow. It records what goes into each product, the work orders and how much each worker made, then creates the weekly payment vouchers for labourers. It is in daily use at the factory.',
    engagement: 'Client; in daily use at the factory',
    role: 'Sole developer. Mapped the client’s manual production workflow, then built a custom frontend app to replace it using native backend APIs and functions.',
    highlights: [
      'Custom doctypes and workflows for BOM, work orders and production tracking',
      'Payment voucher generation for weekly completed quantities for labourers',
      'Docker-based ERPNext environment with GitHub Actions CI/CD',
    ],
    seo: {
      title: 'ERPNext customization for manufacturing | Mohammad Hamza',
      description: 'A custom ERPNext app that replaced a factory’s manual production tracking: bills of materials, work orders, worker output and weekly labour vouchers.',
      llmsSummary: 'Private work: custom ERPNext app replacing manual production tracking in a factory.',
      schemaType: 'CreativeWork',
    },
    flags: ['Next.js appears in the CSV only, not in the resume'],
  },
  'agent-workflows': {
    synopsis: 'A team of AI assistants for marketing chores: finding leads, drafting social posts and scouting jobs. A control panel runs them, customer details live in a self-hosted ERPNext CRM, and every output is approved by a person before it goes out. Still in testing, for internal use.',
    engagement: 'Own work',
    role: 'Owner: designed, built and operate it',
    seo: {
      title: 'Agent Workflows: AI agents for marketing | Mohammad Hamza',
      description: 'A team of AI agents for marketing chores, run from a control panel with a self-hosted CRM and human approval of every output. Built with n8n and ERPNext.',
      llmsSummary: 'Private work: AI agents for lead generation and social content with human approval, built with n8n and ERPNext.',
      schemaType: 'CreativeWork',
    },
  },
  'promenade-medulin': {
    synopsis: 'A website for a holiday property in Medulin, Croatia, available in five languages, built on WordPress with the Kadence theme and a custom child theme on top of it.',
    engagement: 'Direct client (the property owner)',
    role: 'Built the whole site: Kadence theme with a custom child theme, a custom plugin, custom post types and JSON translations in five languages',
    seo: {
      title: 'Promenade Medulin: multilingual WordPress site | Mohammad Hamza',
      description: 'A five-language WordPress website for a holiday property in Medulin, Croatia, built on Kadence with a custom child theme, custom plugin and post types.',
      llmsSummary: 'Five-language WordPress site for a holiday property in Medulin, Croatia, on Kadence with a custom child theme.',
      schemaType: 'CreativeWork',
    },
  },
  bookease: {
    synopsis: 'A booking plugin for WordPress sites. Hotels, restaurants and clinics let customers pick a free time slot, get confirmation emails, and cancel or reschedule from a link. Staff can export bookings to CSV. It is installable from GitHub: download it and install it.',
    engagement: 'Client',
    role: 'Built for a client',
    seo: {
      title: 'BookEase: WordPress booking plugin | Mohammad Hamza',
      description: 'BookEase, a WordPress booking plugin in PHP 8: free-slot selection, confirmation emails, self-service cancel and reschedule, and CSV export for staff.',
      llmsSummary: 'WordPress booking plugin in PHP 8 with free-slot selection, confirmation emails and CSV export.',
      schemaType: 'SoftwareApplication',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'WordPress',
    },
  },
  motiongrid: {
    synopsis: 'A one-page showcase of 12 projects that a design agency attaches to its client proposals.',
    engagement: 'Paid job for a design agency',
    role: 'Built the page',
    seo: {
      title: 'MotionGrid: agency showcase page in React | Mohammad Hamza',
      description: 'MotionGrid: a one-page React showcase of 12 projects that a design agency attaches to its client proposals, with CSS marquee animation.',
      llmsSummary: 'One-page React showcase of 12 projects for a design agency, with CSS marquee animation.',
      schemaType: 'CreativeWork',
    },
  },
  muftimaaz: {
    synopsis: 'A website for an Islamic scholar with YouTube channel integration and YouTube API caching to reduce API calls, plus audio streaming through Cloudflare R2.',
    engagement: 'Volunteer and community work (unpaid)',
    role: 'Built the website',
    seo: {
      title: 'Muftimaaz.com: Next.js site with YouTube API | Mohammad Hamza',
      description: 'Muftimaaz.com: a Next.js website for an Islamic scholar with YouTube channel integration, API caching and audio streaming from Cloudflare R2.',
      llmsSummary: 'Next.js website for an Islamic scholar with YouTube API caching and audio streaming from Cloudflare R2.',
      schemaType: 'CreativeWork',
    },
  },
};
