# 01 — Puits, pièces, apparition et tirage

## Objectif
Définir la grille de jeu, les 7 types de pièces, leur position d'apparition et la façon dont elles sont tirées au sort.

## Règles métier

### Puits
- **BRD-01** — Le puits mesure **10 colonnes × 20 lignes**. Toutes les lignes sont visibles.
- **BRD-02** — Une cellule est soit **vide**, soit **occupée**. Une cellule occupée mémorise le type de la pièce qui l'a remplie, pour l'affichage de sa couleur.
- **BRD-03** — Au début d'une partie, toutes les cellules sont vides.

### Pièces
- **PCE-01** — Il existe 7 types de pièces : `I O T S Z J L`. Chacune est formée de 4 blocs.
- **PCE-02** — Chaque pièce est définie par une **boîte englobante** carrée. Formes à l'apparition (état de rotation 0), `X` = bloc :

```
I (4×4)      O (2×2)    T (3×3)    S (3×3)    Z (3×3)    J (3×3)    L (3×3)
. . . .      X X        . X .      . X X      X X .      X . .      . . X
X X X X      X X        X X X      X X .      . X X      X X X      X X X
. . . .                 . . .      . . .      . . .      . . .      . . .
. . . .
```

- **PCE-03** — Chaque type a une couleur distincte, définie par la charte graphique du projet. Aucune palette n'est imposée.

### Apparition
- **SPN-01** — Position d'apparition de la boîte englobante (coin haut-gauche) :
  - pièces 3×3 (`T S Z J L`) : `x = 3`, `y = 0` → la pièce occupe les colonnes 3 à 5 ;
  - pièce `I` (4×4) : `x = 3`, `y = -1` → ses 4 blocs sont sur la ligne 0, colonnes 3 à 6 ;
  - pièce `O` (2×2) : `x = 4`, `y = 0` → colonnes 4 et 5, lignes 0 et 1.
- **SPN-02** — Une pièce apparaît dans son état de rotation 0.
- **SPN-03** — Une partie de la boîte englobante peut sortir du puits. Seuls les **blocs** de la pièce comptent pour les collisions.
- **SPN-04** — Si au moins un bloc de la pièce qui apparaît chevauche une cellule occupée, la partie est perdue (voir `08-game-over-restart.md`).

### Tirage
- **RNG-01** — Chaque nouvelle pièce est tirée au hasard parmi les 7 types, avec une **probabilité égale** (1/7), indépendamment des tirages précédents.
- **RNG-02** — Le générateur aléatoire est **injectable**. Avec un générateur déterministe, on obtient une séquence de pièces prévisible.
- **RNG-03** — Au démarrage d'une partie, on tire deux pièces : la première devient la pièce active, la seconde la pièce suivante.

## Cas limites
- Une pièce `I` apparaît avec `y = -1`. Sa ligne supérieure vide est hors du puits, ce qui est autorisé (SPN-03).
- Un générateur qui renvoie toujours la même valeur produit toujours le même type. Ce n'est pas une erreur.

## Critères d'acceptation

**AC-01.1 — Puits vide au démarrage** *(BRD-01, BRD-03)*
- **Given** une nouvelle partie
- **When** l'état initial est créé
- **Then** le puits fait 10 × 20 et toutes ses cellules sont vides

**AC-01.2 — Apparition d'une pièce T** *(PCE-02, SPN-01, SPN-02)*
- **Given** un puits vide et un générateur qui tire `T`
- **When** la pièce apparaît
- **Then** ses blocs sont en `(4,0) (3,1) (4,1) (5,1)`

**AC-01.3 — Apparition d'une pièce I** *(SPN-01, SPN-03)*
- **Given** un puits vide et un générateur qui tire `I`
- **When** la pièce apparaît
- **Then** ses blocs sont en `(3,0) (4,0) (5,0) (6,0)`

**AC-01.4 — Apparition d'une pièce O** *(SPN-01)*
- **Given** un puits vide et un générateur qui tire `O`
- **When** la pièce apparaît
- **Then** ses blocs sont en `(4,0) (5,0) (4,1) (5,1)`

**AC-01.5 — Tirage déterministe** *(RNG-02, RNG-03)*
- **Given** un générateur injecté qui produit la séquence `L, S, I`
- **When** une partie démarre puis qu'une pièce est verrouillée
- **Then** la première pièce active est `L` avec `S` en suivante, puis la pièce active devient `S` avec `I` en suivante

**AC-01.6 — Distribution uniforme** *(RNG-01)*
- **Given** le générateur par défaut avec une graine fixée
- **When** 7 000 pièces sont tirées
- **Then** chaque type apparaît entre 850 et 1 150 fois
