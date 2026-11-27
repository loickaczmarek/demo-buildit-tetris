# 05 — Suppression des lignes complètes

## Objectif
Définir quand une ligne est complète, comment elle disparaît et comment le reste du puits descend.

## Règles métier
- **CLR-01** — Une ligne est **complète** quand ses 10 cellules sont occupées.
- **CLR-02** — La détection a lieu **uniquement juste après un verrouillage**, sur tout le puits.
- **CLR-03** — Toutes les lignes complètes sont supprimées **en même temps**, de 1 à 4 lignes, adjacentes ou non.
- **CLR-04** — Les lignes situées au-dessus d'une ligne supprimée descendent d'autant de lignes qu'il y a de lignes supprimées en dessous d'elles. Leur contenu est conservé tel quel : les blocs ne « tombent » pas individuellement dans les trous.
- **CLR-05** — Des lignes vides sont ajoutées en haut du puits pour qu'il garde 20 lignes.
- **CLR-06** — Le nombre de lignes supprimées est transmis au calcul du score et des niveaux (`06-score-and-levels.md`).
- **CLR-07** — La suppression est instantanée : aucune animation ne bloque le jeu. Une animation visuelle est permise si elle ne retarde pas l'apparition de la pièce suivante.

## Cas limites
- Lignes complètes non adjacentes (ex. lignes 17 et 19, ligne 18 incomplète) : les deux sont supprimées et la ligne 18 descend en ligne 19.
- Un verrouillage sans ligne complète transmet `0` au calcul du score.
- Il est impossible de supprimer plus de 4 lignes d'un coup, car une pièce couvre au plus 4 lignes.

## Critères d'acceptation

**AC-05.1 — Une ligne** *(CLR-01, CLR-03, CLR-05)*
- **Given** la ligne 19 occupée sauf en `(9,19)`, et une pièce `I` verticale qui va se verrouiller en colonne 9, lignes 16 à 19
- **When** la pièce est verrouillée
- **Then** la ligne 19 est supprimée, les 3 blocs du `I` restant en colonne 9 sont en lignes 17 à 19, et 1 ligne est transmise au score

**AC-05.2 — Quatre lignes** *(CLR-03)*
- **Given** les lignes 16 à 19 occupées sauf en colonne 0
- **When** une pièce `I` verticale est verrouillée en colonne 0, lignes 16 à 19
- **Then** le puits est entièrement vide et 4 lignes sont transmises au score

**AC-05.3 — Lignes non adjacentes** *(CLR-03, CLR-04)*
- **Given** ce bas de puits, la pièce active étant posée dans le trou de la colonne 9 :
  ```
  ligne 16 : .........I
  ligne 17 : #########I
  ligne 18 : ####.####I
  ligne 19 : #########I
  ```
- **When** la pièce est verrouillée
- **Then** les lignes 17 et 19 sont supprimées et le bas du puits devient
  ```
  ligne 18 : .........#
  ligne 19 : ####.#####
  ```

**AC-05.4 — Les blocs ne comblent pas les trous** *(CLR-04)*
- **Given** un bloc isolé en `(2,15)` au-dessus d'un trou, et la ligne 19 qui devient complète
- **When** la ligne 19 est supprimée
- **Then** le bloc est en `(2,16)`, exactement une ligne plus bas, même si les cellules en dessous sont vides

**AC-05.5 — Pas de ligne complète** *(CLR-02, CLR-06)*
- **Given** un puits sans ligne complète
- **When** une pièce est verrouillée sans compléter de ligne
- **Then** le puits contient seulement les blocs de la pièce en plus, et 0 ligne est transmise au score
