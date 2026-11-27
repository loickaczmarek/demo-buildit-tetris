# Score, niveaux et vitesse

## Status
done

## Priority
high

## Parent epic
Cœur de jeu pur

## Description
Implémente la partie logique de `specs/06-score-and-levels.md` : score (SCO-01..05), lignes et niveaux (LVL-01..04), table de vitesse plafonnée (SPD-01, SPD-02). Branche l'étape 2 de LCK-03 et remplace l'intervalle de gravité fixe par la table. L'affichage HUD-01 est traité dans `game-loop-and-rendering`.

## Acceptance tests
- AC-06.1 — État initial (SCO-01, LVL-01, LVL-02)
- AC-06.2 — Une ligne au niveau 1 (SCO-02)
- AC-06.3 — Quatre lignes au niveau 3 (SCO-02)
- AC-06.4 — Multiplicateur avant passage de niveau (SCO-02, LVL-03)
- AC-06.5 — Passage au niveau 2 (LVL-03, LVL-04, SPD-01)
- AC-06.6 — Plafond de vitesse (SPD-01, SPD-02)
- AC-06.7 — Bonus de chute indépendants du niveau (SCO-03, SCO-04)

## Readiness
ready
