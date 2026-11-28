/* Copyright 2026 SimBizz. Licensed under the Apache License, Version 2.0. See LICENSE. */
const SHEET_DIRECTIVE = /^@sheet\s+(?:"([^"]+)"|'([^']+)'|([^\s]+))\s*$/i;

export function columnLabel(index) {
  let n = index + 1;
  let label = "";
  while (n > 0) {
    const remainder = (n - 1) % 26;
    label = String.fromCharCode(65 + remainder) + label;
    n = Math.floor((n - 1) / 26);
  }
  return label;
}

export function cellAddress(rowIndex, columnIndex) {
  return `${columnLabel(columnIndex)}${rowIndex + 1}`;
}

export function splitTableRow(line) {
  let text = line.trim();
  if (text.startsWith("|")) text = text.slice(1);
  if (text.endsWith("|")) text = text.slice(0, -1);
  const cells = [];
  let current = "";
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === "\\" && (text[index + 1] === "\\" || text[index + 1] === "|")) {
      current += text[index + 1];
      index += 1;
    } else if (char === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function isSeparatorRow(line) {
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

export function parseCellValue(raw) {
  const value = raw.trim();
  if (!value) return { type: "blank", value: null };
  if (value.startsWith("=") && value.length > 1) return { type: "formula", formula: value.slice(1), value: null };
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    if (value.startsWith('"')) {
      try { return { type: "text", value: JSON.parse(value) }; } catch { /* keep as plain text */ }
    }
    return { type: "text", value: value.slice(1, -1).replace(/''/g, "'") };
  }
  if (/^(true|false)$/i.test(value)) return { type: "boolean", value: value.toLowerCase() === "true" };
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(value)) {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) return { type: "number", value: numeric };
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))) {
    return { type: "date", value };
  }
  return { type: "text", value };
}

export function encodeScalar(cell) {
  if (cell?.type === "formula") return `=${cell.formula ?? ""}`;
  if (cell?.type === "blank" || cell?.value === null || cell?.value === undefined) return "";
  if (cell.type === "text") {
    const value = String(cell.value ?? "");
    if (!value || /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) || /^(true|false)$/i.test(value) || value.startsWith("=") || /^\d{4}-\d{2}-\d{2}$/.test(value) || value.includes("|") || value.includes("\n") || value.startsWith(" ") || value.endsWith(" ")) {
      return JSON.stringify(value);
    }
    return value;
  }
  if (cell.type === "boolean") return cell.value ? "TRUE" : "FALSE";
  return String(cell.value);
}

function parseMetadata(lines, diagnostics) {
  const metadata = {};
  let cursor = 0;
  if (lines[0]?.trim() !== "---") return { metadata, cursor };
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === "---");
  if (end < 0) {
    diagnostics.push({ severity: "error", message: "Frontmatter starts with '---' but has no closing '---'.", line: 1 });
    return { metadata, cursor: 1 };
  }
  for (let index = 1; index < end; index += 1) {
    const match = lines[index].match(/^([A-Za-z][\w-]*)\s*:\s*(.*)$/);
    if (!match) {
      if (lines[index].trim()) diagnostics.push({ severity: "warning", message: `Unrecognised metadata line: ${lines[index]}`, line: index + 1 });
      continue;
    }
    const [, key, raw] = match;
    let value = raw.trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    metadata[key] = value;
  }
  cursor = end + 1;
  return { metadata, cursor };
}

function makeCell(raw = "") {
  return { raw, ...parseCellValue(raw), display: null };
}

