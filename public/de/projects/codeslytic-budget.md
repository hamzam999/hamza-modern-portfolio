# CodesLytic Budget

- Kategorie: Full-Stack und Produkte
- Status: live
- Jahr: 2026
- Auftragsart: Für einen Kunden gebaut
- Rolle: Von mir als alleinigem Entwickler von Anfang bis Ende gebaut, für einen Kunden
- Stack: Next.js, Node.js, PostgreSQL, IndexedDB, Playwright, Docker, GitHub Actions, AWS EC2
- Eingesetzte Tools: Claude Code
- Link: https://app.codeslytic.com
- Seite: https://erhamza.tech/de/projects/codeslytic-budget

Eine Budget-App, die ohne Internet weiterläuft und synchronisiert, sobald man wieder online ist. Sie verwaltet Geld in vielen Währungen, wiederholt monatliche Rechnungen von selbst und teilt geteilte Ausgaben unter Freunden auf, einschließlich der Rückzahlung untereinander per UPI.

## Highlights

- Konten, verschachtelte Kategorien, Mehrwährungsverwaltung, Monatsbudgets mit Warnungen und Prognosen, wiederkehrende Buchungen in einem Hintergrund-Worker (sicher bei Zeitzonen, Sommerzeit und Monatsende)
- Gruppenausgaben im Splitwise-Stil (gleich, exakt, prozentual, nach Anteilen) mit summengenauer Rundung, Schuldenvereinfachung, Ausgleichen und UPI-Ausgleich
- Offline-first-Sync-Engine (IndexedDB, idempotente Outbox, Merge auf Feldebene, Konflikt-Inbox) und installierbare PWA mit WCAG-2.2-Arbeit
- Geld als ganzzahlige Untereinheiten mit gemeinsamem TypeScript-Domänenkern; rotierende Refresh-Tokens, Argon2, CSRF-Prüfungen und mandantenfähige Zugriffskontrolle (Datenisolierung pro Nutzer)
- CI/CD mit GitHub Actions, Docker-Deployment auf AWS EC2 und automatischem Rollback

## Ergebnisse

- Über 1.500 Unit- und Integrationstests und über 160 E2E-Testfälle (vom Inhaber angegeben)

Von Mohammad Hamza: https://erhamza.tech/de
