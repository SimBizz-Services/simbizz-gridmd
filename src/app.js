/* Copyright 2026 SimBizz. Licensed under the Apache License, Version 2.0. See LICENSE. */
import { parseGridMD, parseCSV, serializeGridMD, parseCellValue, encodeScalar, toCSV, cellAddress, columnLabel } from "./core/parser.js";
import { calculateWorkbook } from "./core/formula.js";
import {load,save,makeDocument,validateDocument} from "./office/model.js";
import {exportXlsx} from "./office/exports.js";
let officeId=new URLSearchParams(location.search).get("office");
let officeSnapshot=null;

const EXAMPLE = `---
gridmd: "0.1"
title: "Monthly Budget"
author: "SimBizz"
description: "A small example showing formulas and multiple sheets"
locale: "en-US"
---

@sheet "Budget"

| Category | Planned | Actual | Variance |
|:---|---:|---:|---:|
| Rent | 1200 | 1200 | =B2-C2 |
| Groceries | 500 | 450 | =B3-C3 |
| Transport | 200 | 250 | =B4-C4 |
| Utilities | 150 | 130 | =B5-C5 |
| Total | =SUM(B2:B5) | =SUM(C2:C5) | =B6-C6 |

@sheet "Transactions"

| Date | Description | Category | Amount |
|:---|:---|:---|---:|
| 2026-11-01 | Monthly rent | Rent | 1200 |
| 2026-11-03 | Grocery store | Groceries | 84.50 |
| 2026-11-05 | Bus pass | Transport | 50 |
| 2026-11-08 | Electricity | Utilities | 62.75 |
`;

const $ = (selector) => document.querySelector(selector);
const elements = {
  documentName: $("#document-name"), savedState: $("#saved-state"),
  gridPanel: $("#grid-panel"), sourcePanel: $("#source-panel"), layout: $("#editor-layout"),
  grid: $("#spreadsheet"), tabs: $("#sheet-tabs"), source: $("#source-editor"),
  selectedCell: $("#selected-cell"), formula: $("#formula-input"), status: $("#grid-status"),
  sourceMessage: $("#source-message"), fileInput: $("#file-input"),
  helpDialog: $("#help-dialog")
};

let workbook = calculateWorkbook(parseGridMD(EXAMPLE));
let activeSheetIndex = 0;
let selected = { row: 0, column: 0 };
let fileName = "monthly-budget.gridmd";
let currentView = "grid";
let history = [];
let historyIndex = -1;
let isApplyingSource = false;

function activeSheet() { return workbook.sheets[activeSheetIndex] ?? workbook.sheets[0]; }
function snapshot() { return serializeGridMD(workbook); }
function historySnapshot() {
  return JSON.stringify({
    gridmd: snapshot(),
    activeSheetIndex,
    selected: { row: selected.row, column: selected.column }
  });
}

function markHistory() {
  const value = historySnapshot();
  if (history[historyIndex] === value) return;
  history = history.slice(0, historyIndex + 1);
  history.push(value);
  if (history.length > 60) history.shift();
  historyIndex = history.length - 1;
  updateHistoryButtons();
}
function updateHistoryButtons() {
  $("#undo-button").disabled = historyIndex <= 0;
  $("#redo-button").disabled = historyIndex < 0 || historyIndex >= history.length - 1;
}
function restoreSnapshot(value) {
  const state = JSON.parse(value);
  workbook = calculateWorkbook(parseGridMD(state.gridmd));
  activeSheetIndex = Math.max(0, Math.min(Number(state.activeSheetIndex) || 0, workbook.sheets.length - 1));
  selected = state.selected && Number.isInteger(state.selected.row) && Number.isInteger(state.selected.column)
    ? { row: state.selected.row, column: state.selected.column }
    : { row: 0, column: 0 };
  ensureSelection();
  renderAll();
}
function setDirty(message = "Unsaved changes") {
  elements.savedState.textContent = message;
  elements.savedState.classList.add("dirty");
}
function setSaved() {
  elements.savedState.textContent = "Ready to save";
  elements.savedState.classList.remove("dirty");
}
function makeBlankCell() { return { raw: "", type: "blank", value: null, display: null }; }

function ensureSelection() {
  const sheet = activeSheet();
  if (!sheet.rows.length) sheet.rows.push([makeBlankCell()]);
  if (!sheet.rows[selected.row]) selected.row = Math.max(0, sheet.rows.length - 1);
  if (!sheet.rows[selected.row][selected.column]) selected.column = Math.max(0, sheet.rows[selected.row].length - 1);
}

function displayValue(cell) {
  if (!cell) return "";
  const value = cell.type === "formula" ? cell.display : cell.value;
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return new Intl.NumberFormat(undefined, { maximumFractionDigits: 10 }).format(value);
  return String(value);
}

