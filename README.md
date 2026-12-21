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
## SimBizz Office workspace (v0.2.0 preview)

Open [SimBizz Office](https://simbizz-services.github.io/simbizz-gridmd/office.html) for the integrated suite. GridMD remains available at the original address and inside the workspace. No account, runtime packages or paid API is required. For local development run `npm start` and open `http://localhost:4173/office.html`.

- **Documents, presentations, notebooks and reports:** structured editing, reorderable pages/blocks, previews, browser print/PDF, block typography and alignment; reports also support charts, tables, KPI cards, step diagrams and saved-workbook snapshots.
- **Spreadsheets:** existing multi-sheet GridMD editor and formulas, native GridMD/CSV import/export, explicit Save to Office, and XLSX calculated-value export.
- **Planner, forms, whiteboard, calendar and PDF Studio:** local checklists, dates, form response collection/CSV, freehand vector drawing, month view and local PDF reading with separate notes.
- **Portable storage:** native `.sboffice` v2, v1 import, independent-copy workspace backups, limited in-session undo/redo, static offline cache after initial successful online load.
- **Interoperability:** limited DOCX text/tables, PPTX text slides and XLSX calculated-value export; native files preserve source data. HTML export and browser print retain more visual detail. No Office-format import or lossless OOXML round-trip yet.

Important: browser storage is quota-limited, device-local and can be cleared. Export individual files and full workspace backups. Do not edit the same workspace simultaneously in multiple tabs. This is a usable lightweight web-suite preview, not Microsoft 365 parity; native installers and shared cloud editing are future work. See the [release scope](docs/OFFICE-RELEASE.md) and [Office roadmap](docs/OFFICE-ROADMAP.md).

### Application windows

Use the app selector to open a focused application workspace, or **New window** to open a separate browser tab/window. The browser decides whether a new context is a tab or window. Files are shared on the same browser profile; independent file edits merge, but simultaneous changes to the same file are blocked when detected (export your copy and reload). This is not a real-time coauthoring system.

[Java desktop evaluation](docs/JAVA-DESKTOP.md) outlines a possible JavaFX desktop edition without removing the web version.
