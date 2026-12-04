# CodesLytic Budget

- Catégorie: Full-stack et produits
- Statut: en ligne
- Année: 2026
- Type de mission: Construite pour un client
- Rôle: Construite par moi de bout en bout en tant que seul développeur, pour un client
- Stack: Next.js, Node.js, PostgreSQL, IndexedDB, Playwright, Docker, GitHub Actions, AWS EC2
- Outils utilisés: Claude Code
- Lien: https://app.codeslytic.com
- Page: https://erhamza.tech/fr/projects/codeslytic-budget

Une application de budget qui continue de fonctionner sans internet et se synchronise au retour de la connexion. Elle suit l’argent en plusieurs devises, répète seule les factures mensuelles et répartit les dépenses partagées entre amis, y compris le remboursement entre eux par UPI.

## Points forts

- Comptes, catégories imbriquées, suivi multidevise, budgets mensuels avec alertes et projections, transactions récurrentes sur un worker en arrière-plan (fiables avec les fuseaux horaires, l’heure d’été et les fins de mois)
- Dépenses de groupe à la Splitwise (égales, exactes, en pourcentage, par parts) avec arrondi respectant la somme exacte, simplification des dettes, règlements et règlement par UPI
- Moteur de synchronisation offline first (IndexedDB, boîte d’envoi idempotente, fusion au niveau des champs, boîte de conflits) et PWA installable avec un travail sur WCAG 2.2
- Montants stockés en unités mineures entières avec un noyau de domaine TypeScript partagé ; jetons de rafraîchissement rotatifs, Argon2, contrôles CSRF et contrôle d’accès multi-tenant (isolation des données par utilisateur)
- CI/CD avec GitHub Actions et déploiement Docker sur AWS EC2 avec retour arrière automatique

## Résultats

- Plus de 1 500 cas de test unitaires et d’intégration et plus de 160 cas de test E2E (indiqué par le propriétaire)

Par Mohammad Hamza: https://erhamza.tech/fr
