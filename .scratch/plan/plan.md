# Plan

## Source
Spécifications fonctionnelles de Blockfall — `specs/` (`00-overview.md` + specs 01 à 09)

## Epics

### Epic 1: Cœur de jeu pur
Socle du projet et logique de jeu pure (`état + action → nouvel état`), sans DOM, hasard et temps injectés, entièrement testable avec Vitest.

Progress: 0/6 done

- [ ] task-project-scaffold (high) [ready] — Socle Vite + TypeScript + Vitest
- [ ] task-board-and-pieces (high) [ready] — Puits, pièces, apparition et tirage
- [ ] task-movement-and-rotation (high) [ready] — Déplacements, rotations et collisions
- [ ] task-gravity-drops-and-lock (high) [ready] — Gravité, chutes et verrouillage
- [ ] task-line-clear (high) [ready] — Suppression des lignes complètes
- [ ] task-score-and-levels (high) [ready] — Score, niveaux et vitesse

### Epic 2: Jouable dans le navigateur
Couches fines autour du cœur : boucle `requestAnimationFrame`, rendu Canvas 2D, HUD, clavier avec DAS/ARR, aperçu de la pièce suivante.

Progress: 0/3 done

- [ ] task-game-loop-and-rendering (high) [needs-scoping] — Boucle rAF, rendu Canvas et HUD
- [ ] task-keyboard-input (high) [ready] — Clavier, DAS/ARR et réactivité
- [ ] task-next-piece-preview (medium) [ready] — Aperçu de la pièce suivante

### Epic 3: Cycle de partie et meilleurs scores
États ACCUEIL / EN JEU / GAME OVER, redémarrage, top 10 persistant et saisie des initiales.

Progress: 0/3 done

- [ ] task-game-over-and-restart (medium) [ready] — Accueil, fin de partie et redémarrage
- [ ] task-high-score-table (low) [ready] — Top 10 : logique et sauvegarde localStorage
- [ ] task-initials-entry (low) [ready] — Saisie des initiales en fin de partie

## Ordonnancement

Ordre de réalisation séquentiel recommandé, dérivé de `specs/00-overview.md` §8 et des dépendances entre tasks :

| Ordre | Task | Dépend de | Parallélisable avec |
|---|---|---|---|
| 1 | task-project-scaffold | — | — |
| 2 | task-board-and-pieces | 1 | — |
| 3 | task-movement-and-rotation | 2 | — |
| 4 | task-gravity-drops-and-lock | 3 | — |
| 5 | task-line-clear | 4 | 6 |
| 6 | task-game-loop-and-rendering | 4 (discover possible dès maintenant) | 5 |
| 7 | task-score-and-levels | 4, 5 | 8, 9, 10 |
| 8 | task-keyboard-input | 3, 6 | 7, 9, 10 |
| 9 | task-next-piece-preview | 2, 6 | 7, 8, 10 |
| 10 | task-game-over-and-restart | 4, 5, 6 | 7, 8, 9 |
| 11 | task-high-score-table | 7, 10 | — |
| 12 | task-initials-entry | 10, 11 | — |

Vagues (une vague démarre quand la précédente est terminée) :

```
Vague A : 1 project-scaffold
Vague B : 2 board-and-pieces
Vague C : 3 movement-and-rotation
Vague D : 4 gravity-drops-and-lock
Vague E : 5 line-clear  ‖  6 game-loop-and-rendering
Vague F : 7 score-and-levels  ‖  8 keyboard-input  ‖  9 next-piece-preview  ‖  10 game-over-and-restart
Vague G : 11 high-score-table
Vague H : 12 initials-entry
```

Notes :
- Chaîne critique : 1 → 2 → 3 → 4 → 6 → 10 → 11 → 12 (la task 6 demande un discover préalable).
- `task-game-loop-and-rendering` est la seule task `needs-scoping` : lancer `/buildit-feature-discover game-loop-and-rendering` en avance (pendant les vagues A–D) pour qu'elle ne bloque pas la vague E.
- Les vagues A à D modifient le même cœur d'état : à réaliser strictement en séquence. Les parallélisations (‖) supposent des worktrees séparés (`/buildit-worktree`) coordonnés via `shared-context.md` ; en séquentiel, suivre la colonne « Ordre ».
