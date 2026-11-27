# line-clear

## Status
to-ship

## Branch
test-before-demo

## Worktree path
none

## Goal
Implémente `specs/05-line-clear.md` : détection après verrouillage (CLR-01, CLR-02), suppression simultanée de 1 à 4 lignes (CLR-03), descente en bloc sans gravité des cellules (CLR-04), ajout de lignes vides (CLR-05), transmission du nombre de lignes (CLR-06), suppression instantanée (CLR-07). Branche l'étape 1 de LCK-03 (placeholder `// LCK-03.1` dans `lockPiece`, `src/core/lock.ts`, ajouté par la task 4).

## Acceptance Tests
- AC-05.1 — Une ligne (CLR-01, CLR-03, CLR-05) — ligne 19 pleine sauf `(9,19)`, `I` vertical verrouillé col. 9 lignes 16–19 → ligne 19 supprimée, les 3 blocs restants du `I` en `(9,17..19)`, 1 ligne transmise
- AC-05.2 — Quatre lignes (CLR-03) — lignes 16–19 pleines sauf col. 0, `I` vertical col. 0 lignes 16–19 → puits entièrement vide, 4 lignes transmises
- AC-05.3 — Lignes non adjacentes (CLR-03, CLR-04) — grille spec (lignes 16–19, `I` col. 9) → lignes 17 et 19 supprimées, bas du puits = `ligne 18 : .........#` / `ligne 19 : ####.#####`, le reste vide
- AC-05.4 — Les blocs ne comblent pas les trous (CLR-04) — bloc isolé en `(2,15)` au-dessus de vide, ligne 19 qui devient complète → bloc en `(2,16)` exactement, cellules sous lui toujours vides
- AC-05.5 — Pas de ligne complète (CLR-02, CLR-06) — puits sans ligne complète, verrouillage sans compléter → puits = ancien puits + blocs de la pièce, 0 ligne transmise

