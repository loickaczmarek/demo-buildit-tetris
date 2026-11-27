# game-loop-and-rendering

## Status
to-ship

## Branch
test-before-demo

## Worktree path
none

## Goal
Source de vérité : section `## Description` de `.scratch/plan/task-game-loop-and-rendering.md` (reprise intégralement ci-dessous).

Ajoute les couches navigateur autour du cœur pur (`specs/00-overview.md` §6, §7). Le cœur reste sans DOM, sans temps réel et sans hasard global.

- **Boucle** (`src/ui/game-loop.ts`) : boucle `requestAnimationFrame`. `requestFrame` et la source de temps sont injectés, ce qui permet de la tester sans timers réels. À chaque image, elle calcule le temps écoulé, le plafonne à 100 ms (`MAX_FRAME_DELTA_MS`), le passe à la fonction de mise à jour du cœur (la gravité vient de `gravity-drops-and-lock`), puis appelle le rendu. Aucun `setInterval` ni `setTimeout`.
- **Palette** (`src/ui/palette.ts`) : thème néon sur fond sombre, propre à Blockfall. Fond du puits bleu nuit (`#0B1026`) et quadrillage discret. Une couleur par type : I `#00E5FF`, O `#FFD600`, T `#D500F9`, S `#00E676`, Z `#FF1744`, J `#2979FF`, L `#FF9100`. La palette est exportée pour que l'aperçu (task 9) la réutilise.
- **Rendu du puits** (`src/ui/board-renderer.ts`) : Canvas 2D de 10×20 cellules de 30 px (300×600). Il dessine le fond, les cellules occupées avec la couleur du type mémorisé (BRD-02), puis la pièce active. Aucun framework de composants.
- **HUD** (`src/ui/hud.ts`) : panneau DOM à gauche du puits, avec SCORE, NIVEAU et LIGNES. `textContent` n'est réécrit que si la valeur change. Un emplacement « NEXT » vide est réservé à droite du puits pour la task 9.
- **Contrat avec le cœur** : on ajoute au state les champs `score`, `level` et `lines`, initialisés à 0, 1 et 0. Ils ne bougent pas encore ; `score-and-levels` les fera évoluer. Le contrat est noté dans `shared-context.md` (API & Contracts).
- **Entrée** (`index.html`, `src/main.ts`, `src/style.css`) : mise en page en 3 colonnes (HUD | puits | NEXT). Un bouton « Démarrer » crée une partie avec un générateur aléatoire réel, injecté depuis `main.ts`, puis lance la boucle.

Hors périmètre : clavier (task 8), contenu de l'aperçu NEXT (task 9), évolution de score/niveau/lignes (`score-and-levels`), machine d'états ACCUEIL / EN JEU / GAME OVER (`game-over-and-restart`).

## Acceptance Tests
- [ ] AT-1 — Le rendu est piloté par `requestAnimationFrame` (injecté) et la boucle n'utilise ni `setInterval` ni `setTimeout` (NFR-05)
- [ ] AT-2 — Le temps transmis au cœur par image est plafonné à 100 ms : après un écart de 5 000 ms entre deux images, le cœur reçoit 100 ms et, au niveau 1, la pièce descend d'au plus une ligne (NFR-06, INP-08)
- [ ] AT-3 — Au niveau 1, avec des images de 16 ms comme de 7 ms, la pièce descend d'exactement une ligne après 1 000 ms cumulées, pas avant (NFR-04)
- [ ] AT-4 — Le renderer dessine sur un faux contexte 2D : 200 cellules de fond, chaque cellule occupée à sa position `(x·30, y·30)` avec la couleur de son type, et les 4 blocs de la pièce active avec la couleur de la pièce (BRD-02, PCE-03, NFR-08)
- [ ] AT-5 — Les 7 couleurs de la palette sont distinctes deux à deux et distinctes du fond (PCE-03)
- [ ] AT-6 — Le HUD affiche score, niveau et lignes à leurs valeurs initiales (0 / 1 / 0) ; quand le state change, le texte est mis à jour à la même image, et il n'est pas réécrit si rien n'a changé (HUD-01)
- [ ] AT-7 — Le state initial du cœur expose `score = 0`, `level = 1` et `lines = 0` (contrat pour `score-and-levels`)
- [ ] AT-8 — Smoke test Playwright sur le serveur Vite : la page affiche le bouton Démarrer ; après un clic, le canvas 300×600 est visible entre le HUD (gauche) et la zone NEXT (droite), une pièce colorée apparaît puis descend, et la console ne montre aucune erreur

