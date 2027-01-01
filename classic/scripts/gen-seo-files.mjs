// Generates robots.txt, sitemap.xml, llms.txt, llms-full.txt and projects/<slug>.md (plan 9.7).
// Reads the content through the SSR bundle so the files can never drift from the site.
// Round 4: every file is written to dist/ AND to public/ (committed), so a plain `vite build` (or `vite dev`)
// still ships and serves them. scripts/check-budgets.mjs fails when the public/ copy differs from dist/.
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
const S = await import(pathToFileURL(join(root, 'dist-ssr', 'entry-server.js')).href);
const { SITE_URL, PROJECTS, heroImage, fullPageImages, getRouteMeta, getAlternates, englishRoutes, LOCALES, NATIVE_NAME, localePath, packOr } = S;

const pub = join(root, 'public');
const write = (rel, text) => {
  for (const base of [dist, pub]) {
    const file = join(base, rel);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, text.endsWith('\n') ? text : text + '\n');
  }
};

// ---------- helpers ----------
const fmt = (str, vars) => str.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
const xml = (str) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const CATEGORY_ORDER = ['interactive', 'ecommerce', 'web3', 'product', 'ai', 'wordpress'];
/** Pages of a language: absolute URL of an English-route path. */
const pageUrl = (locale, path) => (locale === 'en' && path === '/' ? `${SITE_URL}/` : SITE_URL + localePath(locale, path));
const prefixOf = (locale) => (locale === 'en' ? '' : `/${locale}`);

// ---------- robots.txt ----------
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

