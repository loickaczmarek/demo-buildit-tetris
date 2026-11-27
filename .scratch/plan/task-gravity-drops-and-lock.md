# Gravité, chutes et verrouillage

## Status
todo

## Priority
high

## Parent epic
Cœur de jeu pur

## Description
Implémente `specs/04-gravity-and-drops.md` : gravité basée sur le temps écoulé injecté (GRV-01..04), verrouillage immédiat (LCK-01..04), chute accélérée (SFT-01..05) et instantanée (HRD-01..04) avec leurs points.
LCK-03 est posé ici sous forme de séquence post-verrouillage ; les étapes « suppression des lignes » et « score/niveau » sont branchées par les tasks `line-clear` et `score-and-levels`. L'intervalle de gravité est fixé à 1 000 ms (niveau 1) en attendant la table SPD-01.

## Acceptance tests
- AC-04.1 — Descente par la gravité (GRV-01, GRV-03)
- AC-04.2 — Pas de descente avant l'intervalle (GRV-03)
- AC-04.3 — Verrouillage au sol (LCK-01, LCK-02)
- AC-04.4 — Glissement avant verrouillage (LCK-04)
- AC-04.5 — Chute accélérée (SFT-01, SFT-02, SFT-03)
- AC-04.6 — Chute instantanée (HRD-01, HRD-02, HRD-03)
- AC-04.7 — Chute instantanée sur un empilement (HRD-01)
- AC-01.5 revérifié bout en bout avec un vrai verrouillage (RNG-03)
- Cas limite : plusieurs ticks dans une image, verrouillage au premier → les suivants ne s'appliquent pas à la nouvelle pièce (GRV-04)

## Readiness
ready
