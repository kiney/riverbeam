# Riverbeam

## Versioning

Use `MAJOR.MINOR.PATCH` for batches of player-facing changes.

- **Patch** for fixes, polish and small balance adjustments.
- **Minor** for compatible features, game modes or new sets of crossings.
- **Major** for changes that break compatibility with saves, shared levels or core gameplay.

`npm version minor --no-git-tag-version` updates both package files. Substitute `patch` or `major` as appropriate. The menu reads `package.json`. Level revisions, save keys and solver versions evolve independently.

## Usual workflow

The [original specification](docs/spezifikation/README.md) guided the first draft and is no longer binding. We develop Riverbeam iteratively.

- Start with the affected crossing and preserve the game's depth.
- Keep UI and docs in English. Check visible changes in a desktop browser.
- Pick relevant tests. Try physics and level changes in Classic and Clearance.
- Run CPU-intensive tests with `nice -n 15` to keep the desktop responsive. This includes simulation sweeps and browser tests. For a full release check, use `nice -n 15 npm run test:all`.
- Prefer focused local commits. Push, change remotes or deploy only on request.