// ---------- sitemap.xml ----------
// Every page of every language, each with xhtml:link alternates for all languages plus x-default (English).
const indexable = englishRoutes().filter((r) => r !== '/404');
const lastmod = (r) => {
  if (r === '/' || r === '/projects') return S.CONTENT_UPDATED;
  if (r === '/arcade') return S.ARCADE_UPDATED;
  if (r === '/interview-framework') return S.INTERVIEW_UPDATED;
  return PROJECTS.find((p) => `/projects/${p.slug}` === r).updated;
};
const urls = LOCALES.flatMap((locale) => indexable.map((r) => {
  const slug = r.startsWith('/projects/') ? r.slice('/projects/'.length) : null;
  const imgs = slug ? [heroImage(slug), ...fullPageImages(slug)].filter(Boolean) : [];
  return [
    '  <url>',
    `    <loc>${xml(pageUrl(locale, r))}</loc>`,
    `    <lastmod>${lastmod(r)}</lastmod>`,
    ...getAlternates(r).map((a) => `    <xhtml:link rel="alternate" hreflang="${a.locale}" href="${xml(a.href)}"/>`),
    ...imgs.map((img) => `    <image:image><image:loc>${xml(img.url)}</image:loc></image:image>`),
    '  </url>',
  ].join('\n');
}));
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`,
);
for (const l of LOCALES) if (getRouteMeta(localePath(l, '/')).robots === 'noindex') throw new Error('home must be indexable');

// ---------- llms.txt, llms-full.txt and /projects/<slug>.md, one set per language ----------
const generated = []; // every llms/md text, for the content guards
for (const locale of LOCALES) {
  const { t, d } = packOr(locale);
  const L = S.LLMS[locale];
  const prefix = prefixOf(locale);
  const PROFILE = S.localizeProfile(d);
  const EXPERIENCES = S.localizeExperiences(d);
  const SKILL_BRANCHES = S.localizeBranches(d);
  const EARLIER = S.localizeEarlier(d);
  const projects = PROJECTS.map((p) => S.localizeProject(p, d, t));
  const url = (slug) => pageUrl(locale, `/projects/${slug}`);
  const home = pageUrl(locale, '/');
    const MONTHS = t.career.months;
  const ym = (v) => (v === null ? L.present : `${MONTHS[Number(v.slice(5, 7)) - 1]} ${v.slice(0, 4)}`);
  const span = (e) => `${ym(e.start)}–${ym(e.end)}`;
  const yearOf = (p) => (p.year ? (p.yearStatus === 'confirmed' ? p.year : fmt(L.approx, { year: p.year })) : L.yearUnknown);
  const externalLink = (p) => (p.link.kind === 'live' || p.link.kind === 'repo' ? p.link.url : null);
  const statusOf = (p) => L.statuses[p.link.kind];
  const count = L.countWords[PROJECTS.length] ?? String(PROJECTS.length);
  const role = PROFILE.currentRole.replace(/ \(Freelance\)$/, '').replace(/ \((?:freelance|Freelance)\)$/i, '');
  const summary = fmt(L.summary, { name: t.name, title: PROFILE.title, location: t.location, role });

  function projectBody(p, level) {
    const h = '#'.repeat(level);
    const lines = [];
    lines.push(`- ${L.category}: ${[t.categories[p.category], ...(p.secondaryCategories ?? []).map((c) => t.categories[c])].join('; ')}`);
    lines.push(`- ${L.status}: ${statusOf(p)}`);
    lines.push(`- ${L.year}: ${yearOf(p)}`);
    lines.push(`- ${L.engagement}: ${p.engagement}`);
    if (p.role) lines.push(`- ${L.role}: ${p.role}`);
    lines.push(`- ${L.stack}: ${p.stack.join(', ')}`);
    if (p.tools?.length) lines.push(`- ${L.tools}: ${p.tools.join(', ')}`);
    lines.push(`- ${L.link}: ${externalLink(p) ?? L.none}`);
    lines.push(`- ${L.page}: ${url(p.slug)}`);
    const out = [lines.join('\n'), '', p.synopsis];
    if (p.subtitle) out.splice(1, 0, '', `_${p.subtitle}_`);
    if (p.highlights?.length) out.push('', `${h} ${L.highlights}`, '', p.highlights.map((x) => `- ${x}`).join('\n'));
    if (p.productScope?.length) out.push('', `${h} ${L.scope}`, '', p.productScope.map((x) => `- ${x}`).join('\n'));
    if (p.claims?.length) out.push('', `${h} ${L.results}`, '', p.claims.map((c) => `- ${c.text.charAt(0).toUpperCase()}${c.text.slice(1)} (${L.ownerReported})`).join('\n'));
    return out.join('\n');
  }

  const careerLine = [...EXPERIENCES].reverse().map((e) => `${e.role}${e.id === 'founder' || e.id === 'freelance' ? '' : ` ${L.at} ${e.company}`} (${span(e)})`).join('; ');
  const skillTitles = SKILL_BRANCHES.filter((b) => b.id !== 'learning-backend').map((b) => b.title).join(', ');
  const learning = SKILL_BRANCHES.find((b) => b.id === 'learning-backend');
  const learningNames = learning ? learning.nodes.map((n) => n.name).join(', ') : '';
  const statusSuffix = (p) => {
    const text = p.seo.llmsSummary.toLowerCase();
    if (p.link.kind === 'private') return /private|privat|privé|privado|خاص/.test(text) ? '' : `; ${L.privateSuffix}`;
    if (p.link.kind === 'offline') return /shut down|shut-down|offline|eingestellt|cerrad|fermé|ferm|متوقف|cese/.test(text) ? '' : `; ${L.shutSuffix}`;
    return '';
  };
  const sections = CATEGORY_ORDER.map((cat) => {
    const items = projects.filter((p) => p.category === cat);
    if (!items.length) return '';
    const list = items.map((p) => `- [${p.title}](${url(p.slug)}): ${p.seo.llmsSummary.replace(/\.$/, '')}${statusSuffix(p)}`).join('\n');
    return `## ${fmt(L.projectsIn, { category: t.categories[cat] })}\n\n${list}\n`;
  }).filter(Boolean).join('\n');

  const edu = `${PROFILE.education.degree}, ${PROFILE.education.school}, ${PROFILE.education.city}, ${PROFILE.education.year}`;
  const llms = `# ${t.name}

> ${summary}

${L.intro}

## ${L.about}

- [${L.profileLink}](${home}#level-origin): ${fmt(L.profileDesc, { education: edu })}
- [${L.careerLink}](${home}#level-career): ${careerLine}
- [${L.skillsLink}](${home}#level-skills): ${skillTitles}${learningNames ? `; ${fmt(L.learning, { names: learningNames })}` : ''}
- [${L.contactLink}](${home}#level-contact): ${fmt(L.contactDesc, { email: PROFILE.email })}

${sections}
## ${L.optional}

- [${L.archive}](${pageUrl(locale, '/projects')}): ${fmt(L.archiveDesc, { names: EARLIER.map((e) => e.name).join(', ') })}
- [${t.ui.interview}](${pageUrl(locale, '/interview-framework')}): ${t.meta.interviewDescription}
- [${L.arcadeLink}](${pageUrl(locale, '/arcade')}): ${L.arcadeDesc}
- [${L.fullText}](${SITE_URL}${prefix}/llms-full.txt)
- [GitHub](${PROFILE.links.github})
- [LinkedIn](${PROFILE.links.linkedin})
${LOCALES.map((l) => `- [${NATIVE_NAME[l]}](${pageUrl(l, '/')}) (${l})`).join('\n')}
`;
  write(`${prefix}/llms.txt`.replace(/^\//, ''), llms);

  const career = [...EXPERIENCES].reverse().map((e) =>
    `### ${e.role}, ${e.company} (${span(e)})${e.location ? `\n\n${L.location}: ${e.location}` : ''}\n\n${e.details.map((x) => `- ${x}`).join('\n')}`,
  ).join('\n\n');
  const skills = SKILL_BRANCHES.map((b) => {
    const names = b.nodes.map((n) => n.name).join(', ');
    const seen = b.evidence.map((e) => (e.startsWith('experience:') ? EXPERIENCES.find((x) => x.id === e.slice(11))?.company : projects.find((p) => p.slug === e)?.title)).filter(Boolean);
    return `- ${b.title}: ${names}${seen.length ? `. ${L.seenIn}: ${seen.join(', ')}.` : ''}`;
  }).join('\n');
  const projectSections = projects.map((p) => `## ${p.title}\n\n${projectBody(p, 3)}`).join('\n\n');
  const earlier = EARLIER.map((e) => `### ${e.name}\n\n${e.year} · ${e.context}. ${e.description}\n\n${L.stack}: ${e.stack.join(', ')}. ${L.stillOnline}`).join('\n\n');
  const full = `# ${t.name}

> ${summary}

## ${L.quickFacts}

- ${L.role}: ${PROFILE.title}; ${L.currently} ${PROFILE.currentRole}
- ${L.location}: ${t.location}
- ${L.experience}: ${L.experienceValue}
- ${L.education}: ${edu}
- ${L.recognition}: ${PROFILE.award}
- ${L.focus}: ${L.focusValue}
- ${L.website}: ${home}

## ${L.profile}

${PROFILE.summary.join('\n\n')}

## ${L.career}

${career}

## ${L.skills}

${skills}

# ${L.projects}

${fmt(L.projectsNote, { count })}

${projectSections}

## ${L.earlier}

${earlier}

## ${L.contact}

- Email: ${PROFILE.email}
- LinkedIn: ${PROFILE.links.linkedin}
- GitHub: ${PROFILE.links.github}

${fmt(L.generated, { date: S.CONTENT_UPDATED })}
`;
  write(`${prefix}/llms-full.txt`.replace(/^\//, ''), full);
  for (const p of projects) {
    const md = `# ${p.title}\n\n${projectBody(p, 2)}\n\n${fmt(L.by, { name: t.name })}: ${home}\n`;
    write(`${prefix}/projects/${p.slug}.md`.replace(/^\//, ''), md);
    generated.push(md);
  }
  generated.push(llms, full);
}

// Drop project .md files of projects that no longer exist (public/ is committed).
for (const base of ['', ...LOCALES.filter((l) => l !== 'en')]) {
  const dir = join(pub, base, 'projects');
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir)) {
    if (f.endsWith('.md') && !PROJECTS.some((p) => `${p.slug}.md` === f)) rmSync(join(dir, f));
  }
}

// ---------- content guards ----------
const all = generated.join('\n');
const bad = [];
if (/\+91|\b\d{10}\b|9919/.test(all)) bad.push('phone-number pattern in generated text');
if (/Valerie|SkyAI/i.test(all)) bad.push('Valerie or SkyAI in generated text');
if (/ERC-?(721|1155)[^.]{0,40}\bon (Sui|Solana)/i.test(all)) bad.push('ERC standard claimed on Sui or Solana');
if (bad.length) {
  console.error(`gen-seo-files: FAILED: ${bad.join('; ')}`);
  process.exit(1);
}
console.log(`seo files: robots.txt, sitemap.xml (${urls.length} urls), llms.txt and llms-full.txt and ${PROJECTS.length} project .md in each of ${LOCALES.length} languages`);
