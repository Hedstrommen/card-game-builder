# Cardforge

Cardforge is a local-first studio for designing original card games. It combines Arkham Horror LCG-inspired card anatomy with flexible collections, reusable templates, immutable template versions, and live card previews.

The included starter workspace and artwork are original. Cardforge is not affiliated with or endorsed by Fantasy Flight Games.

## Included workflows

- **Collections:** create root collections and nested groups for base games, factions, card types, or custom organizations. A card can belong to any number of collections.
- **Templates:** define dynamic fields, input types, placement, defaults, required values, colors, artwork shapes, alignment, and text density.
- **Version history:** save immutable versions, preview older versions, and restore them as new versions without erasing history.
- **Bulk updates:** explicitly apply a saved template to every card of its type. Compatible field values are preserved and new fields receive their defaults.
- **Cards:** create cards with dynamic fields and a live preview, edit them later, reassign templates, duplicate cards, manage memberships, and print individual cards. Creation offers side-by-side desktop previews and a mobile Details/Live preview toggle.
- **Overview and navigation:** monitor workspace health, filter the card library, browse collection hierarchies, and move between tools on desktop or mobile.
- **Backup and restore:** export the complete workspace as JSON and import it with reference and hierarchy validation.

## Run locally

Requirements: Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open the loopback URL printed by Vite. The development and preview servers bind to `127.0.0.1` only. The Vite base path is `/card-game-builder/`, matching the project-page deployment.

## GitHub Pages

The `main` branch deploys through `.github/workflows/deploy-pages.yml` to [Cardforge on GitHub Pages](https://hedstrommen.github.io/card-game-builder/). The workflow installs dependencies, runs the tests, builds the static site, and deploys it with GitHub Actions.

The repository’s Pages source must be set to **GitHub Actions**. Hash-based routes work without custom server rewrites. Workspace data remains browser-local and origin-specific, so use JSON backup/restore to move a workspace between local development and the hosted site.

## Verify

```bash
npm test
npm run build
npm audit
```

The test suite covers domain invariants, application use cases, local persistence, backup validation, navigation, collection selectors, and server-rendered interface components.

## Architecture

Dependencies point inward through clean architecture layers:

```text
src/
  domain/          Aggregates, value objects, validation, and repository interfaces
  application/     Use cases, DTOs, application facade, and infrastructure ports
  infrastructure/  Local-storage repositories, backup adapter, IDs, clock, and starter data
  presentation/    React pages, components, navigation, and responsive styles
  composition.ts   Outermost dependency wiring
```

The main bounded contexts are **Collections**, **Templates**, and **Cards**. Domain and application code have no React, browser-storage, or framework imports. Repositories persist whole aggregates, and presentation code calls application use cases rather than implementing business rules.

See [the architecture guide](docs/architecture.md) for aggregate responsibilities and important invariants.

## Local data

Workspace data is stored under `cardforge.workspace.v1` in browser local storage. Starter content is seeded only when no saved workspace exists. Browser data can be cleared externally, so use **Settings & backup → Download backup** regularly.

## Design inspiration

- [ArkhamDB rules reference](https://arkhamdb.com/rules) for player-card types and card anatomy.
- [Arkham.build](https://arkham.build/) for fast browsing and filtering patterns.
- [Creating Arkham Horror LCG cards in Strange Eons](https://mysteriouschanting.wordpress.com/2021/06/10/creating-ahlcg-cards-in-strange-eons/) for live-preview and reusable-component workflows.
- [Magic Set Editor](https://magicseteditor.boards.net/) for customizable templates and set-level design tools.
