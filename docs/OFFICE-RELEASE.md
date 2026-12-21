# SimBizz Office v0.2.0 — release scope

A lightweight, local-first web productivity suite. It deliberately does not replicate Microsoft UI or claim full Office 365 parity.

## Supported workflows

| Application | Implemented |
|---|---|
| Documents | Pages, headings, paragraphs, lists, quoted text, tables, images, block alignment and typography, editing/preview/print, HTML and basic DOCX |
| GridMD | Multi-sheet spreadsheet and formula engine, native source/CSV workflow, saved workspace files, basic XLSX value export |
| Presentations | Slide outline, text, images, charts, tables, diagrams, KPIs, sequential preview, print, HTML and text PPTX |
| Notebooks | Multi-page structured notes, images, tasks, tables, quotes |
| Reports | Page/section narrative, charts, KPIs, images, quoted CSV tables, workbook sheet snapshots, diagrams, print and HTML |
| Planner | Task checklists and dated event blocks |
| Forms | Text and choice questions, required local responses, response CSV export |
| Whiteboard | Pointer-based freehand vector drawing, undo stroke, clear, image and diagram blocks |
| Calendar | Editable dated events and monthly calendar preview |
| PDF Studio | Browser-native local PDF viewing and separate portable notes (PDF not embedded or modified) |

## Formats and compatibility

- Native `.gridmd` and `.sboffice` formats preserve editor data. Version 2 supports new modules and optional block styles/responses; version 1 documents still import. Full workspace export/import creates independent copies.
- XLSX export writes calculated values as typed cells; source formulas remain in GridMD. It does not create executable spreadsheet formulas from input.
- DOCX export writes text, block styles and simple tables. Images/drawings are represented by descriptions, charts by data text. PPTX export writes editable title/body text per slide; visual layout, images, graphs, master themes and animation are not preserved. Use native or HTML for visuals.
- PDF generation depends on browser print; no fixed-layout PDF editing, page-exact pagination or PDF annotations embedded in PDFs.
- No DOCX, XLSX, PPTX or OneNote import, lossless Office compatibility, cloud coauthoring, email or enterprise controls. No native installers yet. Forms are local-only, not public surveys.
- Local browser storage has quota limits. Export important files/backups. The service worker caches app assets after a successful first visit (HTTPS/localhost); browser installation availability depends on platform. New versions activate after old tabs close. Files remain local and are not synced. Avoid concurrent tabs.

## Validation

Unit tests cover the shared model, version migration, backup, CSV, drawings, forms, charts, ZIP packages and existing GridMD calculations. Browser workflow checks exercise report creation, import/export, forms, whiteboard, calendar, PDF notes, GridMD workspace save and offline reload. Compatibility fixtures were opened by independent DOCX, XLSX and PPTX parsers; application-specific Office rendering fidelity has not been certified.