## Plan

### Décision — emplacement des fichiers (réconciliation `src/ui/` vs layout du scaffold)
La task cite `src/ui/...`, mais `.buildit/guidelines/team-practices.md` « Source layout » (committé, appliqué par le scaffold) impose un dossier par couche navigateur : `src/loop/`, `src/render/`, `src/input/`, `src/storage/`. **On suit la guideline** (pas de nouveau dossier `src/ui/`) :
- `src/ui/game-loop.ts` → `src/loop/game-loop.ts` (+ `game-loop.test.ts`)
- `src/ui/palette.ts` → `src/render/palette.ts` (+ `palette.test.ts`)
- `src/ui/board-renderer.ts` → `src/render/board-renderer.ts` (+ `board-renderer.test.ts`)
- `src/ui/hud.ts` → `src/render/hud.ts` (+ `hud.test.ts`) — le HUD est du rendu (DOM) de l'état, il appartient à la couche rendu.
- Les placeholders `src/loop/index.ts` et `src/render/index.ts` (`export {}`) deviennent des barrels qui ré-exportent ces modules ; `main.ts` importe depuis `./loop` et `./render`.
Décision à consigner dans `shared-context.md` « Decisions & Conventions » (fait au start) et à migrer dans team-practices « Source layout » au ship.

### Contexte hérité (tasks 1–5, shared-context vide)
- `tick(state, elapsedMs, random)` (`src/core/gravity.ts`) est la fonction de mise à jour du cœur ; elle n'applique aucun plafond — le plafond 100 ms est le travail de cette task (team-practices « `tick` applies no frame cap »).
- `GameState` porte déjà `score` (points de drop, tasks 4) : seul `level` et `lines` sont à ajouter. `score` reste initialisé à 0.
- Le générateur aléatoire n'est jamais stocké dans `GameState` (RNG-02) : la boucle/l'appelant le possède et le passe à `tick`.
- `shared-context.md` ne contenait aucun contrat/contrainte/décision à respecter.

### Étape 1 — Contrat cœur `level` / `lines` (AT-7)
- Test d'abord (`src/core/game.test.ts`, describe citant AC-06.1 / LVL-01 / HUD-01 contrat) : `startGame(sequenceRandom('T','O'))` → `score === 0`, `level === 1`, `lines === 0`. Rouge (propriétés absentes).
- `src/core/game.ts` : ajouter `readonly level: number` et `readonly lines: number` à `GameState` avec commentaire `// LVL-01/LVL-02 — set to 1 / 0 here; evolved by score-and-levels at LCK-03.2`, initialisés dans `startGame`. `spawnNextPiece` et `lockPiece` propagent via spread : aucune autre modification. Ajouter aussi un test que `lockPiece`/`tick` conservent `level` et `lines` (régression de spread) — un seul `expect` dans un test existant d'intégration suffit.
- Vérifier qu'aucun littéral `GameState` complet dans les tests ne casse le typecheck (grep fait au start : seul `game.test.ts:106` utilise un spread, OK).
- **Conflit de guideline assumé** : team-practices dit « `GameState` gets no `lines`/`lastClear` field until `score-and-levels` (LVL-01) needs it ». La task (source de vérité utilisateur) l'exige maintenant pour le HUD → noter dans shared-context Decisions et corriger cette ligne de team-practices au ship. `lockPiece` ne change pas (ne déstructure toujours que `board`, LCK-03.2 reste un placeholder).

