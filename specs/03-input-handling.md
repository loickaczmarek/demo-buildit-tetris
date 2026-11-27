# 03 — Gestion du clavier et réactivité

## Objectif
Transformer les appuis clavier en actions de jeu **immédiates, régulières et sans perte**.
Le joueur doit sentir que la pièce obéit au doigt. Cette spec précise les exigences de réactivité NFR-01 à NFR-07 de `00-overview.md`.

## Pourquoi c'est une spec à part entière
La répétition automatique du système d'exploitation (quand on maintient une touche) a un délai et une cadence qui varient d'une machine à l'autre, souvent environ 500 ms avant de commencer. Si le jeu s'appuie dessus, les déplacements paraissent mous et irréguliers. **Le jeu gère donc lui-même la répétition.** Ses valeurs font partie des règles du jeu.

## Correspondance des touches

| Touche(s) | Action | Répétition si maintenue |
|---|---|---|
| `←` | Gauche | Oui (DAS / ARR) |
| `→` | Droite | Oui (DAS / ARR) |
| `↓` | Chute accélérée | Oui, tant que la touche est maintenue (voir `04-gravity-and-drops.md`) |
| `↑` ou `X` | Rotation horaire | Non |
| `Z` ou `W` | Rotation anti-horaire | Non |
| `Espace` | Chute instantanée | Non |
| `Entrée` | Démarrer / rejouer (hors partie) | Non |

`W` est l'équivalent de `Z` sur un clavier AZERTY. Les touches sont identifiées par leur position physique (`KeyboardEvent.code`), ce qui garde la même disposition en QWERTY et en AZERTY. Ainsi `KeyZ` et `KeyW` déclenchent tous deux la rotation anti-horaire.

## Règles métier

### Prise en compte des appuis
- **INP-01** — Le jeu écoute les événements d'appui (`keydown`) et de relâchement (`keyup`) et tient à jour l'ensemble des touches maintenues.
- **INP-02** — Les appuis sont mis en **file** et appliqués dans l'ordre d'arrivée, au début de l'image suivante, **avant** la gravité (NFR-01, NFR-02).
- **INP-03** — Les événements de répétition du système (`event.repeat === true`) sont **ignorés**. Seul le jeu décide des répétitions.
- **INP-04** — Pendant une partie, le comportement par défaut des touches du jeu est bloqué : pas de défilement de la page (NFR-07).
- **INP-05** — Les touches non listées sont ignorées.
- **INP-06** — Hors de l'état EN JEU, les touches de jeu sont sans effet. Pendant la saisie des initiales (voir `09-high-scores.md`), le clavier sert à la saisie.

### Répétition des déplacements latéraux (DAS / ARR)
- **DAS-01** — À l'appui sur `←` ou `→`, la pièce se déplace **immédiatement** d'une colonne.
- **DAS-02** — Si la touche est toujours maintenue après **170 ms** (DAS), la pièce se déplace encore d'une colonne, puis d'une colonne toutes les **50 ms** (ARR), tant que la touche reste maintenue.
- **DAS-03** — Les durées DAS et ARR sont calculées à partir du **temps écoulé** fourni à chaque image, pas du nombre d'images (NFR-04). Si plusieurs intervalles ARR se sont écoulés dans une même image, autant de déplacements sont appliqués.
- **DAS-04** — Si `←` et `→` sont maintenues en même temps, **la dernière touche appuyée l'emporte**. Quand elle est relâchée et que l'autre est toujours maintenue, l'autre reprend avec un nouveau cycle (déplacement immédiat, puis DAS).
- **DAS-05** — Un déplacement répété refusé par une collision n'interrompt pas la répétition. Si l'obstacle disparaît, par exemple après une rotation, la pièce reprend son déplacement.
- **DAS-06** — Quand une nouvelle pièce apparaît alors que `←` ou `→` est toujours maintenue, la répétition continue sur la nouvelle pièce, sans délai DAS à nouveau.

### Robustesse
- **INP-07** — Si la fenêtre perd le focus (`blur`), toutes les touches sont considérées comme relâchées. Cela évite une pièce qui continue de glisser toute seule.
- **INP-08** — Le temps écoulé pris en compte par image est plafonné à **100 ms** (NFR-06).

## Paramètres

| Paramètre | Valeur | Remarque |
|---|---|---|
| DAS | 170 ms | Constante nommée, facile à ajuster |
| ARR | 50 ms | Constante nommée |
| Intervalle de la chute accélérée | 50 ms par ligne | Voir `04-gravity-and-drops.md` |
| Temps maximal pris en compte par image | 100 ms | NFR-06 |

## Critères d'acceptation

**AC-03.1 — Déplacement immédiat** *(DAS-01, INP-02)*
- **Given** une partie en cours
- **When** `→` est appuyée
- **Then** la pièce est décalée d'une colonne dès la mise à jour suivante, sans attendre de délai

**AC-03.2 — Pas de répétition avant le DAS** *(DAS-02)*
- **Given** `→` appuyée et maintenue
- **When** 160 ms s'écoulent
- **Then** la pièce s'est déplacée de 1 colonne au total

**AC-03.3 — Répétition après le DAS** *(DAS-02, DAS-03)*
- **Given** `→` appuyée et maintenue dans un puits vide, la pièce loin du mur
- **When** 220 ms s'écoulent (170 ms + 1 × 50 ms)
- **Then** la pièce s'est déplacée de 3 colonnes au total (1 immédiat + 1 au DAS + 1 après un ARR)

**AC-03.4 — Indépendance de la fréquence d'image** *(DAS-03, NFR-04)*
- **Given** `→` maintenue pendant 270 ms
- **When** le temps est fourni en tranches de 16 ms (60 Hz), puis, dans une autre partie, en tranches de 7 ms (144 Hz)
- **Then** le nombre de colonnes parcourues est identique dans les deux cas

**AC-03.5 — Répétition du système ignorée** *(INP-03)*
- **Given** `→` maintenue
- **When** le navigateur envoie des `keydown` avec `repeat === true`
- **Then** ces événements ne provoquent aucun déplacement supplémentaire

**AC-03.6 — Aucun appui perdu** *(INP-02, NFR-02)*
- **Given** une pièce loin des murs
- **When** 3 appuis distincts sur `→` arrivent entre deux images
- **Then** la pièce est décalée de 3 colonnes à l'image suivante

**AC-03.7 — Dernière direction prioritaire** *(DAS-04)*
- **Given** `←` maintenue
- **When** `→` est appuyée sans relâcher `←`
- **Then** la pièce part vers la droite. Quand `→` est relâchée, elle repart vers la gauche.

**AC-03.8 — Perte de focus** *(INP-07)*
- **Given** `→` maintenue
- **When** la fenêtre perd le focus
- **Then** la pièce cesse de se déplacer

**AC-03.9 — Pas de défilement de la page** *(INP-04)*
- **Given** une partie en cours dans une page plus haute que la fenêtre
- **When** `↓` ou `Espace` est appuyée
- **Then** la page ne défile pas

**AC-03.10 — Rotation non répétée** *(INP-03, tableau des touches)*
- **Given** une pièce `T`
- **When** `↑` est maintenue pendant 1 seconde
- **Then** la pièce n'a pivoté qu'une seule fois
