# Déplacements, rotations et collisions

## Status
todo

## Priority
high

## Parent epic
Cœur de jeu pur

## Description
Implémente `specs/02-movement-rotation.md` : validité de position (COL-01, COL-02), actions gauche/droite (MOV-01..03), rotations horaire/anti-horaire sur place sans wall kick (ROT-01..07). Actions pures `état + action → nouvel état` ; le clavier est hors périmètre (task `keyboard-input`).

## Acceptance tests
- AC-02.1 — Déplacement à gauche (MOV-01)
- AC-02.2 — Mur gauche (COL-01, COL-02)
- AC-02.3 — Blocage par une cellule occupée (COL-02)
- AC-02.4 — Rotation horaire du T (ROT-01, ROT-03)
- AC-02.5 — Rotation anti-horaire du T (ROT-02)
- AC-02.6 — Rotation refusée (ROT-04, COL-02)
- AC-02.7 — Cycle complet (ROT-06)
- AC-02.8 — Rotation du O (ROT-05)

## Readiness
ready
