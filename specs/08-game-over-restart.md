# 08 — Démarrage, fin de partie et redémarrage

## Objectif
Définir comment une partie commence, quand elle se termine et comment en relancer une.

## Règles métier

### Démarrage
- **GAM-01** — Au chargement de la page, le jeu affiche l'écran **ACCUEIL** : nom du jeu, rappel des touches, top 10 (`09-high-scores.md`) et invitation à appuyer sur `Entrée` ou à cliquer sur « Jouer ».
- **GAM-02** — Démarrer une partie réinitialise entièrement l'état : puits vide, score 0, lignes 0, niveau 1, deux nouvelles pièces tirées (RNG-03).

### Fin de partie
- **GAM-03** — La partie est **perdue** quand la nouvelle pièce active, à son apparition, chevauche au moins une cellule occupée (SPN-04).
- **GAM-04** — À la fin de partie, la pièce qui n'a pas pu apparaître n'est pas ajoutée au puits. La gravité et les commandes de jeu s'arrêtent.
- **GAM-05** — L'écran **GAME OVER** affiche le score final, le niveau atteint et le nombre de lignes. Le puits reste visible en arrière-plan.
- **GAM-06** — Si le score se qualifie pour le top 10, la saisie des initiales est proposée **avant** les boutons de redémarrage (`09-high-scores.md`).

### Redémarrage
- **GAM-07** — Depuis GAME OVER, une fois la saisie éventuelle des initiales terminée :
  - `Entrée` ou le bouton **« Rejouer »** démarre immédiatement une nouvelle partie (GAM-02) ;
  - le bouton **« Accueil »** revient à l'écran ACCUEIL.
- **GAM-08** — Une nouvelle partie ne garde aucune trace de la précédente, sauf le top 10.

## Cas limites
- Une pièce peut se verrouiller en partie au-dessus d'autres blocs sans provoquer de fin de partie : seule compte la collision **à l'apparition** de la pièce suivante.
- Une ligne supprimée par le dernier verrouillage peut libérer la zone d'apparition. La suppression des lignes a lieu avant le contrôle d'apparition (LCK-03), donc la partie continue.

## Critères d'acceptation

**AC-08.1 — Écran d'accueil** *(GAM-01)*
- **Given** la page vient d'être chargée
- **Then** l'écran ACCUEIL est affiché et aucune pièce ne tombe

**AC-08.2 — Démarrage** *(GAM-02)*
- **Given** l'écran ACCUEIL
- **When** `Entrée` est appuyée
- **Then** une partie démarre avec un puits vide, score 0, niveau 1, et une pièce active et une pièce suivante

**AC-08.3 — Fin de partie** *(GAM-03, GAM-04)*
- **Given** un puits où la cellule `(4,1)` est occupée et un générateur qui tire `T` comme pièce suivante
- **When** la pièce active est verrouillée sans supprimer de ligne
- **Then** la partie passe à GAME OVER et la cellule `(4,1)` est inchangée

**AC-08.4 — Zone libérée par une ligne** *(GAM-03, LCK-03)*
- **Given** un verrouillage qui complète une ligne dont la suppression libère la zone d'apparition
- **When** la pièce suivante apparaît
- **Then** la partie continue

**AC-08.5 — Commandes inactives après la fin** *(GAM-04)*
- **Given** l'écran GAME OVER
- **When** les flèches ou `Espace` sont appuyées
- **Then** rien ne change dans le puits

**AC-08.6 — Rejouer** *(GAM-07, GAM-08)*
- **Given** l'écran GAME OVER avec un score de 4 200, sans qualification pour le top 10
- **When** « Rejouer » est cliqué
- **Then** une nouvelle partie démarre avec un puits vide et un score de 0
