# Translation review (master, P14)

Everything below is machine-translated by Claude and flagged `reviewed: false`. Needs a native speaker before launch, Arabic first.

## Arabic (`ar`), highest priority
- `src/content/i18n/ar.ts`: all UI text, level names (الانطلاق, الجذور, شجرة المهارات, الأرشيف, المسار المهني, الباب المفتوح), hero lead and tagline, passport and stamp texts, arcade names and hints (كاسر الطوب, الثعبان, التفادي), cookie banner, meta titles and descriptions.
- `src/content/i18n/projects.ar.ts`: project synopses, roles, highlights, results, experience and profile text.
- `src/content/i18n/llms.ar.ts`: labels of the generated llms files.
- Also check the layout in a real Arabic environment: mixed Latin names inside Arabic lines, the career rail on the right, and the decision to keep the tape shelf and the year ruler left to right.

## German, Spanish, French
- `src/content/i18n/{de,es,fr}.ts`, `projects.{de,es,fr}.ts`, `llms.{de,es,fr}.ts`. Check the gaming wording (levels, tapes, stamps, "Passport") and the genre labels in `genres`.

## Known gaps and differences
- Interview Framework answers and questions (about 300) stay in English on purpose (`lang="en"`); only chrome and topic names are translated. Translating the bodies is a separate job.
- The redesign's translated first profile paragraph omits "Results-driven", and the freelance bullet says "social content" where master's English says "reels/LinkedIn content". Meaning is close, wording is slightly weaker; align if wanted.
- Arcade game names are localised in `de` (Ausweichen), `es` (Rompeladrillos, Serpiente, Esquiva), `fr` (Casse-briques, Serpent, Esquive) and `ar`; `Reel Pong` stays everywhere. Meta descriptions still name the English titles.
