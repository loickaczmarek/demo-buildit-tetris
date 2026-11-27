# Blockfall — Vue d'ensemble

## 1. Vision

**Blockfall** est un jeu de puzzle à blocs qui tombent, jouable dans un navigateur au clavier.
Des pièces de 4 carrés descendent une à une dans un puits. Le joueur les déplace et les fait pivoter pour former des lignes horizontales complètes, qui disparaissent et rapportent des points. La vitesse augmente avec la progression. La partie s'arrête quand une nouvelle pièce ne peut plus apparaître.

Blockfall a son propre nom et sa propre identité visuelle. Il ne reprend ni la marque, ni les visuels, ni la musique d'un jeu existant.

Le projet sert de démonstration au kit de skills **buildit**. Le périmètre est volontairement limité aux règles classiques, et chaque règle doit pouvoir être testée automatiquement.

## 2. Périmètre

### Inclus
- Une partie sans fin (pas de mode sprint ni contre-la-montre)
- 7 types de pièces, tirage aléatoire uniforme
- Déplacements gauche/droite, rotations horaire et anti-horaire, chute accélérée, chute instantanée
- Suppression des lignes complètes, score, niveaux, vitesse croissante
- Aperçu de la pièce suivante
- Fin de partie et redémarrage
- Top 10 des meilleurs scores avec initiales, sauvegardé localement

### Exclus
- Pause / reprise
- Réserve de pièce (hold), pièce fantôme
- Décalages de rotation contre les murs (wall kicks), délai de verrouillage
- Figures spéciales (T-spin), combos, bonus d'enchaînement
- Contrôles tactiles, son, multijoueur, backend

## 3. Glossaire

| Terme | Définition |
|---|---|
| **Puits** (board) | La grille de jeu : 10 colonnes × 20 lignes. |
| **Cellule** | Une case du puits, vide ou occupée par un bloc. |
| **Pièce** | Un ensemble de 4 blocs contigus, de l'un des 7 types `I O T S Z J L`. |
| **Pièce active** | La pièce que le joueur contrôle actuellement. |
| **Pièce suivante** | La pièce qui apparaîtra après la pièce active. |
| **Boîte englobante** | La matrice carrée (2×2, 3×3 ou 4×4) qui définit la forme d'une pièce et sert de base à sa rotation. |
| **Collision** | Un bloc de la pièce se retrouve hors du puits ou sur une cellule occupée. |
| **Verrouillage** (lock) | La pièce active est figée dans le puits et ses blocs deviennent des cellules occupées. |
| **Tick de gravité** | L'instant où la gravité fait descendre la pièce active d'une ligne. |
| **Chute accélérée** (soft drop) | Le joueur maintient ↓ pour faire descendre la pièce plus vite. |
| **Chute instantanée** (hard drop) | Le joueur pose la pièce immédiatement à la position la plus basse possible. |
| **DAS** | *Delayed Auto Shift* : délai entre l'appui sur une touche de déplacement et le début de la répétition automatique. |
| **ARR** | *Auto Repeat Rate* : intervalle entre deux déplacements répétés automatiquement. |

## 4. Conventions

- **Coordonnées** : `(x, y)`, `x` = colonne de 0 (gauche) à 9 (droite), `y` = ligne de 0 (haut) à 19 (bas).
- **Notation des grilles dans les tests** : `.` = vide, `#` = cellule occupée, une lettre (`T`, `I`…) = bloc de la pièce active.
- **Identifiants des règles** : `<préfixe>-<n°>` (ex. `MOV-03`). Chaque critère d'acceptation cite les règles qu'il couvre.

## 5. États de l'application

```
 ┌────────────┐  Entrée / bouton   ┌───────────┐  pièce bloquée   ┌─────────────┐
 │  ACCUEIL   │ ─────────────────▶ │ EN JEU    │ ───────────────▶ │  GAME OVER  │
 │ (top 10)   │                    │           │  à l'apparition  │ (+ saisie   │
 └────────────┘                    └───────────┘                  │  initiales) │
       ▲                                 ▲                        └──────┬──────┘
       │                                 └──── Rejouer ──────────────────┤
       └─────────────────────────── Accueil ─────────────────────────────┘
```

## 6. Exigences transverses : réactivité et fluidité

