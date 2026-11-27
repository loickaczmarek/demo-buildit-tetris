# Blockfall — démo du kit buildit

Ce dépôt sert à montrer le kit de skills **buildit** pour Claude Code. On part de specs fonctionnelles écrites en français, et l'agent produit un jeu complet et testé en suivant le cycle buildit : plan → tests en échec → implémentation → revue → acceptation → commit.

Le jeu s'appelle **Blockfall**. C'est un puzzle à blocs qui tombent, jouable au clavier dans un navigateur. Il a son propre nom et sa propre identité visuelle, et ne reprend ni la marque, ni les visuels, ni la musique d'un jeu existant.

## Les deux branches

| Branche | Contenu | À utiliser pour |
|---|---|---|
| [`main`](../../tree/main) | Point de départ : les **specs** du jeu (`specs/`) et les **skills buildit** (`.claude/skills/`). Aucune ligne de code. | Rejouer la démo de zéro. |
| [`final-result`](../../tree/final-result) | Résultat final : configuration buildit, plan découpé en tâches, suivi de chaque feature, code source et tests. | Voir ce que produit le kit, jouer au jeu. |

`final-result` part de `main`. Chaque commit correspond à une étape du cycle, donc l'historique se lit comme le déroulé de la démo :

```bash
git log --oneline main..final-result
```

## Contenu du dépôt

```
.claude/skills/        Skills buildit (bootstrap, plan, feature-start/build/validate/ship, …)
specs/                 Specs fonctionnelles : 00-overview.md (vision, glossaire, NFR, contraintes) + 9 features
# Uniquement sur final-result :
.claude/CLAUDE.md      Règles projet générées par le bootstrap
.buildit/              Config du kit (commande de test, branche de base) et guidelines (pratiques, stack, craft)
.scratch/plan/         Plan : 3 epics, 12 tâches ordonnées
.scratch/done/         Fichier de suivi de chaque feature livrée (plan, auto-critique, revue, acceptation)
src/                   Code du jeu (TypeScript)
```

Les specs ([`specs/00-overview.md`](specs/00-overview.md)) donnent un identifiant à chaque règle (`MOV-03`, `NFR-04`…). Les tests d'acceptation et les messages de commit citent ces identifiants, ce qui permet de suivre chaque règle de la spec jusqu'au code.

## Rejouer la démo (depuis `main`)

Prérequis : [Claude Code](https://claude.com/claude-code) et Node.js ≥ 22.12.

```bash
git checkout main
claude
```

Puis, dans Claude Code :

1. `/buildit-project-bootstrap` génère la configuration du projet (`.buildit/`, `.claude/CLAUDE.md`).
2. `/buildit-plan` découpe les specs en tâches ordonnées dans `.scratch/plan/`.
3. Pour chaque tâche, lancez au choix :
   - `/buildit-feature-run <feature>` pour enchaîner tout le cycle d'un coup (start → build → validate → ship), chaque phase dans un sous-agent ;
   - ou les étapes une par une : `/buildit-feature-discover` (si la tâche demande un cadrage), `/buildit-feature-start`, `/buildit-feature-build`, `/buildit-feature-validate`, `/buildit-feature-ship`.

Autres skills du kit : `/buildit-worktree` (travailler sur plusieurs features en parallèle dans des worktrees) et `/buildit-project-audit` (audit de santé du code).

Le statut de chaque feature se trouve dans son fichier de suivi `.scratch/` et évolue ainsi : `to-build → building → to-validate → validating → to-ship`. En cas de NO-GO à la validation, il passe à `to-fix` et repart en build.

## Lancer le jeu (depuis `final-result`)

```bash
git checkout final-result
npm install
npm run dev        # serveur Vite : ouvrir l'URL affichée
```

Autres commandes :

```bash
npm test           # tests Vitest
npm run typecheck  # vérification TypeScript (dont l'isolation du cœur de jeu)
npm run build      # typecheck + build de production
```

### Commandes du jeu

| Touche | Action |
|---|---|
| ← / → | Déplacer la pièce |
| ↓ | Chute accélérée |
| Espace | Chute instantanée |
| ↑ ou X | Rotation horaire |
| Z (QWERTY) / W (AZERTY) | Rotation anti-horaire |
| Entrée | Démarrer / rejouer |

### Architecture

- **`src/core/`** : cœur de jeu pur, sous forme de fonctions `état + action → nouvel état`. Pas d'accès au DOM, à l'heure réelle ni au hasard global : le générateur aléatoire et le temps écoulé sont passés en paramètre, ce qui rend les tests déterministes. Un test d'architecture fait respecter cette règle.
- **`src/input/`** : clavier → actions, avec une répétition des touches (DAS/ARR) gérée par le jeu.
- **`src/loop/`** : boucle `requestAnimationFrame`, gravité basée sur le temps (pas sur le nombre d'images).
- **`src/render/`** : rendu Canvas 2D du puits, HUD, aperçu de la pièce suivante, écrans en DOM simple.
- **`src/storage/`** : top 10 des scores sauvegardé dans `localStorage`.
- **`src/app/`** : machine à états de l'application (accueil → en jeu → game over → saisie des initiales).

Stack : TypeScript, Vite, Vitest. Pas de framework de composants, pas de backend.
