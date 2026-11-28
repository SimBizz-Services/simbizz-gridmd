# GridMD Studio

**GridMD Studio** is a local-first spreadsheet editor built around GridMD, a human-readable, text-based spreadsheet format.

> Copyright © 2026 SimBizz. All rights reserved, except as expressly provided under the Apache License, Version 2.0.

## What is GridMD?

GridMD makes spreadsheets understandable as text while retaining spreadsheet concepts such as worksheets, typed values, formulas, and cell references. The project contains both the language implementation and a browser-based reference editor.

## Current release

**GridMD Studio v0.1.0** is an early working release.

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
- `src/app.js` — browser application
- `docs/SPECIFICATION.md` — GridMD language specification
- `examples/` — example workbooks
- `tests/` — automated tests

## GitHub Pages

The repository includes a GitHub Actions workflow that runs the tests, builds the static site, and deploys the contents of `dist/` to GitHub Pages on pushes to `main`.

After enabling GitHub Pages with **GitHub Actions** as the build and deployment source in repository Settings → Pages, the workflow will publish the app.

## License and ownership

The source code is licensed under the **Apache License, Version 2.0**. See [LICENSE](LICENSE).

Copyright in original SimBizz-authored project materials remains with **SimBizz**. The Apache-2.0 license grants users broad rights to use, modify, and redistribute the licensed code subject to its terms; it does not transfer copyright ownership. SimBizz and GridMD names and logos are not granted as trademarks by the code license. See [NOTICE](NOTICE).

Contributions are subject to [CONTRIBUTING.md](CONTRIBUTING.md).

---

**GridMD is a SimBizz project.**