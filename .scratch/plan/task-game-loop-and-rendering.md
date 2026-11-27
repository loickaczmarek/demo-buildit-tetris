# Boucle rAF, rendu Canvas et HUD

## Status
todo

## Priority
high

## Parent epic
Jouable dans le navigateur

## Description
Couches fines autour du cœur (`specs/00-overview.md` §6 et §7) : boucle `requestAnimationFrame` fournissant le temps écoulé au cœur, plafonné à 100 ms (NFR-05, NFR-06, INP-08) ; rendu Canvas 2D du puits et de la pièce active sans framework de composants (NFR-08) ; affichage permanent score / niveau / lignes (HUD-01, spec 06).
Aucune spec dédiée : la mise en page de l'écran, la palette des 7 pièces (PCE-03, identité propre à Blockfall) et l'emplacement du HUD et de la zone d'aperçu sont à définir → passer par `/buildit-feature-discover`.

## Acceptance tests
- Le rendu est piloté par `requestAnimationFrame`, aucun `setInterval` (NFR-05)
- Le temps écoulé transmis au cœur par image est plafonné à 100 ms : après un onglet masqué, la pièce ne saute pas plusieurs lignes (NFR-06, INP-08)
- Au niveau 1, une pièce descend d'une ligne par seconde avec un temps fourni par tranches de 16 ms comme de 7 ms (NFR-04)
- Le puits et la pièce active sont dessinés en Canvas 2D, chaque type avec sa couleur (BRD-02, PCE-03, NFR-08)
- Score, niveau et lignes sont affichés et mis à jour dès qu'ils changent (HUD-01)
- À préciser en discover : critères visuels (mise en page, palette)

## Readiness
needs-scoping
