# Puits, pièces, apparition et tirage

## Status
done

## Priority
high

## Parent epic
Cœur de jeu pur

## Description
Implémente `specs/01-board-and-pieces.md` dans le cœur pur : puits 10×20 (BRD-01..03), les 7 pièces et leurs boîtes englobantes (PCE-01..03), positions d'apparition (SPN-01..04), tirage uniforme avec générateur injectable (RNG-01..03).
Note : AC-01.5 suppose un verrouillage (task `gravity-drops-and-lock`) ; ici il est couvert via la fonction « faire apparaître la pièce suivante », puis revérifié bout en bout dans la task 4.

## Acceptance tests
- AC-01.1 — Puits vide au démarrage (BRD-01, BRD-03)
- AC-01.2 — Apparition d'une pièce T (PCE-02, SPN-01, SPN-02)
- AC-01.3 — Apparition d'une pièce I (SPN-01, SPN-03)
- AC-01.4 — Apparition d'une pièce O (SPN-01)
- AC-01.5 — Tirage déterministe (RNG-02, RNG-03)
- AC-01.6 — Distribution uniforme (RNG-01)

## Readiness
ready
