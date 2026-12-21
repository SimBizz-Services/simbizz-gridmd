# SimBizz Office — lightweight product direction

## Core principles

- Simplicity first: one shared workspace, clear controls, focused editors; do not duplicate the Microsoft UI.
- Lightweight: static HTML, CSS and native JavaScript, zero production packages or paid API requirements in the first milestone.
- Local-first: no account, server, remote asset fetch or analytics required for these editors. Keep data portable with explicit downloads. Browser storage can be cleared; export important work.
- Preserve GridMD and its human-readable file language. Do not silently migrate old workbooks or change the license.
- Add dependencies only after a measured feature, size, security and licensing review. Lazy load larger capabilities when introduced.
- Target interoperable documents, not promises of complete Microsoft 365 parity. Measure fidelity with fixture files before claiming support.

## Phase 1 — foundation (historical v0.1.1 branch)

- Shared local workspace for Documents, Presentations, Notebooks, Reports and Planner; link to existing GridMD spreadsheet editor.
- Create, rename, reopen, search, export, import and delete native workspace files. Pages/sections/slides and reorderable content blocks.
- Documents: headings, paragraphs, lists, simple tables and local raster images.
- Presentations: editable slide content, step diagrams, charts, images and sequential presentation preview.
- Notebooks: pages, structured notes, lists, images and checklists.
- Reports: narrative and headings alongside numeric charts, KPI cards, data tables, diagrams and captions/images, with section navigation and print/PDF via the browser.
- Planner: task lists and completion tracking.
- Versioned native JSON files (.sboffice) and browser storage. GridMD remains a separate file workflow.
- No cross-device sync, rich inline formatting, undo in the new editors, Office-format import/export or exact pagination yet. Tables support simple comma-separated data, not quoted CSV. Editing checklist text resets completion markers. Local storage is quota-limited.

## v0.2.0 published scope

See [release scope](OFFICE-RELEASE.md) for implemented features and compatibility limits. Subsequent phases are future objectives, not claims about this release.

## Phase 2 — serious document editing

Rich inline formatting, page layout and headers/footers, styles, tables, links, find/replace, undo/redo, templates, keyboard accessibility, images with positioning, reliable PDF output. Establish a compatible DOCX/ODT subset with round-trip tests.

## Phase 3 — spreadsheet and slide engines

Extend existing GridMD with formatting, sort/filter, charts, conditional formatting, larger data sets, freeze panes, data validation and more formulas. Add XLSX/ODS interoperability incrementally. Slide canvas with editable objects, themes, layouts, speaker notes, keyboard control and PPTX/ODP export/import subset.

## Phase 4 — Reports as an integrated application

Report templates, flexible flow/layout regions, responsive reading and print layouts, chart types, accessible graphics, reusable illustrations and source references. Add explicit live links to ranges in GridMD, referencing stable document/sheet identities (never silently overwrite report data). Support snapshots for portable reports, consistent styles and PDF/HTML outputs. Reports should bridge analysis, written explanation and presentation without maintaining separate copies.

## Phase 5 — productivity tools

Notebook sections, attachments and search; planner dates, priorities and Kanban; lightweight forms, whiteboard/diagrams, PDF annotation, calendar and file organization. Deliver useful modules independently and avoid mandatory background services.

## Phase 6 — optional shared workspace

Optional self-hosted sync and collaboration, accounts/permissions, version history, conflict resolution, comments and accessibility. Collaborative editing, mail integration and enterprise controls need distinct backend/security work; they must never become prerequisites for local editing.

## Acceptance gates

Every increment requires automated model and browser checks, portable file round trips, mobile layout, visible errors for failed saves, preservation of existing GridMD tests and a documented compatibility matrix. No claim of full Office interoperability without representative real-world fixture tests. Establish bundle-size and startup budgets before adding third-party libraries.

## Cross-platform strategy

The browser implementation is the portable core, not a disposable prototype. Keep document models, parsing, calculations, import/export and editor commands independent of browser DOM and platform APIs. Introduce small storage, filesystem, printing, sharing and lifecycle adapters before native packaging. Maintain one versioned native file format across all platforms.

- Web: responsive, offline-capable progressive web app after service-worker caching and recovery testing; never require installation.
- Windows, Linux and macOS: evaluate a small system-webview shell that reuses the same editors and models; compare installer size, startup and memory before selecting a framework. Use native filesystem dialogs and atomic writes.
- Android and iOS: reuse the same responsive content model and web editors where practical, with touch-first layout, platform file picker/share sheet, offline data and accessibility. Use native adapters only where needed.
- Keep browser downloads and file imports as a universal migration path; platform-specific storage cannot become the native file format.
- Add cross-platform fixture and round-trip tests, touch/keyboard tests, packaged-app security checks and platform release signing gates. No native binaries or installable PWA are delivered in Phase 1.