export function parseGridMD(source) {
  const lines = String(source ?? "").replace(/\r\n?/g, "\n").split("\n");
  const diagnostics = [];
  const { metadata, cursor } = parseMetadata(lines, diagnostics);
  const workbook = { version: metadata.gridmd ?? "0.1", metadata, sheets: [], diagnostics };
  let sheet = { name: "Sheet1", rows: [], directives: [], alignments: [], line: cursor + 1 };
  let hasExplicitSheet = false;
  let hasTable = false;

  const commitSheet = () => {
    if (sheet.rows.length || sheet.directives.length || hasExplicitSheet) workbook.sheets.push(sheet);
  };

  for (let index = cursor; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("<!--")) continue;
    const sheetMatch = trimmed.match(SHEET_DIRECTIVE);
    if (sheetMatch) {
      if (hasExplicitSheet || hasTable || sheet.rows.length || sheet.directives.length) commitSheet();
      const name = sheetMatch[1] ?? sheetMatch[2] ?? sheetMatch[3];
      if (workbook.sheets.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
        diagnostics.push({ severity: "error", message: `Duplicate worksheet name: ${name}`, line: index + 1 });
      }
      sheet = { name, rows: [], directives: [], alignments: [], line: index + 1 };
      hasExplicitSheet = true;
      hasTable = false;
      continue;
    }
    if (trimmed.startsWith("@")) {
      sheet.directives.push({ raw: trimmed, line: index + 1 });
      continue;
    }
    if (trimmed.startsWith("|")) {
      const tableLines = [];
      let cursorLine = index;
      while (cursorLine < lines.length && lines[cursorLine].trim().startsWith("|")) {
        tableLines.push(lines[cursorLine]);
        cursorLine += 1;
      }
      if (sheet.rows.length) {
        diagnostics.push({ severity: "error", message: "Version 0.1 supports one table per worksheet.", line: index + 1 });
      } else {
        const firstCells = splitTableRow(tableLines[0]);
        const separatorIndex = tableLines.length > 1 && isSeparatorRow(tableLines[1]) ? 1 : -1;
        if (separatorIndex >= 0) {
          sheet.alignments = splitTableRow(tableLines[separatorIndex]).map((item) => item.startsWith(":") && item.endsWith(":") ? "center" : item.endsWith(":") ? "right" : item.startsWith(":") ? "left" : "left");
        }
        const dataLines = tableLines.filter((_, tableIndex) => tableIndex !== separatorIndex);
        for (const rowLine of dataLines) {
          const cells = splitTableRow(rowLine).map(makeCell);
          const expectedWidth = firstCells.length;
          if (cells.length < expectedWidth) while (cells.length < expectedWidth) cells.push(makeCell(""));
          if (cells.length > expectedWidth) diagnostics.push({ severity: "warning", message: `Row has ${cells.length} cells; expected ${expectedWidth}.`, line: index + tableLines.indexOf(rowLine) + 1 });
          sheet.rows.push(cells);
        }
        hasTable = true;
      }
      index = cursorLine - 1;
      continue;
    }
    diagnostics.push({ severity: "warning", message: `Text outside a worksheet table was ignored: ${trimmed.slice(0, 60)}`, line: index + 1 });
  }
  if (sheet.rows.length || sheet.directives.length || hasExplicitSheet || workbook.sheets.length === 0) commitSheet();
  if (workbook.sheets.length === 0) workbook.sheets.push({ name: "Sheet1", rows: [], directives: [], alignments: [], line: 1 });

  const names = new Set();
  workbook.sheets = workbook.sheets.filter((item) => {
    const key = item.name.toLowerCase();
    if (names.has(key)) return false;
    names.add(key);
    return true;
  });
  for (const current of workbook.sheets) {
    const width = Math.max(0, ...current.rows.map((row) => row.length));
    for (const row of current.rows) while (row.length < width) row.push(makeCell(""));
    current.columnCount = width;
    current.rowCount = current.rows.length;
  }
  return workbook;
}

function formatAlignment(alignment) {
  if (alignment === "right") return "---:";
  if (alignment === "center") return ":---:";
  return ":---";
}

export function serializeGridMD(workbook) {
  const metadata = { ...(workbook.metadata ?? {}), gridmd: workbook.version ?? "0.1" };
  const lines = ["---"];
  for (const [key, value] of Object.entries(metadata)) {
    const safe = String(value ?? "").replace(/"/g, '\"');
    lines.push(`${key}: "${safe}"`);
  }
  lines.push("---", "");
  for (const [sheetIndex, sheet] of workbook.sheets.entries()) {
    lines.push(`@sheet ${JSON.stringify(sheet.name)}`, "");
    for (const directive of sheet.directives ?? []) lines.push(directive.raw ?? String(directive));
    if (sheet.directives?.length) lines.push("");
    const rows = sheet.rows ?? [];
    const columnCount = Math.max(sheet.columnCount ?? 0, ...rows.map((row) => row.length));
    if (columnCount > 0) {
      for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
        const cells = Array.from({ length: columnCount }, (_, columnIndex) => encodeScalar(rows[rowIndex]?.[columnIndex] ?? { type: "blank", value: null }).replace(/\\/g, "\\\\").replace(/\|/g, "\\|"));
        lines.push(`| ${cells.join(" | ")} |`);
        if (rowIndex === 0) {
          const separators = Array.from({ length: columnCount }, (_, columnIndex) => formatAlignment(sheet.alignments?.[columnIndex]));
          lines.push(`| ${separators.join(" | ")} |`);
        }
      }
    }
    if (sheetIndex < workbook.sheets.length - 1) lines.push("");
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

export function parseCSV(source, sheetName = "Sheet1") {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const text = String(source ?? "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(makeCell(cell)); cell = ""; }
    else if (char === "\n") { row.push(makeCell(cell)); rows.push(row); row = []; cell = ""; }
    else cell += char;
  }
  if (cell.length || row.length || !rows.length) { row.push(makeCell(cell)); rows.push(row); }
  const width = Math.max(0, ...rows.map((item) => item.length));
  for (const item of rows) while (item.length < width) item.push(makeCell(""));
  return { version: "0.1", metadata: { gridmd: "0.1", title: sheetName }, sheets: [{ name: sheetName, rows, directives: [], alignments: [], columnCount: width, rowCount: rows.length }], diagnostics: [] };
}

export function toCSV(sheet, delimiter = ",") {
  return (sheet.rows ?? []).map((row) => row.map((cell) => {
    const value = cell?.type === "formula" ? (cell.display ?? "") : cell?.value ?? "";
    const text = String(value);
    return /["\r\n,]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }).join(delimiter)).join("\r\n");
}