Le jeu doit **répondre immédiatement aux commandes** et **s'afficher sans saccade**. On ne parle pas ici de performance au sens de la charge ou du débit. C'est une exigence de **réactivité** (latence entre l'appui et l'effet visible) et de **fluidité** (régularité de l'affichage et de la vitesse de jeu). Un jeu d'action dont les commandes répondent avec retard ou irrégulièrement est injouable, même si ses règles sont justes.

| ID | Exigence | Critère vérifiable |
|---|---|---|
| **NFR-01** | **Latence de commande** : l'effet d'un appui est visible à l'image suivante. | Un appui reçu entre deux images est appliqué et dessiné à l'image suivante (≤ 1 image, soit ~16 ms à 60 Hz). |
| **NFR-02** | **Aucune commande perdue** : tous les appuis sont pris en compte, dans l'ordre. | 3 appuis sur → dans la même image déplacent la pièce de 3 colonnes (sauf collision). |
| **NFR-03** | **Répétition maîtrisée par le jeu** : la répétition des touches maintenues ne dépend pas de la configuration clavier du système. | Voir `03-input-handling.md` (DAS / ARR). |
| **NFR-04** | **Vitesse indépendante de l'écran** : la gravité dépend du temps écoulé, pas du nombre d'images. | Au niveau 1, une pièce descend d'une ligne par seconde, que l'écran tourne à 60 Hz ou à 144 Hz. |
| **NFR-05** | **Affichage synchronisé** : le rendu suit la fréquence de l'écran (`requestAnimationFrame`). | Aucune boucle `setInterval` pour le rendu. |
| **NFR-06** | **Pas de saut après une interruption** : si l'onglet est masqué puis réaffiché, la pièce ne fait pas un bond de plusieurs lignes. | Le temps écoulé pris en compte par image est plafonné à 100 ms. |
| **NFR-07** | **Pas de défilement parasite** : les touches du jeu ne font pas défiler la page. | Les flèches et Espace n'ont pas leur comportement par défaut pendant la partie. |
| **NFR-08** | **Rendu léger** : redessiner le puits ne doit pas provoquer de saccades. | Rendu en Canvas 2D. Aucun framework de composants ne refait le rendu de la grille à chaque image. |

## 7. Contraintes techniques

- **Langage** : TypeScript.
- **Outillage** : Vite (serveur de développement et build), Vitest (tests).
- **Rendu** : Canvas 2D, sans framework de composants pour la grille. Les écrans annexes (accueil, top 10, saisie des initiales) peuvent être en DOM simple.
- **Architecture** :
  - **Cœur de jeu pur** : la logique est indépendante du navigateur. Elle prend la forme de fonctions `état + action → nouvel état`, sans accès au DOM, au temps réel ni au hasard global.
  - **Hasard injectable** : le tirage des pièces utilise un générateur fourni de l'extérieur, ce qui rend les tests déterministes.
  - **Temps injectable** : la gravité et la répétition des touches reçoivent le temps écoulé en paramètre, ce qui les rend testables sans attendre.
  - **Couches fines autour du cœur** : clavier → actions, boucle `requestAnimationFrame`, rendu Canvas, stockage `localStorage`.
- **Pas de backend.** Tout fonctionne côté navigateur.
- **Navigateurs cibles** : dernières versions de Chrome, Firefox, Edge et Safari sur ordinateur.

## 8. Features et ordre de réalisation

| # | Spec | Dépend de |
|---|---|---|
| 1 | [`01-board-and-pieces.md`](01-board-and-pieces.md) — Puits, pièces, apparition, tirage | — |
| 2 | [`02-movement-rotation.md`](02-movement-rotation.md) — Déplacements, rotations, collisions | 1 |
| 3 | [`03-input-handling.md`](03-input-handling.md) — Clavier, répétition, réactivité | 2 |
| 4 | [`04-gravity-and-drops.md`](04-gravity-and-drops.md) — Gravité, chutes, verrouillage | 2 |
| 5 | [`05-line-clear.md`](05-line-clear.md) — Lignes complètes | 4 |
| 6 | [`06-score-and-levels.md`](06-score-and-levels.md) — Score, niveaux, vitesse | 4, 5 |
| 7 | [`07-next-piece-preview.md`](07-next-piece-preview.md) — Pièce suivante | 1 |
| 8 | [`08-game-over-restart.md`](08-game-over-restart.md) — Fin de partie, redémarrage | 1, 4 |
| 9 | [`09-high-scores.md`](09-high-scores.md) — Top 10 | 6, 8 |

Chaque spec peut être fournie telle quelle à `/buildit-feature-discover` ou `/buildit-feature-start`.
