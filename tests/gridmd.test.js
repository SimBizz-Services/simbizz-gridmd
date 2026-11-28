/* Copyright 2026 SimBizz. Licensed under the Apache License, Version 2.0. See LICENSE. */
import test from "node:test";
import assert from "node:assert/strict";
import { parseGridMD, serializeGridMD, parseCSV, toCSV, parseCellValue, columnLabel, splitTableRow } from "../src/core/parser.js";
import { calculateWorkbook, evaluateFormula } from "../src/core/formula.js";

function workbookFrom(source) { return calculateWorkbook(parseGridMD(source)); }

test("parses metadata, named sheets, rows and inferred data types", () => {
  const workbook = parseGridMD(`---\ngridmd: "0.1"\ntitle: "Test"\n---\n\n@sheet "Data"\n\n| Ref | Qty | Active | Date |\n|:---|---:|:---:|:---|\n| "0012" | 5 | TRUE | 2026-11-27 |`);
  assert.equal(workbook.metadata.title, "Test");
  assert.equal(workbook.sheets[0].name, "Data");
  assert.equal(workbook.sheets[0].rows[1][0].type, "text");
  assert.equal(workbook.sheets[0].rows[1][1].value, 5);
  assert.equal(workbook.sheets[0].rows[1][2].value, true);
  assert.equal(workbook.sheets[0].rows[1][3].type, "date");
});

test("parses multiple worksheet sections", () => {
  const workbook = parseGridMD(`@sheet "One"\n\n| Name |\n|---|\n| A |\n\n@sheet "Two"\n\n| Name |\n|---|\n| B |`);
  assert.deepEqual(workbook.sheets.map((sheet) => sheet.name), ["One", "Two"]);
  assert.equal(workbook.sheets[1].rows[1][0].value, "B");
});

test("evaluates arithmetic, functions, ranges and comparisons", () => {
  const workbook = workbookFrom(`@sheet "Calc"\n\n| A | B | Sum | Check | Rounded |\n|---:|---:|---:|---:|---:|\n| 4 | 6 | =A2+B2 | =IF(C2=10,"ok","bad") | =ROUND(2.345,2) |\n| 2 | 3 | =SUM(A2:B3) | =MAX(A2:B3) | =AVERAGE(A2:B3) |`);
  const sheet = workbook.sheets[0];
  assert.equal(sheet.rows[1][2].display, 10);
  assert.equal(sheet.rows[1][3].display, "ok");
  assert.equal(sheet.rows[1][4].display, 2.35);
  assert.equal(sheet.rows[2][2].display, 15);
  assert.equal(sheet.rows[2][3].display, 6);
  assert.equal(sheet.rows[2][4].display, 3.75);
});

test("supports cross-sheet cell references", () => {
  const workbook = workbookFrom(`@sheet "Inputs"\n\n| Rate |\n|---:|\n| 12.5 |\n\n@sheet "Summary"\n\n| Result |\n|---:|\n| =Inputs!A2*4 |`);
  assert.equal(workbook.sheets[1].rows[1][0].display, 50);
});

test("reports division by zero and invalid references", () => {
  const workbook = workbookFrom(`@sheet "Calc"\n\n| A | B |\n|---:|---:|\n| =1/0 | =Unknown!A1 |`);
  assert.equal(workbook.sheets[0].rows[1][0].display, "#DIV/0!");
  assert.equal(workbook.sheets[0].rows[1][1].display, "#REF!");
});

test("serializes and parses a workbook without changing cell meaning", () => {
  const original = workbookFrom(`---\ngridmd: "0.1"\ntitle: "Round trip"\n---\n\n@sheet "Data"\n\n| Code | Label | Formula |\n|:---|:---|---:|\n| "001" | "a\\|b" | =1+2 |`);
  const serialized = serializeGridMD(original);
  const reparsed = parseGridMD(serialized);
  assert.equal(reparsed.metadata.title, "Round trip");
  assert.equal(reparsed.sheets[0].rows[1][0].value, "001");
  assert.equal(reparsed.sheets[0].rows[1][1].value, "a|b");
  assert.equal(reparsed.sheets[0].rows[1][2].formula, "1+2");
});

test("CSV import and export handle quoted commas", () => {
  const workbook = parseCSV('Name,Note,Value\nPen,"blue, black",2');
  assert.equal(workbook.sheets[0].rows[1][1].value, "blue, black");
  assert.equal(toCSV(workbook.sheets[0]), 'Name,Note,Value\r\nPen,"blue, black",2');
});

test("supports formula string and logical functions", () => {
  const context = { getCell: () => null, getRange: () => [] };
  assert.equal(evaluateFormula('CONCAT("Grid", "MD")', context), "GridMD");
  assert.equal(evaluateFormula('AND(2>1, NOT(FALSE))', context), true);
  assert.equal(evaluateFormula('LEFT("Studio", 3)', context), "Stu");
});

test("provides stable column labels and escaped table parsing", () => {
  assert.equal(columnLabel(0), "A");
  assert.equal(columnLabel(25), "Z");
  assert.equal(columnLabel(26), "AA");
  assert.deepEqual(splitTableRow("| a\\|b | c |"), ["a|b", "c"]);
});

test("cell value inference handles numbers, booleans, formulas and text", () => {
  assert.equal(parseCellValue("42").value, 42);
  assert.equal(parseCellValue("FALSE").value, false);
  assert.equal(parseCellValue("=A1+2").formula, "A1+2");
  assert.equal(parseCellValue('"0042"').value, "0042");
});

test("supports percentage operators, lazy IF and circular-reference errors", () => {
  const context = { getCell: () => null, getRange: () => [] };
  assert.equal(evaluateFormula("50%*2", context), 1);
  assert.equal(evaluateFormula("IF(TRUE, 7, 1/0)", context), 7);
  assert.equal(evaluateFormula("ROUND(-1.5,0)", context), -2);
  const workbook = workbookFrom(`@sheet "Cycle"\n\n| A | B |\n|---:|---:|\n| =B2+1 | =A2+1 |`);
  assert.equal(workbook.sheets[0].rows[1][0].display, "#CYCLE!");
  assert.equal(workbook.sheets[0].rows[1][1].display, "#CYCLE!");
});

test("preserves literal backslashes through serialization", () => {
  const original = parseGridMD(`@sheet "Paths"\n\n| Path |\n|---|\n| "C:\\\\Temp\\\\GridMD" |`);
  const reparsed = parseGridMD(serializeGridMD(original));
  assert.equal(reparsed.sheets[0].rows[1][0].value, "C:\\Temp\\GridMD");
});