### Étape 2 — Boucle `src/loop/game-loop.ts` (AT-1, AT-2, AT-3, AT-6 « même image »)
API (générique sur l'état, aucun import du cœur nécessaire dans le module boucle) :
```ts
export const MAX_FRAME_DELTA_MS = 100 // NFR-06, INP-08
export type RequestFrame = (callback: () => void) => unknown
export type GameLoopOptions<S> = {
  initialState: S
  update: (state: S, elapsedMs: number) => S   // main.ts: (s, dt) => tick(s, dt, random)
  render: (state: S) => void                    // board renderer + HUD, same frame
  requestFrame: RequestFrame                   // main.ts: (cb) => requestAnimationFrame(cb)
  now: () => number                             // main.ts: () => performance.now()
}
export function startGameLoop<S>(options: GameLoopOptions<S>): void
```
- `startGameLoop` : `last = now()`, `state = initialState`, `render(state)` immédiat (la pièce apparaît au clic), puis `requestFrame(frame)`.
- `frame` : `t = now()`, `elapsed = clampFrameDelta(t - last)`, `last = t`, `state = update(state, elapsed)`, `render(state)`, `requestFrame(frame)` (ré-enregistrement à chaque image : boucle rAF, aucun timer).
- `clampFrameDelta(delta)` exporté : `Math.min(MAX_FRAME_DELTA_MS, Math.max(0, delta))` — le `max(0, …)` protège d'une horloge non monotone (pas de delta négatif passé à `tick`, qui décrémenterait le compteur de gravité).
- Le callback rAF reçoit un timestamp, mais on utilise la source de temps injectée `now` (exigence de la task) ; le type `RequestFrame` accepte un callback sans argument, compatible avec `requestAnimationFrame` via le wrapper de `main.ts`.
- Pas de `stop()` (YAGNI : aucun AT ni appelant ; `game-over-and-restart` l'ajoutera). `tick` renvoie la même référence quand `gameOver`, donc la boucle tourne à vide sans effet après la fin.
Tests (`src/loop/game-loop.test.ts`, faux `requestFrame` qui stocke le callback + horloge manuelle, helper `runFrames(deltas)`) :
- AT-1 / NFR-05 : après `startGameLoop`, exactement un callback en attente ; chaque image en ré-enregistre exactement un ; `render` appelé une fois au démarrage puis une fois par image, après `update`. Test statique : le source de `game-loop.ts` (via `import.meta.glob('./*.ts', { query: '?raw' })` ou `?raw` import, même technique que `architecture.test.ts`, commentaires retirés) ne contient ni `setInterval` ni `setTimeout`.
- AT-2 / NFR-06, INP-08 : écart de 5 000 ms → `update` reçoit 100 ; puis avec le vrai `tick` et `startGame(sequenceRandom(...))` au niveau 1 : `active.y` augmente d'au plus 1 après l'image de 5 000 ms (cas limite : avec `gravityElapsed` initial à 0, 100 ms ne fait pas descendre ; ajouter un cas avec `gravityElapsed: 950` pour montrer « au plus une » ligne et non 5). Cas `clampFrameDelta` : 100 → 100, 99 → 99, -5 → 0.
- AT-3 / NFR-04 : vrai `tick`, images de 16 ms : `active.y` inchangé après 62 images (992 ms), +1 après la 63ᵉ (1 008 ms) ; images de 7 ms : inchangé après 142 images (994 ms), +1 après la 143ᵉ (1 001 ms). `it.each` sur les deux cadences. Utiliser une pièce et un plateau vide pour que la descente ne verrouille pas.
- AT-6 « même image » : `update` qui renvoie un state avec `score` modifié → le `render` de la même image reçoit ce state (test d'intégration boucle + HUD réel sur faux éléments : texte à jour après une seule image).

### Étape 3 — Palette `src/render/palette.ts` (AT-5)
- `export const PIECE_COLORS: Readonly<Record<PieceType, string>>` (valeurs de la task), `export const BOARD_BACKGROUND = '#0B1026'`, `export const GRID_COLOR` (quadrillage discret, ex. `#1A2142`, distinct du fond). Import du type depuis `../core` (sens autorisé : couche → cœur).
- Test : `Object.keys(PIECE_COLORS)` couvre exactement `PIECE_TYPES` ; les 7 valeurs normalisées en minuscules forment un `Set` de taille 7 ; aucune n'est égale au fond (comparaison insensible à la casse).

### Étape 4 — Renderer `src/render/board-renderer.ts` (AT-4)
- `export const CELL_SIZE = 30`, `export const CANVAS_WIDTH = BOARD_WIDTH * CELL_SIZE` (300), `CANVAS_HEIGHT = BOARD_HEIGHT * CELL_SIZE` (600) — dérivés des constantes du cœur (DRY), réutilisés par `main.ts` pour dimensionner le canvas.
- `export type BoardContext = Pick<CanvasRenderingContext2D, 'fillStyle' | 'strokeStyle' | 'lineWidth' | 'fillRect' | 'strokeRect'>` — interface minimale testable par un faux contexte en environnement `node`.
- `export function renderBoard(ctx: BoardContext, state: GameState): void` :
  1. Pour chaque cellule (200) : `fillStyle = BOARD_BACKGROUND`, `fillRect(x*30, y*30, 30, 30)` ; quadrillage par `strokeStyle = GRID_COLOR`, `strokeRect` sur la même cellule (discret). Redessin complet du puits à chaque image (pas d'état de diff dans le renderer : 200 rectangles par image, coût négligeable, NFR-08).
  2. Cellules occupées (`board[y][x] !== null`) : `fillStyle = PIECE_COLORS[cell]`, `fillRect(x*30, y*30, 30, 30)` (position exacte, pas d'inset, pour que l'AT soit vérifiable à l'identique).
  3. Pièce active : `pieceBlocks(state.active)` (seule source des coordonnées absolues, guideline), `fillStyle = PIECE_COLORS[active.type]`, `fillRect` aux mêmes formules ; les blocs à `y < 0` sont ignorés (défensif, `collides` les empêche en jeu).
  - Pour minimiser les changements d'état du contexte, poser `fillStyle` une fois pour toutes les cellules de fond (le faux contexte enregistre le `fillStyle` courant à chaque `fillRect`).
- Test (faux contexte : setters `fillStyle`/`strokeStyle` mémorisant la valeur courante, `fillRect` enregistrant `{x, y, w, h, fillStyle}`) avec `boardFromGrid` (2–3 cellules occupées de types différents posées en fixture via patch de types, ex. `'I'` en `(0,19)`, `'T'` en `(9,19)`) et une pièce active `T` connue (`sortedBlocks` pour les positions attendues) :
  - exactement 200 `fillRect` avec `BOARD_BACKGROUND`, couvrant les 200 positions `(x·30, y·30, 30, 30)` distinctes ;
  - chaque cellule occupée a un `fillRect` à `(x·30, y·30)` de la couleur de son type ;
  - 4 `fillRect` de la couleur de la pièce active aux positions de `pieceBlocks` ;
  - ordre : fond avant occupées avant pièce active (index dans l'enregistrement).

### Étape 5 — HUD `src/render/hud.ts` (AT-6)
- `export type HudElements = { score: HudText; level: HudText; lines: HudText }` avec `type HudText = { textContent: string | null }` (compatible `HTMLElement`, testable sans DOM).
- `export function createHud(elements: HudElements): (state: Pick<GameState, 'score' | 'level' | 'lines'>) => void` : mémorise la dernière valeur affichée par champ (initialement `undefined`) et n'écrit `textContent = String(value)` que si elle diffère. Le premier appel (au démarrage de la boucle) écrit 0 / 1 / 0.
- Test : faux éléments avec setter `textContent` comptant les écritures ; après `update(startGame(...))` → `'0' / '1' / '0'` ; second appel avec le même state → 0 écriture supplémentaire ; appel avec `score: 40` → seule `score` réécrite (1 écriture), les autres non.
- Le HTML porte des valeurs initiales vides (ou `0/1/0`) ; le HUD les écrase au premier rendu.

### Étape 6 — Entrée `index.html`, `src/style.css`, `src/main.ts`
- `index.html` (lang fr) : `<main class="layout">` à 3 colonnes : `<aside class="hud">` (libellés SCORE / NIVEAU / LIGNES + `<span id="score">`, `#level`, `#lines`) | `<div class="well">` contenant `<canvas id="board">` | `<aside class="next">` (titre NEXT, emplacement vide `#next` réservé task 9). Bouton `<button id="start" type="button">Démarrer</button>` (dans la colonne HUD ou au-dessus du puits) — minimal (YAGNI, sera remplacé par `game-over-and-restart`). Lien CSS : `import './style.css'` dans `main.ts` (pattern Vite) plutôt qu'un `<link>`.
- `src/style.css` : fond sombre, `display: grid; grid-template-columns: auto auto auto; gap; justify-content: center`, couleurs néon cohérentes (texte HUD), canvas sans mise à l'échelle CSS (`width: 300px; height: 600px` = taille intrinsèque, pour éviter le flou).
- `src/main.ts` : récupère les éléments (erreur explicite si absents, comme aujourd'hui) ; `canvas.width = CANVAS_WIDTH`, `canvas.height = CANVAS_HEIGHT` ; `ctx = canvas.getContext('2d')` (erreur si null) ; `hud = createHud({...})`. Au clic sur Démarrer : `button.disabled = true` (empêche une deuxième boucle concurrente sur double clic), `const random: RandomGenerator = Math.random` (générateur aléatoire **réel** injecté ici, seul endroit autorisé ; le cœur reçoit la fonction), `startGameLoop({ initialState: startGame(random), update: (s, dt) => tick(s, dt, random), render: (s) => { renderBoard(ctx, s); hud(s) }, requestFrame: (cb) => requestAnimationFrame(cb), now: () => performance.now() })`.
  - Choix `Math.random` vs `createSeededRandom(seed)` : team-practices indique « default `createSeededRandom(seed)` » pour la couche boucle ; la task demande un générateur réel. Choix retenu : `Math.random` direct (KISS, réellement aléatoire, conforme à `RandomGenerator`) ; noter dans shared-context Decisions et ajuster la ligne team-practices au ship. Alternative acceptable si la review l'exige : `createSeededRandom(Date.now())`.
- `main.ts` n'est pas testé unitairement (câblage pur) ; couvert par le smoke test Playwright (AT-8). Il est exclu de `architecture.test.ts` (scan limité à `src/core/`).

### Étape 7 — Smoke test Playwright (AT-8)
- Autorisation explicite de l'utilisateur (orchestrateur) : lancer `npm run dev` en arrière-plan et utiliser les outils MCP Playwright **sans** demander « Le front est-il démarré ? ». Port : Vite par défaut 5173 (aucune config `server.port` dans `vite.config.ts`) — lire l'URL réelle dans la sortie de `npm run dev` (Vite prend 5174+ si 5173 est occupé).
- Scénario : `browser_navigate` → snapshot : bouton « Démarrer » présent ; `browser_click` Démarrer ; `browser_evaluate` : canvas `width === 300`, `height === 600`, visible (`getBoundingClientRect` non nul), et `hud.right <= canvas.left` et `canvas.right <= next.left` (ordre gauche → milieu → droite) ; pièce colorée : `getImageData` sur les lignes 0–1 → au moins un pixel d'une couleur de la palette ; attendre ~1,2 s (`browser_wait_for` time) puis relire : la position verticale minimale des pixels colorés a augmenté d'une ligne (30 px) ; `browser_console_messages` (niveau error) → vide. Capture d'écran en preuve.
- Arrêt du serveur : tuer le processus qui écoute sur le port (`npx vite` lance un enfant — guideline language-framework), pas seulement le PID parent.
- Ce test est manuel/MCP (pas de dépendance `@playwright/test` ajoutée : YAGNI, aucune guideline ne l'exige) ; consigner le résultat (étapes + observations) dans Progress du tracking file.

### Étape 8 — Vérifications et clôture du build
- `npm test` (toute la suite, y compris `architecture.test.ts` : les nouveaux fichiers sont hors `src/core/` donc non scannés ; vérifier qu'aucun import navigateur n'a été ajouté dans `src/core/game.ts`), `npm run typecheck`, `npm run build`.
- Mettre à jour `shared-context.md` si l'API réelle diffère de celle notée au start (API & Contracts) et compléter « Main files touched » dans Merge readiness.
- `git add` de tous les fichiers créés/modifiés hors `.scratch/` (ne pas indexer `.scratch/plan/*` modifiés par l'utilisateur ni `.claude/settings.local.json`) ; `git status --porcelain` sans fichier pertinent non indexé, puis statut `to-validate`.
- Notes pour le ship (migration guidelines) : team-practices « Source layout » (fichiers loop/render), « Core domain model » (`level`/`lines` présents dès maintenant ; générateur réel `Math.random` injecté par `main.ts`), `MAX_FRAME_DELTA_MS` / `clampFrameDelta` comme seul point de plafonnement.

### Self-critique (corrections intégrées ci-dessus)
- **Hypothèse `src/ui/`** : la task cite des chemins qui contredisent la guideline committée → réconcilié vers `src/loop/` + `src/render/`, décision tracée (étape « Décision »).
- **`score` existe déjà** : la description dit « ajoute score/level/lines » ; seul `level`/`lines` sont nouveaux — ne pas dupliquer ni réinitialiser la sémantique de `score` (points de drop conservés).
- **Conflit avec la ligne YAGNI de team-practices sur `lines`** : la task prime ; risque qu'un validateur signale une violation de guideline → décision explicite dans shared-context + mise à jour de la guideline au ship.
- **AT-3 arithmétique** : 16 ms × 62 = 992 < 1 000 ≤ 1 008 = 16 × 63 ; 7 ms × 142 = 994 < 1 000 ≤ 1 001 = 7 × 143. Le test doit vérifier « pas avant » (image précédente) et « exactement une » (pas deux), avec des entiers (pas de flottants accumulés). La première image après `start` doit mesurer depuis l'instant du start (`last = now()` dans `startGameLoop`), sinon un premier delta énorme serait plafonné et fausserait le cumul.
- **AT-2 « au plus une ligne »** : avec `gravityElapsed = 0`, 100 ms ne fait rien descendre — le test serait trivialement vrai même sans plafond si l'on ne vérifie que `y`. Correction : asserter aussi que `update` reçoit exactement 100, et ajouter le cas `gravityElapsed: 950` (descend d'une ligne, pas de cinq).
- **Delta négatif** (horloge non monotone / premier timestamp) : non couvert par les AT → `Math.max(0, …)` + test.
- **Double clic sur Démarrer** : lancerait deux boucles (gravité ×2) → bouton désactivé au clic.
- **Faux contexte 2D en environnement `node`** : `CanvasRenderingContext2D` n'existe qu'en type ; utiliser `Pick<...>` en type uniquement (`import type` implicite, `verbatimModuleSyntax`) et un objet littéral en test — aucun besoin de jsdom (environnement de test inchangé).
- **Coordonnées de l'`I` au spawn (`y = -1`)** : ses blocs sont en ligne 0 (ligne interne 1) → rendus normalement ; le filtre `y < 0` est seulement défensif.
- **Rendu « 200 cellules de fond »** : si le quadrillage était fait par `fillRect`, le compte de 200 serait ambigu → quadrillage par `strokeRect` (ou `strokeStyle`), seuls les fonds utilisent `fillRect` + `BOARD_BACKGROUND`.
- **HUD « même image »** : garanti par la boucle qui appelle `render` (renderer + HUD) juste après `update` dans le même callback ; testé en intégration.
- **Playwright « la pièce descend »** : lire des pixels du canvas est plus fiable qu'un snapshot d'accessibilité (canvas opaque) ; tolérer le tirage aléatoire (type de pièce inconnu) en cherchant n'importe quelle couleur de palette, et l'éventualité qu'un `I` démarre en ligne 0.
- **Dérive TS 7 / Vite 8** : `import.meta.glob` avec `query: '?raw'` est déjà utilisé et fonctionne dans ce projet (architecture.test.ts) ; `import './style.css'` est le pattern Vite standard — vérifier via Context7 seulement en cas d'échec.

## Progress

### Build — 27-11-2026
- TDD: 16 new tests written red first (assertion failures via empty stubs), then implemented; `npm test` 192/192, `npm run typecheck` + `npm run build` OK.
- Deviation from plan: the defensive `y < 0` filter in `renderBoard` was dropped (YAGNI — `collides` guarantees blocks are on the board).
- `index.html` gets `<link rel="icon" href="data:,">`: the default `/favicon.ico` 404 was the only console error in the smoke test.
- AT-8 smoke (Playwright MCP, Vite dev server http://localhost:5173/, then server stopped and browser closed): "Démarrer" button present; after click the button is disabled, canvas is 300×600, HUD right edge 286.5 ≤ canvas left 310.5, canvas right 614.5 ≤ NEXT left 638.5; HUD shows 0 / 1 / 0; a piece in palette colour (#d500f9, T) is drawn and falls 2 rows (60 px) in 2 124 ms of in-page rAF time; no console error after the favicon fix (only warning = `willReadFrequently`, caused by the test's own `getImageData` probes). Screenshot: `.scratch/game-loop-and-rendering-smoke.png` (not staged).

### Validate — 27-11-2026
- Staging guard: OK (only `.scratch/` entries unstaged/untracked).
- Tests: PASS — `npm test` 192/192 (15 files); `npm run typecheck` OK.
- Review (staged diff): GO — correctness, performance, security, style, coverage, craft OK. Non-blocking: `Math.random` in `main.ts` and `level`/`lines` in `GameState` deviate from two team-practices lines; both are documented decisions in shared-context, to migrate into team-practices at ship.
- Acceptance: PASS overall — AT-1..AT-7 covered by unit tests (game-loop, board-renderer, palette, hud, game, lock). AT-8 re-run via Playwright MCP (http://localhost:5173/): Démarrer present then disabled after click; canvas 300×600; HUD right 286.5 ≤ canvas left 310.5, canvas right 614.5 ≤ NEXT left 638.5; HUD 0/1/0; J piece (#2979ff) drawn and fell 30 px (one row) in 1 305 ms; 0 console errors. Dev server stopped, browser closed, `.playwright-mcp/` removed.

### Ship — 27-11-2026
- Readiness: OK to ship — no other IN_PROGRESS branch in Merge readiness, no pending foreign API/constraint.
- Migrations: team-practices (Source layout: `src/ui/` → `src/loop/` + `src/render/` mapping, palette/canvas constants, jsdom-free browser-layer testing; Core domain model: `GameState` `level`/`lines`, real `Math.random` injected only from `main.ts`, single frame-cap point in the loop) and language-framework (Vite smoke test, `data:,` favicon, CSS import from `main.ts`). The superseded YAGNI line on `lines` and the `createSeededRandom` default were corrected. shared-context cleaned.
- Retro: (1) slowdown — the task file cited `src/ui/...` paths and a "no `lines` until score-and-levels" constraint contradicting committed guidelines, forcing reconciliation decisions at start; the favicon 404 cost a smoke-test iteration. (2) A guideline mapping task paths onto the layer folders prevents the first (now added to team-practices); the favicon note is now in language-framework. (3) Plan was precise (AT arithmetic, edge cases pre-identified); only deviation was dropping a defensive `y < 0` filter (YAGNI).
