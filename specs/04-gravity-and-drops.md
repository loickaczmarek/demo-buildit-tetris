# 04 — Gravité, chutes et verrouillage

## Objectif
Définir la descente automatique de la pièce, les deux chutes déclenchées par le joueur et le moment où la pièce se fige dans le puits.

## Règles métier

### Gravité
- **GRV-01** — À chaque **tick de gravité**, la pièce active descend d'une ligne (`y + 1`).
- **GRV-02** — L'intervalle entre deux ticks dépend du niveau (table dans `06-score-and-levels.md`).
- **GRV-03** — La gravité utilise le **temps écoulé** fourni à chaque image. Un compteur accumule ce temps. Dès qu'il dépasse l'intervalle, un tick a lieu et l'intervalle est soustrait du compteur (NFR-04).
- **GRV-04** — Le compteur de gravité est remis à zéro à l'apparition de chaque nouvelle pièce.

### Verrouillage
- **LCK-01** — Si la pièce ne peut pas descendre lors d'un tick de gravité, parce que la position d'arrivée est invalide, elle est **verrouillée immédiatement**. Il n'y a pas de délai de verrouillage.
- **LCK-02** — Au verrouillage, chaque bloc de la pièce devient une cellule occupée du puits, avec le type de la pièce.
- **LCK-03** — Après chaque verrouillage, dans cet ordre :
  1. suppression des lignes complètes (`05-line-clear.md`) ;
  2. mise à jour du score, des lignes et du niveau (`06-score-and-levels.md`) ;
  3. la pièce suivante devient la pièce active et une nouvelle pièce suivante est tirée ;
  4. contrôle de fin de partie à l'apparition (`08-game-over-restart.md`).
- **LCK-04** — Une pièce qui repose sur une surface peut encore être déplacée ou pivotée **jusqu'au prochain tick de gravité**. Si elle peut alors descendre, elle continue sa chute.

### Chute accélérée (soft drop)
- **SFT-01** — Tant que `↓` est maintenue, la pièce descend d'une ligne toutes les **50 ms**, ou à l'intervalle de gravité du niveau s'il est plus court.
- **SFT-02** — Le premier pas de chute accélérée est immédiat à l'appui sur `↓`.
- **SFT-03** — Chaque ligne descendue **par la chute accélérée** rapporte **1 point**. Les descentes dues à la gravité normale ne rapportent rien.
- **SFT-04** — Si un pas de chute accélérée est bloqué, la pièce est verrouillée (même règle que LCK-01).
- **SFT-05** — Au relâchement de `↓`, la gravité normale reprend.

### Chute instantanée (hard drop)
- **HRD-01** — L'action **chute instantanée** fait descendre la pièce à la position valide la plus basse de sa colonne, en une seule fois.
- **HRD-02** — La pièce est **verrouillée immédiatement** après la chute instantanée.
- **HRD-03** — Chaque ligne parcourue rapporte **2 points**.
- **HRD-04** — Une chute instantanée sur une pièce qui ne peut déjà plus descendre la verrouille sur place (0 point).

## Cas limites
- Plusieurs ticks dans une même image, par exemple au plafond de 100 ms avec un niveau rapide : ils sont appliqués un par un. Si la pièce se verrouille au premier, les ticks restants ne s'appliquent pas à la nouvelle pièce, car le compteur est remis à zéro (GRV-04).
- Chute accélérée et gravité ne se cumulent pas : pendant la chute accélérée, c'est elle qui fixe le rythme.

## Critères d'acceptation

**AC-04.1 — Descente par la gravité** *(GRV-01, GRV-03)*
- **Given** une pièce `T` à l'apparition, niveau 1 (1 000 ms par ligne)
- **When** 1 000 ms s'écoulent
- **Then** la pièce est descendue d'une ligne

**AC-04.2 — Pas de descente avant l'intervalle** *(GRV-03)*
- **Given** une pièce au niveau 1
- **When** 999 ms s'écoulent
- **Then** la pièce n'a pas bougé

**AC-04.3 — Verrouillage au sol** *(LCK-01, LCK-02)*
- **Given** une pièce `O` dont les blocs du bas sont sur la ligne 19
- **When** un tick de gravité a lieu
- **Then** les cellules `(4,18) (5,18) (4,19) (5,19)` sont occupées par `O` et une nouvelle pièce active apparaît

**AC-04.4 — Glissement avant verrouillage** *(LCK-04)*
- **Given** une pièce qui repose sur un bloc, avec une colonne vide à sa droite
- **When** le joueur la déplace à droite avant le tick suivant
- **Then** au tick suivant, la pièce descend dans la colonne libre au lieu de se verrouiller

**AC-04.5 — Chute accélérée** *(SFT-01, SFT-02, SFT-03)*
- **Given** une pièce `T` à l'apparition, niveau 1, score 0
- **When** `↓` est maintenue pendant 100 ms
- **Then** la pièce est descendue de 3 lignes (1 immédiate + 2 × 50 ms) et le score vaut 3

**AC-04.6 — Chute instantanée** *(HRD-01, HRD-02, HRD-03)*
- **Given** une pièce `O` en lignes 0–1 dans un puits vide, score 0
- **When** la chute instantanée est appliquée
- **Then** la pièce est verrouillée en lignes 18–19 et le score vaut 36 (18 lignes × 2)

**AC-04.7 — Chute instantanée sur un empilement** *(HRD-01)*
- **Given** une pièce `O` en colonnes 4–5 et la ligne 19 entièrement occupée sauf les colonnes 4 et 5
- **When** la chute instantanée est appliquée
- **Then** la pièce est verrouillée en lignes 18–19, colonnes 4–5
