# Socle Vite + TypeScript + Vitest

## Status
done

## Priority
high

## Parent epic
Cœur de jeu pur

## Description
Initialiser le projet selon les contraintes techniques de `specs/00-overview.md` §7 : TypeScript, Vite (dev + build), Vitest (tests). Aucun code existant à ce jour ; `.buildit/config.md` attend déjà `npm test`.
Livrables : `package.json` (scripts `dev`, `build`, `test`), `tsconfig.json` strict, config Vite/Vitest, une page `index.html` avec un `<canvas>` vide, et l'arborescence séparant le cœur pur (sans DOM) des couches navigateur (clavier, boucle, rendu, stockage). Aucune règle de jeu dans cette task.

## Acceptance tests
- `npm install` puis `npm test` s'exécute et passe (au moins un test de fumée)
- `npm run build` produit un build sans erreur TypeScript
- `npm run dev` sert une page contenant un `<canvas>`
- Le dossier du cœur de jeu n'importe aucune API DOM (vérifiable par la config TS ou un test d'architecture)

## Readiness
ready
