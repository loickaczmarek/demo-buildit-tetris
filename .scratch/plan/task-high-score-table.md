# Top 10 : logique et sauvegarde localStorage

## Status
todo

## Priority
low

## Parent epic
Cycle de partie et meilleurs scores

## Description
Implémente la partie logique et stockage de `specs/09-high-scores.md` : contenu et tri du tableau (HSC-01..03), qualification et éviction (HSC-04, HSC-05), sauvegarde JSON sous `blockfall.highscores` via une interface de stockage injectable, robuste aux données corrompues et à l'absence de `localStorage` (STO-01..05). Affiche le top 10 sur l'écran ACCUEIL. La saisie des initiales est traitée dans `initials-entry`.

## Acceptance tests
- AC-09.1 — Tableau vide (STO-02, STO-03)
- AC-09.2 — Qualification avec un tableau incomplet (HSC-04)
- AC-09.3 — Score nul (HSC-04)
- AC-09.4 — Tableau plein, score insuffisant (HSC-04)
- AC-09.5 — Tableau plein, nouveau record (HSC-01, HSC-05) — logique d'insertion, initiales fournies directement
- AC-09.6 — Égalité (HSC-03)
- AC-09.9 — Persistance (STO-01, STO-02)
- AC-09.10 — Données corrompues (STO-03)
- AC-09.11 — Stockage indisponible (STO-04)

## Readiness
ready
