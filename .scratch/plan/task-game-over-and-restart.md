# Accueil, fin de partie et redémarrage

## Status
todo

## Priority
medium

## Parent epic
Cycle de partie et meilleurs scores

## Description
Implémente `specs/08-game-over-restart.md` : machine d'états ACCUEIL → EN JEU → GAME OVER (`00-overview.md` §5), écran d'accueil (GAM-01, top 10 affiché vide tant que `high-score-table` n'est pas livrée), réinitialisation complète (GAM-02, GAM-08), détection de fin à l'apparition (GAM-03, GAM-04, SPN-04), écran GAME OVER (GAM-05), Rejouer / Accueil (GAM-07). Complète INP-06 (touches de jeu inactives hors EN JEU). Le point d'insertion de la saisie des initiales (GAM-06) est prévu mais implémenté dans `initials-entry`.

## Acceptance tests
- AC-08.1 — Écran d'accueil (GAM-01)
- AC-08.2 — Démarrage (GAM-02)
- AC-08.3 — Fin de partie (GAM-03, GAM-04)
- AC-08.4 — Zone libérée par une ligne (GAM-03, LCK-03)
- AC-08.5 — Commandes inactives après la fin (GAM-04, INP-06)
- AC-08.6 — Rejouer (GAM-07, GAM-08)

## Readiness
ready