function renderGrid() {
  const sheet = activeSheet();
  ensureSelection();
  const rowCount = Math.max(sheet.rows.length, 1);
  const columnCount = Math.max(sheet.columnCount ?? 0, ...sheet.rows.map((row) => row.length), 1);
  const thead = document.createElement("thead");
  const heading = document.createElement("tr");
  const corner = document.createElement("th");
  corner.className = "row-heading corner-heading";
  corner.textContent = "";
  heading.append(corner);
  for (let column = 0; column < columnCount; column += 1) {
    const th = document.createElement("th");
    th.className = "column-heading";
    th.textContent = columnLabel(column);
    heading.append(th);
  }
  thead.append(heading);
  const tbody = document.createElement("tbody");
  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const tr = document.createElement("tr");
    const rowHead = document.createElement("th");
    rowHead.className = "row-heading";
    rowHead.textContent = String(rowIndex + 1);
    tr.append(rowHead);
    for (let column = 0; column < columnCount; column += 1) {
      const cell = sheet.rows[rowIndex]?.[column] ?? makeBlankCell();
      const td = document.createElement("td");
      const input = document.createElement("input");
      input.className = "cell-input";
      input.type = "text";
      input.value = displayValue(cell);
      input.dataset.row = String(rowIndex);
      input.dataset.column = String(column);
      input.setAttribute("aria-label", `${cellAddress(rowIndex, column)} cell`);
      if (rowIndex === 0) td.classList.add("header-cell");
      if (cell.type === "formula") td.classList.add("formula-cell");
      if (typeof cell.display === "string" && cell.display.startsWith("#")) td.classList.add("error-cell");
      if (selected.row === rowIndex && selected.column === column) td.classList.add("selected-cell");
      input.addEventListener("focus", () => {
        selected = { row: rowIndex, column };
        updateFormulaBar();
        document.querySelectorAll(".selected-cell").forEach((node) => node.classList.remove("selected-cell"));
        td.classList.add("selected-cell");
        elements.selectedCell.textContent = cellAddress(rowIndex, column);
      });
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") { event.preventDefault(); commitCell(rowIndex, column, input.value); const next = elements.grid.querySelector(`input[data-row="${rowIndex + 1}"][data-column="${column}"]`); next?.focus(); }
        if (event.key === "Tab") { event.preventDefault(); commitCell(rowIndex, column, input.value); const next = elements.grid.querySelector(`input[data-row="${rowIndex}"][data-column="${column + (event.shiftKey ? -1 : 1)}"]`); next?.focus(); }
        if (event.key === "Escape") { input.value = displayValue(cell); input.blur(); }
      });
      input.addEventListener("change", () => commitCell(rowIndex, column, input.value));
      td.append(input);
      tr.append(td);
    }
    tbody.append(tr);
  }
  elements.grid.replaceChildren(thead, tbody);
  renderTabs();
  updateFormulaBar();
  const cellCount = sheet.rows.reduce((sum, row) => sum + row.length, 0);
  elements.status.textContent = `${sheet.rows.length} rows · ${columnCount} columns · ${cellCount} cells`;
}

function renderTabs() {
  elements.tabs.replaceChildren();
  workbook.sheets.forEach((sheet, index) => {
    const button = document.createElement("button");
    button.className = `sheet-tab${index === activeSheetIndex ? " active" : ""}`;
    button.textContent = sheet.name;
    button.addEventListener("click", () => { activeSheetIndex = index; selected = { row: 0, column: 0 }; renderGrid(); });
    elements.tabs.append(button);
  });
}

function updateFormulaBar() {
  const cell = activeSheet().rows[selected.row]?.[selected.column] ?? makeBlankCell();
  elements.selectedCell.textContent = cellAddress(selected.row, selected.column);
  elements.formula.value = cell.raw ?? "";
}

function updateSource() {
  if (isApplyingSource) return;
  elements.source.value = snapshot();
}

function renderAll() {
  workbook = calculateWorkbook(workbook);
  elements.documentName.textContent = workbook.metadata.title || fileName.replace(/\.gridmd$/i, "");
  renderGrid();
  updateSource();
  const errors = workbook.diagnostics.filter((item) => item.severity === "error").length + (workbook.calculationErrors ?? 0);
  if (errors) elements.sourceMessage.textContent = `${errors} error(s) detected. Check formulas or source syntax.`;
}