Carry-over : AC-04.7 (`src/core/gravity.test.ts`) — le hard drop de l'O complète la ligne 19 ; mettre à jour l'assertion de plateau (l'assertion `landingPiece` reste valide, le score 36 aussi), ne pas toucher à la logique de drop.

## Plan

### Design
- **Fonction pure `clearLines(board: Board): { board: Board; linesCleared: number }`** dans un nouveau fichier `src/core/line-clear.ts` (kebab-case, co-localisé `line-clear.test.ts`), exportée par `src/core/index.ts`.
  - CLR-01 : une ligne est complète si `row.every((cell) => cell !== null)`.
  - CLR-03/CLR-04 : `kept = board.filter((row) => !isComplete(row))` — un filtre conserve l'ordre et le contenu exact des lignes restantes, donc chaque ligne descend exactement du nombre de lignes supprimées sous elle, sans gravité par cellule.
  - CLR-05 : préfixer `linesCleared = BOARD_HEIGHT - kept.length` lignes vides (réutiliser la construction de ligne vide de `board.ts` — extraire un `createEmptyRow()` dans `board.ts` et l'utiliser dans `createEmptyBoard` pour rester DRY).
  - Pas de mutation de l'entrée (lignes conservées partagées en lecture seule : `Board` est `readonly`, acceptable ; nouvelles lignes vides fraîches).
  - CLR-07 : instantané par construction (fonction synchrone, aucun état d'animation dans le cœur). Aucune animation ajoutée (YAGNI).
- **Branchement LCK-03.1 dans `lockPiece`** : remplacer le placeholder par `const { board, linesCleared } = clearLines(mergePiece(state.board, state.active))`, puis passer `board` à `spawnNextPiece`. L'ordre LCK-03 reste explicite dans `lockPiece` (convention team-practices : jamais dans les appelants).
- **CLR-06 (transmission)** : le compteur `linesCleared` est la valeur de retour de `clearLines`, consommée dans `lockPiece` à l'étape LCK-03.2. Comme `score-and-levels` n'existe pas encore et que `noUnusedLocals` est actif, **ne pas** ajouter de champ `lines`/`lastClear` à `GameState` (LVL-01 appartient à `score-and-levels`, ce serait spéculatif). Dans `lockPiece`, ne déstructurer que `board` et laisser le commentaire `// LCK-03.2 — score/lines/level: consumes linesCleared from clearLines (task score-and-levels)`. La « transmission » est testée sur la valeur de retour `linesCleared` de `clearLines`.

### Tests (écrits avant l'implémentation, doivent échouer pour la bonne raison : module/export absent puis assertions)
Fichier `src/core/line-clear.test.ts`, chaque `describe` cite ses IDs. Fixtures via `boardFromGrid` (lignes top-alignées : préfixer `Array(16).fill('..........')` pour atteindre la ligne 16) ; pièces décrites par `ActivePiece` (`I` vertical en col. 9 lignes 16–19 = `{ type: 'I', x: 7, y: 16, rotation: 1 }` — la rotation horaire place la ligne `XXXX` en colonne interne 2 ; col. 0 = `x: -2` ; `I` horizontal sur la ligne 19 = `{ type: 'I', x, y: 18, rotation: 0 }` (ligne interne 1). Confirmer par une assertion `sortedBlocks(piece)` en préambule de chaque fixture).
Chaque AC teste deux niveaux :
1. **Unitaire** `clearLines(mergePiece(board, piece))` → assertion du plateau complet attendu (`toEqual(boardFromGrid([...]))` en remplaçant les cellules `I` par leur type réel quand pertinent, ou assertion via un helper de cellules occupées) et de `linesCleared`.
2. **Intégration** (AC-05.1 et AC-05.5 au minimum, AC-05.3 aussi) `lockPiece(state, sequenceRandom(...))` → `after.board` attendu : prouve que LCK-03.1 est branché (CLR-02 : la détection passe par le verrouillage).
- AC-05.1 : plateau résultant = seulement `(9,17)`, `(9,18)`, `(9,19)` occupés par `'I'`, `linesCleared === 1`, ligne 0 vide (CLR-05).
- AC-05.2 : `toEqual(createEmptyBoard())`, `linesCleared === 4`.
- AC-05.3 : plateau = `boardFromGrid([...18 lignes vides, '.........#', '####.#####'])` en tenant compte que la cellule `(9,18)` vient du `I` (type `'I'`) et les autres de `FIXTURE_OCCUPIED` — comparer l'**occupation** (`cell !== null`) plutôt que les types, ou construire l'attendu en patchant `(9,18)` ; `linesCleared === 2`.
- AC-05.4 : grille avec `#` en `(2,15)`, ligne 19 complétée par la pièce (ex. ligne 19 `#########.` + `I` vertical en col. 9 lignes 16–19… attention : cela laisse des blocs `I` en col. 9 ; préférer ligne 19 `##########` déjà pleine **non** — CLR-02 exige un verrouillage ; utiliser une pièce `I` horizontale ? Choisir : ligne 19 `######....` + `I` horizontal `{ type: 'I', x: 6, y: 18, rotation: 0 }` posé en `(6..9,19)`, bloc isolé `(2,15)` avec lignes 16–18 vides en colonne 2). Attendu : `(2,16)` occupé, `(2,17)`, `(2,18)`, `(2,19)` vides, `(2,15)` vide, `linesCleared === 1`.
- AC-05.5 : plateau sans ligne complète + `O` verrouillé → `after.board` = `mergePiece(board, piece)` (pas d'autre changement), `linesCleared === 0`. Vérifier aussi que `clearLines` sur un plateau sans ligne complète renvoie une grille égale à l'entrée.
- Cas limite supplémentaire (CLR-04) : la ligne 18 incomplète entre deux lignes supprimées descend exactement en 19 (couvert par AC-05.3).
- Pureté : `clearLines` ne mute pas son entrée (snapshot `structuredClone`/copie avant appel puis `toEqual`). Attention : `structuredClone` est un global navigateur/Node — vérifier qu'il n'est pas interdit par `architecture.test.ts` dans les tests ; sinon copier via `board.map((r) => [...r])`.

### Carry-over AC-04.7
- Dans `src/core/gravity.test.ts`, test « locks it there for 36 points » : la ligne 19 (`####..####` + O en 4–5) est complète et supprimée. Nouvel attendu : la ligne 18 de l'O (`(4,18)`, `(5,18)`) descend en ligne 19 → `occupiedBy(after.board, [[4,19],[5,19]])` = `['O','O']`, ligne 18 vide, reste du plateau vide ; score toujours 36. Renommer le libellé du test en conséquence et citer CLR-03/CLR-04. Ne pas modifier `landingPiece`/`hardDrop`.
- Relancer toute la suite : vérifier qu'aucun autre test existant (lock.test.ts, gravity.test.ts — ex. AC-01.5 end-to-end avec `L` en ligne 19 seule, game-over SPN-04) ne complète accidentellement une ligne.

### Étapes
1. Extraire `createEmptyRow()` dans `board.ts` (refactor sans changement de comportement, tests verts).
2. Écrire `line-clear.test.ts` (AC-05.1..5 unitaires + intégration lockPiece) → rouge.
3. Implémenter `clearLines` dans `line-clear.ts`, export dans `index.ts` → unitaires verts.
4. Brancher dans `lockPiece` → intégration verte, AC-04.7 rouge comme prévu.
5. Mettre à jour AC-04.7 → tout vert.
6. `npm test`, `npm run typecheck`, `npm run build` (lint s'il existe) ; `architecture.test.ts` doit rester vert (nouveau fichier dans `src/core/`, aucun import hors cœur).
7. Mettre à jour `.buildit/guidelines/team-practices.md` : retirer la mention « Known pending test updates: AC-04.7 » (la partie SFT-01 reste), ajouter `clearLines` dans « Core domain model » / lock pipeline. Mettre à jour le shared-context (API : `clearLines`, `createEmptyRow`).
8. `git add` de tous les fichiers modifiés/créés hors `.scratch/` (ne pas indexer `.scratch/plan/` modifiés par l'utilisateur ni `.claude/settings.local.json`), `git status --porcelain` propre côté code, puis statut `to-validate`.

### Self-critique (corrections intégrées ci-dessus)
- **Hypothèse risquée — coordonnées du `I` vertical** : la rotation 1 du `I` dans une boîte 4×4 place les blocs dans une colonne interne (souvent `x + 2`). Le `x` de l'`ActivePiece` doit être déduit, pas supposé → assertion `sortedBlocks` en préambule de chaque fixture (ajouté).
- **Types de cellules vs occupation** : les fixtures `#` valent `FIXTURE_OCCUPIED` (`'Z'`) et les blocs du `I` valent `'I'` ; une comparaison `toEqual(boardFromGrid(...))` échouerait sur les cellules `I`. Décider explicitement par test : comparer l'occupation ou patcher l'attendu (ajouté).
- **AC-05.4 ambigu** : la spec ne fixe pas la pièce qui complète la ligne 19 ; choisir une pièce qui ne touche pas la colonne 2 ni les lignes 15–18 pour isoler l'effet (I horizontal sur la ligne 19) (ajouté).
- **CLR-06 non observable via `GameState`** sans `score-and-levels` : choix assumé de tester la valeur de retour de `clearLines` et de ne pas ajouter de champ spéculatif ; risque `noUnusedLocals` évité en ne déstructurant que `board` (ajouté). Le validateur pourrait juger la transmission incomplète — documenter la décision dans shared-context « Decisions & Conventions ».
- **CLR-02 « uniquement après verrouillage »** : garantir qu'aucun autre chemin (`tick`, `move`, `rotate`) n'appelle `clearLines` — seul `lockPiece` l'appelle ; un test d'intégration via `lockPiece` + vérification par grep à la review.
- **Plus de 4 lignes** : impossible par construction (cas limite spec) ; ne pas ajouter de garde (YAGNI), mais `clearLines` reste générique et correcte quel que soit le nombre.
- **Partage de références de lignes** : `filter` conserve les références des lignes d'entrée ; sûr car `Board` est `readonly` et `mergePiece` copie déjà toutes les lignes. Le test de non-mutation couvre la régression.
- **Régression carry-over** : d'autres tests existants pourraient compléter une ligne sans le savoir — étape 5 relance toute la suite et inspecte chaque échec avant de modifier une attente (ne modifier que AC-04.7 sauf justification écrite dans Progress).

## Progress
