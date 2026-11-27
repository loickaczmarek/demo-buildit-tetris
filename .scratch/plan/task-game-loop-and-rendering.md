# Boucle rAF, rendu Canvas et HUD

## Status
done

## Priority
high

## Parent epic
Jouable dans le navigateur

## Description
Ajoute les couches navigateur autour du cœur pur (`specs/00-overview.md` §6, §7). Le cœur reste sans DOM, sans temps réel et sans hasard global.

- **Boucle** (`src/ui/game-loop.ts`) : boucle `requestAnimationFrame`. `requestFrame` et la source de temps sont injectés, ce qui permet de la tester sans timers réels. À chaque image, elle calcule le temps écoulé, le plafonne à 100 ms (`MAX_FRAME_DELTA_MS`), le passe à la fonction de mise à jour du cœur (la gravité vient de `gravity-drops-and-lock`), puis appelle le rendu. Aucun `setInterval` ni `setTimeout`.
- **Palette** (`src/ui/palette.ts`) : thème néon sur fond sombre, propre à Blockfall. Fond du puits bleu nuit (`#0B1026`) et quadrillage discret. Une couleur par type : I `#00E5FF`, O `#FFD600`, T `#D500F9`, S `#00E676`, Z `#FF1744`, J `#2979FF`, L `#FF9100`. La palette est exportée pour que l'aperçu (task 9) la réutilise.
- **Rendu du puits** (`src/ui/board-renderer.ts`) : Canvas 2D de 10×20 cellules de 30 px (300×600). Il dessine le fond, les cellules occupées avec la couleur du type mémorisé (BRD-02), puis la pièce active. Aucun framework de composants.
- **HUD** (`src/ui/hud.ts`) : panneau DOM à gauche du puits, avec SCORE, NIVEAU et LIGNES. `textContent` n'est réécrit que si la valeur change. Un emplacement « NEXT » vide est réservé à droite du puits pour la task 9.
- **Contrat avec le cœur** : on ajoute au state les champs `score`, `level` et `lines`, initialisés à 0, 1 et 0. Ils ne bougent pas encore ; `score-and-levels` les fera évoluer. Le contrat est noté dans `shared-context.md` (API & Contracts).
- **Entrée** (`index.html`, `src/main.ts`, `src/style.css`) : mise en page en 3 colonnes (HUD | puits | NEXT). Un bouton « Démarrer » crée une partie avec un générateur aléatoire réel, injecté depuis `main.ts`, puis lance la boucle.

## Acceptance tests
- [ ] Le rendu est piloté par `requestAnimationFrame` (injecté) et la boucle n'utilise ni `setInterval` ni `setTimeout` (NFR-05)
- [ ] Le temps transmis au cœur par image est plafonné à 100 ms : après un écart de 5 000 ms entre deux images, le cœur reçoit 100 ms et, au niveau 1, la pièce descend d'au plus une ligne (NFR-06, INP-08)
- [ ] Au niveau 1, avec des images de 16 ms comme de 7 ms, la pièce descend d'exactement une ligne après 1 000 ms cumulées, pas avant (NFR-04)
- [ ] Le renderer dessine sur un faux contexte 2D : 200 cellules de fond, chaque cellule occupée à sa position `(x·30, y·30)` avec la couleur de son type, et les 4 blocs de la pièce active avec la couleur de la pièce (BRD-02, PCE-03, NFR-08)
- [ ] Les 7 couleurs de la palette sont distinctes deux à deux et distinctes du fond (PCE-03)
- [ ] Le HUD affiche score, niveau et lignes à leurs valeurs initiales (0 / 1 / 0) ; quand le state change, le texte est mis à jour à la même image, et il n'est pas réécrit si rien n'a changé (HUD-01)
- [ ] Le state initial du cœur expose `score = 0`, `level = 1` et `lines = 0` (contrat pour `score-and-levels`)
- [ ] Smoke test Playwright sur le serveur Vite : la page affiche le bouton Démarrer ; après un clic, le canvas 300×600 est visible entre le HUD (gauche) et la zone NEXT (droite), une pièce colorée apparaît puis descend, et la console ne montre aucune erreur

## Readiness
ready

## Risks & Constraints
- **Dépendance à l'API du cœur** : le nom et la signature de la fonction de mise à jour (gravité avec le temps écoulé) viennent de `gravity-drops-and-lock`, qui n'est pas encore construite. Il faudra l'adapter au moment du build. Impact moyen.
- **Parallélisme avec `line-clear` (vague E)** : les deux tasks touchent le state du cœur (ajout de `score/level/lines` ici). Il faut un worktree séparé et noter le contrat dans `shared-context.md` pour éviter un conflit de merge.
- **Bouton Démarrer** : c'est un mini écran d'accueil anticipé. `game-over-and-restart` devra le remplacer ou l'intégrer à la machine d'états ACCUEIL / EN JEU / GAME OVER. Il faut garder ce bouton minimal (YAGNI).
- **Playwright** : il faut que le serveur Vite tourne (`npm run dev`). D'après les règles globales, le build doit demander « Le front est-il démarré ? » avant de lancer le smoke test.
- **Contrainte (guidelines)** : aucune API navigateur (`performance.now`, `requestAnimationFrame`, DOM, `Math.random`) dans `src/core/`. Tout passe par l'injection depuis `src/ui/` et `main.ts`.
- **Hors périmètre** : le clavier (task 8) et le contenu de l'aperçu (task 9, seul l'emplacement est créé ici).
