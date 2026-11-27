# Saisie des initiales en fin de partie

## Status
done

## Priority
low

## Parent epic
Cycle de partie et meilleurs scores

## Description
Implémente la saisie de `specs/09-high-scores.md` sur l'écran GAME OVER : affichage du rang obtenu (INI-01), 3 lettres A–Z mises en majuscules (INI-02), Entrée / Retour arrière (INI-03), Échap → `???` (INI-04), enregistrement puis tableau avec la ligne mise en évidence et boutons Rejouer / Accueil (INI-05, GAM-06, GAM-07). Pendant la saisie, le clavier sert à la saisie et non au jeu (INI-06).

## Acceptance tests
- AC-09.7 — Saisie des initiales (INI-02, INI-03)
- AC-09.8 — Saisie passée (INI-04)
- AC-09.5 bout en bout — saisie `ABC` avec un tableau plein (HSC-01, HSC-05)
- Le rang obtenu est affiché, ex. « Nouveau record : 3ᵉ ! » (INI-01)
- Après validation, la nouvelle ligne est mise en évidence puis Rejouer / Accueil sont proposés (INI-05, GAM-06)

## Readiness
ready
