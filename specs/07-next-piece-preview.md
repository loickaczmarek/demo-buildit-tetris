# 07 — Aperçu de la pièce suivante

## Objectif
Montrer au joueur quelle pièce apparaîtra après la pièce active, pour qu'il puisse anticiper.

## Règles métier
- **NXT-01** — Pendant la partie, une zone d'aperçu affiche **une seule** pièce : la pièce suivante.
- **NXT-02** — La pièce est affichée dans son état de rotation 0 (forme d'apparition) et avec sa couleur.
- **NXT-03** — La pièce est **centrée** dans la zone d'aperçu, quelle que soit sa forme.
- **NXT-04** — Dès qu'une pièce est verrouillée, la pièce suivante devient la pièce active, une nouvelle pièce suivante est tirée et l'aperçu est mis à jour à la même image.
- **NXT-05** — La pièce affichée dans l'aperçu est **toujours** celle qui apparaîtra ensuite. Le tirage n'est jamais refait entre l'affichage et l'apparition.

## Critères d'acceptation

**AC-07.1 — Aperçu au démarrage** *(NXT-01, RNG-03)*
- **Given** un générateur qui produit `T, L, ...`
- **When** la partie démarre
- **Then** la pièce active est `T` et l'aperçu affiche `L`

**AC-07.2 — Mise à jour après verrouillage** *(NXT-04)*
- **Given** un générateur qui produit `T, L, Z, ...` et une partie démarrée
- **When** la pièce `T` est verrouillée
- **Then** la pièce active est `L` et l'aperçu affiche `Z`

**AC-07.3 — Promesse tenue** *(NXT-05)*
- **Given** une partie quelconque
- **When** on joue 50 pièces
- **Then** à chaque apparition, le type de la nouvelle pièce active est égal au type affiché dans l'aperçu juste avant
