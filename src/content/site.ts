// Structure of the home page and the shell: ids, links, tones, slugs. Every visible string lives in the catalogue
// (src/content/i18n/en.ts and the other languages); this file holds what is the same in every language.
import { PROFILE } from './profile';

export type { Rich } from '../i18n/types';

export const RESUME_AVAILABLE = false; // flip when public/resume.pdf (phone-free export) exists
export const MAILTO = `mailto:${PROFILE.email}?subject=Project%20enquiry`;
export const LLMS_PATH = '/llms.txt';

export const NAV = [
  { key: 'work', href: '/projects' },
  { key: 'how', href: '/#how' },
  { key: 'contact', href: '/#contact' },
  { key: 'arcade', href: '/arcade' },
] as const;

/** `aria-current` value for a nav link: Work covers /projects and below, Arcade is /arcade only. */
export const navCurrent = (href: string, path: string) => ((href === '/projects' && path.startsWith('/projects')) || (href === '/arcade' && path === '/arcade') ? 'page' : undefined);

export const HIRE = { href: '/#contact' } as const;

/** Owner-unconfirmed lines render only in the dev server (or when this flag is set). */
export const SHOW_PLACEHOLDERS: boolean = Boolean(import.meta.env?.DEV);
/** The text of a placeholder line when it may be shown, else null. */
export const shown = (text: string): string | null => (SHOW_PLACEHOLDERS ? text : null);

/** Section anchors, in page order: the dots nav and the top bar read this list (labels: `t.ui.sections`). */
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

export const HERO = {
  chips: ['React', 'Next.js', 'Three.js / GLSL', 'Shopify', 'Web3'],
  ctaPrimary: { href: '#contact' },
  ctaSecondary: { href: '#work' },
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
  tone: 'mint' | 'aqua' | 'butter' | 'cream' | 'lilac';
  span: 2 | 3;
  /** The project the back face shows a capture of (a slug in projects.ts). */
  slug: string;
}
export const BUILD_CARDS: readonly BuildCard[] = [
  { id: 'web-3d', slug: 'navig', tone: 'mint', span: 3 },
  { id: 'shopify', slug: 'berbanto-atelier', tone: 'aqua', span: 3 },
  { id: 'offline', slug: 'codeslytic-budget', tone: 'butter', span: 2 },
  { id: 'web3', slug: 'gesim', tone: 'cream', span: 2 },
  { id: 'erp', slug: 'erpnext-manufacturing', tone: 'lilac', span: 2 },
];

export interface WorkCard {
  slug: string;
  tags: readonly string[];
  /** Intrinsic size of the full-page capture, so the image box is known before it loads. */
  w: number;
  h: number;
}
export const WORK_CARDS: readonly WorkCard[] = [
  { slug: 'navig', tags: ['Three.js', 'GLSL', 'GSAP'], w: 860, h: 4181 },
  { slug: 'codeslytic-budget', tags: ['Next.js', 'PostgreSQL', 'IndexedDB'], w: 1200, h: 5833 },
  { slug: 'lammles', tags: ['Shopify Functions', 'Checkout UI'], w: 1200, h: 5833 },
  { slug: 'gesim', tags: ['React', 'Web3'], w: 1200, h: 5833 },
];

export const HOW_COLORS = ['blue', 'peach', 'lilac', 'aqua', 'mint', 'cream'] as const;

export const CONTACT_LINKS = {
  email: PROFILE.email,
  mailto: MAILTO,
  linkedin: PROFILE.links.linkedin,
  github: PROFILE.links.github,
} as const;

export const ARCADE_HREF = '/arcade';

export const FOOTER_LINKS = [
  { key: 'allProjects', href: '/projects', kind: 'internal' },
  { key: 'arcade', href: '/arcade', kind: 'internal' },
  { key: 'email', href: `mailto:${PROFILE.email}`, kind: 'plain' },
  { key: 'linkedin', href: PROFILE.links.linkedin, kind: 'external' },
  { key: 'github', href: PROFILE.links.github, kind: 'external' },
  { key: 'llms', href: LLMS_PATH, kind: 'plain' },
] as const;
