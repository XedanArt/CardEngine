# 07 — Dev Commands

| Commande | Effet |
|---|---|
| `npm run dev` | Vite dev server, root `src/renderer`, http://127.0.0.1:5173 |
| `npm run electron` | attend que Vite répond (wait-on) puis ouvre Electron |
| `npm start` | les deux : concurrently vite + electron |
| `npx tsc --noEmit` | vérification des types (`noEmit: true`, aucun emit) |
| `npm test` | Vitest (tests `tests/**/*.test.ts`, environnement node) |
| `npm run build` | `tsc --noEmit` + `vite build` (bundle de prod dans `src/renderer/dist`) |

## Vérifications habituelles

```bash
npx tsc --noEmit                      # 0 erreur attendu
npm test                               # 26 tests Vitest attendus (3 fichiers)
npm run build                          # build de prod
npm run dev                             # puis ouvrir http://127.0.0.1:5173
```

## Git

- Ne pas committer `vite-dev.log` (log du serveur de dev, ignoré par .gitignore).
- Committer uniquement sur demande explicite.