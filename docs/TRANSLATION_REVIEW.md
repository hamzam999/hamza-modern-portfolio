# Translation review (P12)

Every non-English text was machine-translated by Claude and is flagged `// machine-translated by Claude, reviewed: false` at the top of its file, with a `reviewed` object (set the flags to `true` once a native speaker has signed off; `src/content/i18n/i18n.test.ts` checks the header and the flag exist).

## Arabic first (right to left, highest risk)

Files: `src/content/i18n/ar.ts` (UI and home copy), `src/content/i18n/projects.ar.ts` (projects, earlier work, experience, skills, profile), `src/content/i18n/llms.ar.ts` (llms.txt labels).

Most visible strings, in order of importance:
1. Hero: name `محمد حمزة`, role line, lead sentence with the three highlighted phrases, accent line, calls to action (`hero` in ar.ts).
2. Process: the six steps (`how`), with titles and the highlighted phrases.
3. Contact and call to action: `contact`, the header "Hire me" (`وظّفني`) and the arcade teaser.
4. Footer and navigation: `ui.nav`, `ui.footer`, `ui.sections`, language switcher labels.
5. About facts and highlight labels (`about`), skill category titles, the six project one-liners shown on the home page.
6. Project pages: synopsis, role and highlight texts in `projects.ar.ts` (check that no claim became stronger, numbers unchanged).

Checks the reviewer should make: plural forms of counts (kept neutral on purpose), Arabic comma and question mark usage, tone (professional, first person), brand and tech names left in Latin script.

## German, Spanish, French

Same structure: `de.ts`, `es.ts`, `fr.ts`, `projects.<lang>.ts`, `llms.<lang>.ts`. German uses the formal "Sie", French "vous", Spanish "tú" in calls to action. Review the same strings in the same order (hero, process, contact, footer, then project texts).

## Not translated

OG share images (`public/og/*.png`) are English only; project names, company names, tech names, URLs and numbers are the same in every language.
