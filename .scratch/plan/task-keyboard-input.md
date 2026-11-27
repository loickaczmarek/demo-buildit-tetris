# Clavier, DAS/ARR et réactivité

## Status
done

## Priority
high

## Parent epic
Jouable dans le navigateur

## Description
Implémente `specs/03-input-handling.md` : correspondance des touches par `KeyboardEvent.code` (QWERTY/AZERTY), file d'appuis appliquée avant la gravité (INP-01..05, INP-07), répétition gérée par le jeu avec DAS 170 ms / ARR 50 ms en temps injecté (DAS-01..06). La logique DAS/ARR est pure et testable ; l'écoute DOM est une couche fine.
INP-06 dépend des états de l'application (task `game-over-and-restart`) : ici on se limite à un indicateur « partie en cours », complété ensuite.

## Acceptance tests
- AC-03.1 — Déplacement immédiat (DAS-01, INP-02)
- AC-03.2 — Pas de répétition avant le DAS (DAS-02)
- AC-03.3 — Répétition après le DAS (DAS-02, DAS-03)
- AC-03.4 — Indépendance de la fréquence d'image (DAS-03, NFR-04)
- AC-03.5 — Répétition du système ignorée (INP-03)
- AC-03.6 — Aucun appui perdu (INP-02, NFR-02)
- AC-03.7 — Dernière direction prioritaire (DAS-04)
- AC-03.8 — Perte de focus (INP-07)
- AC-03.9 — Pas de défilement de la page (INP-04, NFR-07)
- AC-03.10 — Rotation non répétée (INP-03)

## Readiness
ready
