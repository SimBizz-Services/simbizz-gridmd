# SimBizz GridMD

**SimBizz GridMD** is SimBizz's local-first spreadsheet application built around **GridMD**, a human-readable, text-based spreadsheet format.

> Copyright © 2026 SimBizz. The original software, documentation, and project assets in this official repository are owned by SimBizz and distributed under the Apache License, Version 2.0.

## Product identity

- **Product:** SimBizz GridMD
- **Spreadsheet format:** GridMD
- **Native file extension:** `.gridmd`
- **Official repository:** [SimBizz-Services/simbizz-gridmd](https://github.com/SimBizz-Services/simbizz-gridmd)
- **Maintainer and upstream rights holder:** SimBizz

GridMD makes spreadsheet data understandable as text while retaining worksheets, typed values, formulas, and cell references. This repository contains the GridMD language implementation and the official SimBizz GridMD browser editor.

## Current release

**SimBizz GridMD v0.1.1** is an early preview.

- Visual grid editor and GridMD source editor
- Grid, source, and split views
- Multiple worksheets
- Basic formulas, functions, ranges, and cross-sheet references
- CSV import and export
- Local file save/open
- Example workbooks and a versioned language specification

Excel XLSX support, PDF export, charts, and advanced formatting are planned, not yet implemented.

## Run locally

Requirements: Node.js 20 or newer.

```bash
npm start
```

Then open http://localhost:4173.

Run tests:

```bash
npm test
```

Build the static site:

```bash
npm run build
```

## Project structure

- `src/core/parser.js` — GridMD parser and serializer
- `src/core/formula.js` — formula parsing and evaluation
- `src/app.js` — SimBizz GridMD browser application
- `docs/SPECIFICATION.md` — GridMD language specification
- `examples/` — example workbooks
- `tests/` — automated tests

## GitHub Pages

The repository includes a GitHub Actions workflow that runs the tests, builds the static application, and deploys the contents of `dist/` to GitHub Pages on pushes to `main`.

Enable GitHub Pages in repository Settings → Pages and select **GitHub Actions** as the build and deployment source.

## Ownership, licence, and brand

The official repository is maintained by **SimBizz-Services**. Copyright in the original SimBizz-authored application code, language implementation, documentation, visual identity, and project assets remains with **SimBizz**.

The software is licensed under the **Apache License, Version 2.0**. This is an open-source licence: recipients may use, modify, and redistribute the licensed software in accordance with its terms. The licence does not transfer SimBizz's copyright ownership or grant permission to use SimBizz or SimBizz GridMD as a trademark. See [LICENSE](LICENSE), [NOTICE](NOTICE), and [OWNERSHIP.md](OWNERSHIP.md).

To preserve single-owner control of the official upstream, SimBizz does not merge third-party code contributions unless the contributor has first signed a separate written copyright assignment in favour of SimBizz. Issue reports, suggestions, and discussions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

**SimBizz GridMD is the official SimBizz project.**
## SimBizz Office workspace (development preview)

Open [Office workspace](office.html) to access the initial Documents, Presentations, Notebooks, Reports and Planner editors, and return to the existing GridMD spreadsheet editor. The suite is built with native browser APIs and no runtime packages. Files can be exported and imported as versioned `.sboffice` JSON; browser-local storage is not a backup. This is a foundation, not full Office 365 compatibility. See the [Office roadmap](docs/OFFICE-ROADMAP.md) for scope and next milestones.
