# 09 — Meilleurs scores (top 10)

## Objectif
Garder la trace des 10 meilleurs scores dans le navigateur, avec les initiales du joueur.

## Règles métier

### Contenu
- **HSC-01** — Le tableau contient au plus **10 entrées**, triées par score décroissant.
- **HSC-02** — Une entrée comporte : les **initiales** (3 lettres), le **score**, le **niveau** atteint, le nombre de **lignes** et la **date** de la partie.
- **HSC-03** — À score égal, l'entrée la plus ancienne reste devant. Une nouvelle entrée se place après celles qui ont le même score.

### Qualification
- **HSC-04** — Un score se qualifie s'il est **strictement supérieur à 0** et que :
  - le tableau a moins de 10 entrées, **ou**
  - il est **strictement supérieur** au plus petit score du tableau.
- **HSC-05** — Quand une nouvelle entrée est ajoutée à un tableau plein, l'entrée la plus faible est retirée. À score égal, c'est la plus récente qui est retirée.

### Saisie des initiales
- **INI-01** — Si le score se qualifie, l'écran GAME OVER affiche un champ de saisie avec le rang obtenu, par exemple « Nouveau record : 3ᵉ ! ».
- **INI-02** — Les initiales font **exactement 3 caractères**, des lettres `A` à `Z`. La saisie est automatiquement mise en majuscules. Les autres caractères sont refusés.
- **INI-03** — `Entrée` valide la saisie quand elle compte 3 lettres. `Retour arrière` efface la dernière lettre.
- **INI-04** — Le joueur peut passer la saisie avec `Échap`. Le score est alors enregistré avec les initiales `???`.
- **INI-05** — Une fois la saisie validée ou passée, l'entrée est enregistrée, le tableau est affiché avec la nouvelle ligne mise en évidence, puis les boutons « Rejouer » et « Accueil » sont proposés (GAM-07).

### Sauvegarde
- **STO-01** — Le tableau est sauvegardé dans `localStorage` sous la clé `blockfall.highscores`, en JSON.
- **STO-02** — Il est relu au chargement de la page et affiché sur l'écran ACCUEIL.
- **STO-03** — Si les données sauvegardées sont absentes, illisibles ou mal formées, le tableau est considéré comme **vide**. Le jeu ne plante pas et les données invalides sont remplacées à la prochaine sauvegarde.
- **STO-04** — Si `localStorage` n'est pas disponible (navigation privée stricte, quota dépassé…), le jeu reste jouable. Le tableau vit en mémoire pendant la session, sans message bloquant.
- **STO-05** — L'accès au stockage passe par une interface injectable, pour tester la logique sans navigateur.

## Critères d'acceptation

**AC-09.1 — Tableau vide** *(STO-02, STO-03)*
- **Given** aucune donnée sous `blockfall.highscores`
- **When** la page se charge
- **Then** l'écran ACCUEIL affiche un top 10 vide

**AC-09.2 — Qualification avec un tableau incomplet** *(HSC-04)*
- **Given** un tableau de 4 entrées
- **When** une partie se termine avec un score de 100
- **Then** la saisie des initiales est proposée

**AC-09.3 — Score nul** *(HSC-04)*
- **Given** un tableau vide
- **When** une partie se termine avec un score de 0
- **Then** aucune saisie n'est proposée

**AC-09.4 — Tableau plein, score insuffisant** *(HSC-04)*
- **Given** un tableau plein dont le plus petit score est 5 000
- **When** une partie se termine avec 5 000
- **Then** aucune saisie n'est proposée (égalité non suffisante)

**AC-09.5 — Tableau plein, nouveau record** *(HSC-01, HSC-05)*
- **Given** un tableau plein dont le plus petit score est 5 000
- **When** une partie se termine avec 12 000 et que le joueur saisit `ABC`
- **Then** le tableau compte toujours 10 entrées, `ABC` / 12 000 est à sa place dans l'ordre décroissant et l'entrée à 5 000 a disparu

**AC-09.6 — Égalité** *(HSC-03)*
- **Given** un tableau contenant `AAA` / 3 000
- **When** `BBB` enregistre aussi 3 000
- **Then** `AAA` est classé avant `BBB`

**AC-09.7 — Saisie des initiales** *(INI-02, INI-03)*
- **Given** la saisie des initiales
- **When** le joueur tape `a`, `1`, `b`, `c`, `d`, puis `Entrée`
- **Then** le champ contient `ABC` (`1` refusé, `d` ignoré car le champ est plein) et l'entrée est enregistrée avec `ABC`

**AC-09.8 — Saisie passée** *(INI-04)*
- **Given** la saisie des initiales
- **When** `Échap` est appuyée
- **Then** le score est enregistré avec `???`

**AC-09.9 — Persistance** *(STO-01, STO-02)*
- **Given** un score enregistré avec `ABC`
- **When** la page est rechargée
- **Then** `ABC` apparaît dans le top 10 de l'écran ACCUEIL

**AC-09.10 — Données corrompues** *(STO-03)*
- **Given** `blockfall.highscores` contient `"{pas du json"`
- **When** la page se charge
- **Then** le top 10 est vide et aucune erreur n'interrompt le jeu

**AC-09.11 — Stockage indisponible** *(STO-04)*
- **Given** un stockage qui lève une exception à chaque accès
- **When** une partie se termine avec un score qualifiant
- **Then** la saisie fonctionne et le score apparaît dans le tableau pendant la session
