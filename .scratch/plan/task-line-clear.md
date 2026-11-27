# Suppression des lignes complètes

## Status
todo

## Priority
high

## Parent epic
Cœur de jeu pur

## Description
Implémente `specs/05-line-clear.md` : détection après verrouillage (CLR-01, CLR-02), suppression simultanée de 1 à 4 lignes (CLR-03), descente en bloc sans gravité des cellules (CLR-04), ajout de lignes vides (CLR-05), transmission du nombre de lignes (CLR-06), suppression instantanée (CLR-07). Branche l'étape 1 de LCK-03.

## Acceptance tests
- AC-05.1 — Une ligne (CLR-01, CLR-03, CLR-05)
- AC-05.2 — Quatre lignes (CLR-03)
- AC-05.3 — Lignes non adjacentes (CLR-03, CLR-04)
- AC-05.4 — Les blocs ne comblent pas les trous (CLR-04)
- AC-05.5 — Pas de ligne complète (CLR-02, CLR-06)

## Readiness
ready
