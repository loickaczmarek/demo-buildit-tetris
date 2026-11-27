# 06 — Score, niveaux et vitesse

## Objectif
Définir le calcul des points, la progression des niveaux et la vitesse de chute associée.

## Règles métier

### Score
- **SCO-01** — Le score démarre à **0**.
- **SCO-02** — Points pour les lignes supprimées en un seul verrouillage, multipliés par le niveau **au moment du verrouillage**, c'est-à-dire avant un éventuel passage de niveau dû à ces lignes :

| Lignes supprimées | Points |
|---|---|
| 1 | 100 × niveau |
| 2 | 300 × niveau |
| 3 | 500 × niveau |
| 4 | 800 × niveau |

- **SCO-03** — Chute accélérée : +1 point par ligne descendue (`04-gravity-and-drops.md`, SFT-03). Ce bonus ne dépend pas du niveau.
- **SCO-04** — Chute instantanée : +2 points par ligne parcourue (HRD-03). Ce bonus ne dépend pas du niveau.
- **SCO-05** — Le score est un entier positif, sans plafond.

### Lignes et niveaux
- **LVL-01** — Le compteur de lignes démarre à **0** et augmente du nombre de lignes supprimées.
- **LVL-02** — Le niveau démarre à **1**.
- **LVL-03** — Niveau = `1 + floor(lignes / 10)`. On passe au niveau 2 à 10 lignes, au niveau 3 à 20 lignes, etc. Le niveau n'a pas de maximum.
- **LVL-04** — Un passage de niveau prend effet pour la pièce suivante, avec le nouvel intervalle de gravité.

### Vitesse
- **SPD-01** — L'intervalle de gravité (temps pour descendre d'une ligne) suit cette table :

| Niveau | ms / ligne | Niveau | ms / ligne | Niveau | ms / ligne |
|---|---|---|---|---|---|
| 1 | 1000 | 6 | 500 | 11 | 250 |
| 2 | 900 | 7 | 450 | 12 | 200 |
| 3 | 800 | 8 | 400 | 13 | 150 |
| 4 | 700 | 9 | 350 | 14 | 120 |
| 5 | 600 | 10 | 300 | **15 et +** | **100** |

- **SPD-02** — Au-delà du niveau 15, la vitesse ne change plus, mais le multiplicateur de score continue d'augmenter.

### Affichage
- **HUD-01** — Pendant la partie, le **score**, le **niveau** et le **nombre de lignes** sont affichés en permanence et mis à jour dès qu'ils changent.

## Critères d'acceptation

**AC-06.1 — État initial** *(SCO-01, LVL-01, LVL-02)*
- **Given** une nouvelle partie
- **Then** score = 0, lignes = 0, niveau = 1, intervalle = 1 000 ms

**AC-06.2 — Une ligne au niveau 1** *(SCO-02)*
- **Given** score 0, niveau 1
- **When** un verrouillage supprime 1 ligne
- **Then** le score vaut 100

**AC-06.3 — Quatre lignes au niveau 3** *(SCO-02)*
- **Given** score 0, niveau 3
- **When** un verrouillage supprime 4 lignes
- **Then** le score vaut 2 400

**AC-06.4 — Multiplicateur avant passage de niveau** *(SCO-02, LVL-03)*
- **Given** 8 lignes, niveau 1, score 0
- **When** un verrouillage supprime 3 lignes
- **Then** le score vaut 500 (niveau 1 appliqué), lignes = 11, niveau = 2

**AC-06.5 — Passage au niveau 2** *(LVL-03, LVL-04, SPD-01)*
- **Given** 9 lignes, niveau 1
- **When** un verrouillage supprime 1 ligne
- **Then** niveau = 2 et la pièce suivante descend à 900 ms par ligne

**AC-06.6 — Plafond de vitesse** *(SPD-01, SPD-02)*
- **Given** 160 lignes
- **Then** niveau = 17, intervalle = 100 ms, et 1 ligne supprimée rapporte 1 700 points

**AC-06.7 — Bonus de chute indépendants du niveau** *(SCO-03, SCO-04)*
- **Given** niveau 5
- **When** une chute instantanée parcourt 10 lignes sans compléter de ligne
- **Then** le score augmente de 20