function commitCell(rowIndex, columnIndex, rawInput) {
  const sheet = activeSheet();
  while (sheet.rows.length <= rowIndex) sheet.rows.push([]);
  while (sheet.rows[rowIndex].length <= columnIndex) sheet.rows[rowIndex].push(makeBlankCell());
  const raw = String(rawInput ?? "").trim();
  const parsed = parseCellValue(raw);
  sheet.rows[rowIndex][columnIndex] = { raw, ...parsed, display: null };
  sheet.columnCount = Math.max(sheet.columnCount ?? 0, columnIndex + 1);
  sheet.rowCount = sheet.rows.length;
  selected = { row: rowIndex, column: columnIndex };
  workbook = calculateWorkbook(workbook);
  markHistory();
  setDirty();
  updateSource();
  renderGrid();
  const selectedInput = elements.grid.querySelector(`input[data-row="${rowIndex}"][data-column="${columnIndex}"]`);
  if (selectedInput) { selectedInput.focus(); selectedInput.setSelectionRange(selectedInput.value.length, selectedInput.value.length); }
}

function applySource() {
  const parsed = parseGridMD(elements.source.value);
  const errors = parsed.diagnostics.filter((item) => item.severity === "error");
  if (errors.length) {
    elements.sourceMessage.textContent = errors.map((item) => `Line ${item.line}: ${item.message}`).join(" · ");
    elements.sourceMessage.classList.add("has-error");
    return;
  }
  isApplyingSource = true;
  workbook = calculateWorkbook(parsed);
  activeSheetIndex = 0;
  selected = { row: 0, column: 0 };
  markHistory();
  setDirty();
  renderAll();
  elements.sourceMessage.textContent = parsed.diagnostics.length ? `${parsed.diagnostics.length} warning(s). Workbook loaded.` : "Source applied successfully.";
  elements.sourceMessage.classList.remove("has-error");
  isApplyingSource = false;
}

function downloadFile(name, content, type = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function newWorkbook() {
  if (!confirm("Start a new workbook? Download or save your current source first.")) return;
  officeId=null; officeSnapshot=null;
  workbook = parseGridMD(`---\ngridmd: "0.1"\ntitle: "Untitled workbook"\n---\n\n@sheet "Sheet1"\n\n| Column 1 | Column 2 |\n|:---|---:|\n| | |\n`);
  workbook = calculateWorkbook(workbook);
  fileName = "untitled.gridmd";
  activeSheetIndex = 0;
  selected = { row: 0, column: 0 };
  history = []; historyIndex = -1; markHistory();
  renderAll(); setDirty("New workbook");
}

function loadExample() {
  officeId=null; officeSnapshot=null;
  workbook = calculateWorkbook(parseGridMD(EXAMPLE));
  fileName = "monthly-budget.gridmd";
  activeSheetIndex = 0;
  selected = { row: 0, column: 0 };
  history = []; historyIndex = -1; markHistory();
  renderAll(); setSaved();
}

async function openFile(file) {
  if (!file) return;
  const content = await file.text();
  const isCSV = file.name.toLowerCase().endsWith(".csv");
  const parsed = isCSV ? parseCSV(content, file.name.replace(/\.csv$/i, "")) : parseGridMD(content);
  const errors = parsed.diagnostics.filter((item) => item.severity === "error");
  if (errors.length) {
    alert(`Could not open this workbook:\n${errors.map((item) => item.message).join("\n")}`);
    return;
  }
  officeId=null; officeSnapshot=null;
  workbook = calculateWorkbook(parsed);
  fileName = isCSV ? file.name.replace(/\.csv$/i, ".gridmd") : file.name;
  activeSheetIndex = 0;
  selected = { row: 0, column: 0 };
  history = []; historyIndex = -1; markHistory();
  renderAll(); setSaved();
  elements.sourceMessage.textContent = isCSV ? "CSV imported. Save as GridMD to keep the workbook." : "GridMD file opened.";
}

function addRow() {
  const sheet = activeSheet();
  const width = Math.max(1, sheet.columnCount ?? 0, ...sheet.rows.map((row) => row.length));
  sheet.rows.push(Array.from({ length: width }, makeBlankCell));
  sheet.columnCount = width; sheet.rowCount = sheet.rows.length;
  selected = { row: sheet.rows.length - 1, column: 0 };
  workbook = calculateWorkbook(workbook); markHistory(); setDirty(); renderAll();
}

function addColumn() {
  const sheet = activeSheet();
  const newColumn = Math.max(0, sheet.columnCount ?? 0, ...sheet.rows.map((row) => row.length));
  if (!sheet.rows.length) sheet.rows.push([makeBlankCell()]);
  sheet.rows.forEach((row) => { while (row.length < newColumn) row.push(makeBlankCell()); row.push(makeBlankCell()); });
  sheet.columnCount = newColumn + 1;
  selected = { row: 0, column: newColumn };
  markHistory(); setDirty(); renderAll();
}

function addSheet() {
  const base = "Sheet";
  let counter = 1;
  while (workbook.sheets.some((sheet) => sheet.name.toLowerCase() === `${base}${counter}`.toLowerCase())) counter += 1;
  const name = `${base}${counter}`;
  workbook.sheets.push({ name, rows: [[{ raw: "Column 1", type: "text", value: "Column 1" }], [makeBlankCell()]], directives: [], alignments: ["left"], columnCount: 1, rowCount: 2 });
  activeSheetIndex = workbook.sheets.length - 1; selected = { row: 0, column: 0 };
  markHistory(); setDirty(); renderAll();
}

function setView(view) {
  currentView = view;
  elements.layout.dataset.view = view;
  document.querySelectorAll(".view-tab").forEach((tab) => {
    const active = tab.dataset.view === view;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
}

$("#new-button").addEventListener("click", newWorkbook);
$("#open-button").addEventListener("click", () => elements.fileInput.click());
elements.fileInput.addEventListener("change", (event) => { openFile(event.target.files?.[0]).catch((error) => alert(error.message)); event.target.value = ""; });
$("#save-button").addEventListener("click", () => { downloadFile(fileName.endsWith(".gridmd") ? fileName : `${fileName}.gridmd`, snapshot()); setSaved(); });
$("#load-example-button").addEventListener("click", loadExample);
$("#apply-source-button").addEventListener("click", applySource);
$("#export-csv-button").addEventListener("click", () => { const sheet = activeSheet(); const csv = toCSV(sheet); downloadFile(`${sheet.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`, csv, "text/csv;charset=utf-8"); });
$("#add-row-button").addEventListener("click", addRow);
$("#add-column-button").addEventListener("click", addColumn);
$("#add-sheet-button").addEventListener("click", addSheet);
document.querySelectorAll(".view-tab").forEach((tab) => tab.addEventListener("click", () => setView(tab.dataset.view)));
$("#undo-button").addEventListener("click", () => { if (historyIndex > 0) { historyIndex -= 1; restoreSnapshot(history[historyIndex]); setDirty(); updateHistoryButtons(); } });
$("#redo-button").addEventListener("click", () => { if (historyIndex < history.length - 1) { historyIndex += 1; restoreSnapshot(history[historyIndex]); setDirty(); updateHistoryButtons(); } });
$("#formula-input").addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); commitCell(selected.row, selected.column, elements.formula.value); elements.grid.querySelector(`input[data-row="${selected.row}"][data-column="${selected.column}"]`)?.focus(); } });
$("#formula-input").addEventListener("change", () => commitCell(selected.row, selected.column, elements.formula.value));
$("#help-button").addEventListener("click", () => elements.helpDialog.showModal());
$("#close-help-button").addEventListener("click", () => elements.helpDialog.close());
$("#done-help-button").addEventListener("click", () => elements.helpDialog.close());
elements.source.addEventListener("input", () => { elements.sourceMessage.textContent = "Source changed. Select Apply source to update the workbook."; elements.sourceMessage.classList.remove("has-error"); setDirty("Source edited"); });

