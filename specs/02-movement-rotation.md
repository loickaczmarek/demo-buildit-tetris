# 02 — Déplacements, rotations et collisions

## Objectif
Définir comment la pièce active se déplace et pivote, et quand un mouvement est refusé.
Cette spec décrit les **actions du cœur de jeu**. Leur déclenchement au clavier est décrit dans `03-input-handling.md`.

## Règles métier

### Collisions
- **COL-01** — Une position est **valide** si chaque bloc de la pièce est dans le puits (`0 ≤ x ≤ 9`, `0 ≤ y ≤ 19`) et sur une cellule vide.
- **COL-02** — Un mouvement (déplacement ou rotation) n'est appliqué que si la position d'arrivée est valide. Sinon il est **refusé** et la pièce ne bouge pas. Un refus n'est pas une erreur et n'a aucun autre effet.

### Déplacements latéraux
- **MOV-01** — L'action **gauche** déplace la pièce d'une colonne vers la gauche (`x - 1`).
- **MOV-02** — L'action **droite** déplace la pièce d'une colonne vers la droite (`x + 1`).
- **MOV-03** — Un déplacement latéral ne verrouille jamais la pièce, même si elle repose sur une surface.

### Rotations
- **ROT-01** — L'action **rotation horaire** fait tourner la boîte englobante de 90° dans le sens des aiguilles d'une montre : `nouvelle[ligne][col] = ancienne[N-1-col][ligne]`, avec `N` la taille de la boîte.
- **ROT-02** — L'action **rotation anti-horaire** fait tourner la boîte englobante de 90° dans le sens inverse : `nouvelle[ligne][col] = ancienne[col][N-1-ligne]`.
- **ROT-03** — La rotation se fait **sur place** : le coin haut-gauche de la boîte englobante ne bouge pas.
- **ROT-04** — Aucun décalage automatique n'est tenté (pas de wall kick). Si la position après rotation est invalide, la rotation est refusée (COL-02).
- **ROT-05** — La pièce `O` est inchangée par une rotation. L'action est acceptée, sans effet.
- **ROT-06** — 4 rotations dans le même sens ramènent la pièce à son état initial.
- **ROT-07** — Une rotation ne verrouille jamais la pièce.

## Cas limites
- Pièce contre le mur gauche + action gauche → refusée.
- Pièce `I` horizontale contre le mur droit (colonnes 6 à 9) + rotation → si la position verticale obtenue sort du puits ou chevauche un bloc, la rotation est refusée.
- Pièce `I` à l'apparition (`y = -1`) + rotation → les blocs verticaux passeraient en `y = -1`, hors du puits : rotation refusée. Elle devient possible dès que la pièce est descendue d'une ligne.

## Critères d'acceptation

**AC-02.1 — Déplacement à gauche** *(MOV-01)*
- **Given** une pièce `T` à l'apparition dans un puits vide
- **When** l'action gauche est appliquée
- **Then** ses blocs sont en `(3,0) (2,1) (3,1) (4,1)`

**AC-02.2 — Mur gauche** *(COL-01, COL-02)*
- **Given** une pièce `T` dont un bloc est en colonne 0
- **When** l'action gauche est appliquée
- **Then** la pièce ne bouge pas

**AC-02.3 — Blocage par une cellule occupée** *(COL-02)*
- **Given** une pièce `O` en colonnes 4–5 et la cellule `(6,1)` occupée
- **When** l'action droite est appliquée
- **Then** la pièce ne bouge pas

**AC-02.4 — Rotation horaire du T** *(ROT-01, ROT-03)*
- **Given** une pièce `T` à l'état 0 avec sa boîte en `(3,1)` dans un puits vide
- **When** la rotation horaire est appliquée
- **Then** la forme dans la boîte devient
  ```
  . X .
  . X X
  . X .
  ```
  et la boîte est toujours en `(3,1)`

**AC-02.5 — Rotation anti-horaire du T** *(ROT-02)*
- **Given** la même pièce `T` à l'état 0
- **When** la rotation anti-horaire est appliquée
- **Then** la forme devient
  ```
  . X .
  X X .
  . X .
  ```

**AC-02.6 — Rotation refusée** *(ROT-04, COL-02)*
- **Given** une pièce `I` verticale contre le mur gauche (blocs en colonne 0, boîte en `x = -2`)
- **When** une rotation est appliquée et que la position horizontale obtenue sortirait du puits
- **Then** la pièce garde sa position et son orientation

**AC-02.7 — Cycle complet** *(ROT-06)*
- **Given** n'importe quelle pièce dans un puits vide, assez bas pour pivoter librement
- **When** 4 rotations horaires sont appliquées
- **Then** la pièce retrouve exactement sa forme et sa position initiales

**AC-02.8 — Rotation du O** *(ROT-05)*
- **Given** une pièce `O`
- **When** une rotation est appliquée
- **Then** ses blocs sont inchangés