if(officeId){try{const doc=load(localStorage).find(d=>d.id===officeId&&d.type==='spreadsheet');if(!doc)throw Error('Workbook not found');officeSnapshot=doc.pages[0].blocks[0].text;const parsed=parseGridMD(officeSnapshot);if(parsed.diagnostics.some(x=>x.severity==='error'))throw Error('Workbook has invalid source');workbook=calculateWorkbook(parsed);fileName=doc.title+'.gridmd';}catch(e){alert(e.message);officeId=null;officeSnapshot=null;}}
$("#save-workspace").addEventListener("click",()=>{try{const docs=load(localStorage);let doc=docs.find(d=>d.id===officeId&&d.type==='spreadsheet');if(doc&&doc.pages[0].blocks[0].text!==officeSnapshot)throw Error('Workbook changed elsewhere. Download a copy and reopen it.');if(officeId&&!doc)throw Error('The workspace workbook no longer exists. Download a copy.');if(!doc){if(docs.length>=500)throw Error('Workspace limit reached');doc=makeDocument('spreadsheet');docs.push(doc);}doc.title=(workbook.metadata.title||fileName.replace(/\.gridmd$/i,'')).slice(0,200);doc.pages[0].blocks[0].text=snapshot();doc.modified=Date.now();validateDocument(doc);save(localStorage,docs);officeId=doc.id;officeSnapshot=doc.pages[0].blocks[0].text;elements.sourceMessage.textContent='Saved in SimBizz Office workspace.';setSaved();}catch(e){alert('Could not save to Office: '+e.message);}});
$("#export-xlsx-button").addEventListener("click",()=>{try{downloadFile(fileName.replace(/\.gridmd$/i,'')+'.xlsx',exportXlsx(workbook),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');}catch(e){alert(e.message);}});
markHistory();
renderAll();
setView("grid");

document.addEventListener("click",e=>{document.querySelectorAll("details[open]").forEach(d=>{if(!d.contains(e.target)||e.target.closest("button,a"))d.open=false;});});
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll("details[open]").forEach(d=>{d.open=false;d.querySelector("summary")?.focus();});});
