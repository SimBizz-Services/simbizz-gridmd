/* Copyright 2026 SimBizz. Licensed under the Apache License, Version 2.0. See LICENSE. */
import { cellAddress } from "./parser.js";
class FormulaError extends Error {
  constructor(code, message = code) { super(message); this.code = code; }
}

function tokenize(input) {
  const tokens = [];
  let index = 0;
  while (index < input.length) {
    const rest = input.slice(index);
    const whitespace = rest.match(/^\s+/);
    if (whitespace) { index += whitespace[0].length; continue; }
    const number = rest.match(/^(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?/);
    if (number) { tokens.push({ type: "number", value: Number(number[0]) }); index += number[0].length; continue; }
    if (input[index] === '"') {
      let value = ""; index += 1; let closed = false;
      while (index < input.length) {
        if (input[index] === '"' && input[index + 1] === '"') { value += '"'; index += 2; }
        else if (input[index] === '"') { index += 1; closed = true; break; }
        else { value += input[index]; index += 1; }
      }
      if (!closed) throw new FormulaError("#VALUE!", "Unclosed text literal");
      tokens.push({ type: "string", value }); continue;
    }
    if (input[index] === "'") {
      let value = ""; index += 1; let closed = false;
      while (index < input.length) {
        if (input[index] === "'" && input[index + 1] === "'") { value += "'"; index += 2; }
        else if (input[index] === "'") { index += 1; closed = true; break; }
        else { value += input[index]; index += 1; }
      }
      if (!closed || input[index] !== "!") throw new FormulaError("#REF!", "Invalid sheet reference");
      index += 1;
      const ref = input.slice(index).match(/^\$?[A-Za-z]{1,3}\$?\d+/);
      if (!ref) throw new FormulaError("#REF!", "Expected a cell reference after sheet name");
      tokens.push({ type: "sheetref", sheet: value, ref: ref[0].toUpperCase() }); index += ref[0].length; continue;
    }
    const two = input.slice(index, index + 2);
    if ([">=", "<=", "<>"].includes(two)) { tokens.push({ type: "operator", value: two }); index += 2; continue; }
    if ("+-*/^&%=<>(),:!".includes(input[index])) { tokens.push({ type: "punct", value: input[index] }); index += 1; continue; }
    const identifier = rest.match(/^[A-Za-z_$][A-Za-z0-9_.$]*/);
    if (identifier) { tokens.push({ type: "identifier", value: identifier[0] }); index += identifier[0].length; continue; }
    throw new FormulaError("#VALUE!", `Unexpected character: ${input[index]}`);
  }
  tokens.push({ type: "eof", value: "" });
  return tokens;
}

const PRECEDENCE = { "=": 1, "<>": 1, ">": 1, "<": 1, ">=": 1, "<=": 1, "&": 2, "+": 3, "-": 3, "*": 4, "/": 4, "^": 5, ":": 7 };

function parseExpression(tokens) {
  let position = 0;
  const peek = () => tokens[position];
  const consume = () => tokens[position++];
  const expect = (value) => {
    if (peek().value !== value) throw new FormulaError("#VALUE!", `Expected '${value}'`);
    return consume();
  };

  function primary() {
    const token = consume();
    if (token.type === "number" || token.type === "string") return { type: "literal", value: token.value };
    if (token.value === "(") { const node = expression(0); expect(")"); return node; }
    if (token.value === "+" || token.value === "-") return { type: "unary", operator: token.value, argument: expression(6) };
    if (token.type === "sheetref") return { type: "reference", sheet: token.sheet, ref: token.ref };
    if (token.type === "identifier") {
      const upper = token.value.toUpperCase();
      if (upper === "TRUE" || upper === "FALSE") return { type: "literal", value: upper === "TRUE" };
      if (peek().value === "!") {
        consume();
        const reference = consume();
        if (reference.type !== "identifier" || !/^\$?[A-Z]{1,3}\$?\d+$/i.test(reference.value)) throw new FormulaError("#REF!", "Invalid sheet cell reference");
        return { type: "reference", sheet: token.value, ref: reference.value.toUpperCase() };
      }
      if (peek().value === "(") {
        consume();
        const args = [];
        if (peek().value !== ")") {
          do {
            args.push(expression(0));
            if (peek().value !== ",") break;
            consume();
          } while (true);
        }
        expect(")");
        return { type: "call", name: upper, args };
      }
      if (/^\$?[A-Z]{1,3}\$?\d+$/i.test(token.value)) return { type: "reference", sheet: null, ref: token.value.toUpperCase() };
      throw new FormulaError("#NAME?", `Unknown name: ${token.value}`);
    }
    throw new FormulaError("#VALUE!", "Expected a value");
  }

  function expression(minPrecedence) {
    let left = primary();
    while (peek().value === "%") { consume(); left = { type: "unary", operator: "%", argument: left }; }
    while (true) {
      const operator = peek().value;
      const precedence = PRECEDENCE[operator] ?? -1;
      if (precedence < minPrecedence) break;
      consume();
      const right = expression(precedence + (operator === "^" ? 0 : 1));
      if (operator === ":") {
        if (left.type !== "reference" || right.type !== "reference") throw new FormulaError("#REF!", "Ranges must use cell references");
        if (left.sheet && right.sheet && left.sheet.toLowerCase() !== right.sheet.toLowerCase()) throw new FormulaError("#REF!", "A range cannot span worksheets");
        left = { type: "range", sheet: right.sheet ?? left.sheet, start: left.ref, end: right.ref };
      } else left = { type: "binary", operator, left, right };
    }
    return left;
  }

  const tree = expression(0);
  if (peek().type !== "eof") throw new FormulaError("#VALUE!", `Unexpected token: ${peek().value}`);
  return tree;
}

function parseAddress(reference) {
  const match = String(reference).match(/^\$?([A-Z]{1,3})\$?(\d+)$/i);
  if (!match) throw new FormulaError("#REF!", `Invalid reference: ${reference}`);
  let column = 0;
  for (const char of match[1].toUpperCase()) column = column * 26 + char.charCodeAt(0) - 64;
  return { row: Number(match[2]) - 1, column: column - 1 };
}

function flatten(values) { return values.flat(Infinity); }
function numberValue(value) {
  if (value === null || value === "") return 0;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
  throw new FormulaError("#VALUE!", "A numeric value was expected");
}
function truthy(value) { return Boolean(value); }

function evaluateAst(node, context) {
  if (node.type === "literal") return node.value;
  if (node.type === "reference") {
    const value = context.getCell(node.sheet, node.ref);
    if (typeof value === "string" && /^#(?:REF!|DIV\/0!|VALUE!|NAME\?|N\/A|NUM!|CYCLE!)$/.test(value)) throw new FormulaError(value);
    return value;
  }
  if (node.type === "range") {
    const value = context.getRange(node.sheet, node.start, node.end);
    const formulaError = flatten([value]).find((item) => typeof item === "string" && /^#(?:REF!|DIV\/0!|VALUE!|NAME\?|N\/A|NUM!|CYCLE!)$/.test(item));
    if (formulaError) throw new FormulaError(formulaError);
    return value;
  }
  if (node.type === "unary") {
    const value = evaluateAst(node.argument, context);
    if (node.operator === "-") return -numberValue(value);
    if (node.operator === "+") return numberValue(value);
    if (node.operator === "%") return numberValue(value) / 100;
  }
  if (node.type === "binary") {
    const left = evaluateAst(node.left, context);
    const right = evaluateAst(node.right, context);
    switch (node.operator) {
      case "+": return numberValue(left) + numberValue(right);
      case "-": return numberValue(left) - numberValue(right);
      case "*": return numberValue(left) * numberValue(right);
      case "/": if (numberValue(right) === 0) throw new FormulaError("#DIV/0!"); return numberValue(left) / numberValue(right);
      case "^": return numberValue(left) ** numberValue(right);
      case "&": return `${left ?? ""}${right ?? ""}`;
      case "=": return left === right || String(left).toLowerCase() === String(right).toLowerCase();
      case "<>": return !(left === right || String(left).toLowerCase() === String(right).toLowerCase());
      case ">": return left > right;
      case "<": return left < right;
      case ">=": return left >= right;
      case "<=": return left <= right;
      default: throw new FormulaError("#VALUE!", `Unsupported operator: ${node.operator}`);
    }
  }
  if (node.type === "call") {
    if (node.name === "IF") {
      if (node.args.length < 2 || node.args.length > 3) throw new FormulaError("#VALUE!", "IF expects two or three arguments");
      return truthy(evaluateAst(node.args[0], context))
        ? evaluateAst(node.args[1], context)
        : (node.args[2] ? evaluateAst(node.args[2], context) : false);
    }
    if (node.name === "AND") {
      for (const argument of node.args) if (!truthy(evaluateAst(argument, context))) return false;
      return true;
    }
    if (node.name === "OR") {
      for (const argument of node.args) if (truthy(evaluateAst(argument, context))) return true;
      return false;
    }
    return evaluateFunction(node.name, node.args, context);
  }
  throw new FormulaError("#VALUE!", "Invalid formula expression");
}

function evaluateFunction(name, args, context) {
  const values = args.map((arg) => evaluateAst(arg, context));
  const all = flatten(values);
  const formulaError = all.find((value) => typeof value === "string" && /^#(?:REF!|DIV\/0!|VALUE!|NAME\?|N\/A|NUM!|CYCLE!)$/.test(value));
  if (formulaError) throw new FormulaError(formulaError);
  const numeric = all.filter((value) => typeof value === "number").map(numberValue);
  switch (name) {
    case "SUM": return all.reduce((sum, value) => sum + (typeof value === "number" ? value : 0), 0);
    case "AVERAGE": if (!numeric.length) throw new FormulaError("#DIV/0!"); return numeric.reduce((a, b) => a + b, 0) / numeric.length;
    case "MIN": return numeric.length ? Math.min(...numeric) : 0;
    case "MAX": return numeric.length ? Math.max(...numeric) : 0;
    case "ABS": return Math.abs(numberValue(values[0]));
    case "ROUND": { const n = numberValue(values[0]); const digits = Math.trunc(numberValue(values[1] ?? 0)); const factor = 10 ** Math.max(-12, Math.min(12, digits)); return Math.sign(n) * Math.round((Math.abs(n) + Number.EPSILON) * factor) / factor; }
    case "COUNT": return numeric.length;
    case "COUNTA": return all.filter((value) => value !== null && value !== "").length;
    case "IF": return truthy(values[0]) ? (values[1] ?? true) : (values[2] ?? false);
    case "AND": return values.every(truthy);
    case "OR": return values.some(truthy);
    case "NOT": return !truthy(values[0]);
    case "CONCAT": return all.map((value) => value ?? "").join("");
    case "LEN": return String(values[0] ?? "").length;
    case "LEFT": return String(values[0] ?? "").slice(0, Math.max(0, Math.trunc(numberValue(values[1] ?? 1))));
    case "RIGHT": { const text = String(values[0] ?? ""); const count = Math.max(0, Math.trunc(numberValue(values[1] ?? 1))); return count ? text.slice(-count) : ""; }
    default: throw new FormulaError("#NAME?", `Unknown function: ${name}`);
  }
}

export function evaluateFormula(formula, context) {
  try {
    const ast = parseExpression(tokenize(String(formula ?? "")));
    const value = evaluateAst(ast, context);
    if (typeof value === "number" && !Number.isFinite(value)) return "#NUM!";
    return value;
  } catch (error) {
    if (error instanceof FormulaError) return error.code;
    return "#VALUE!";
  }
}

function findSheet(workbook, name) {
  const key = String(name ?? workbook.sheets[0]?.name ?? "Sheet1").toLowerCase();
  return workbook.sheets.find((sheet) => sheet.name.toLowerCase() === key);
}

export function calculateWorkbook(workbook) {
  const cache = new Map();
  const active = new Set();
  const makeKey = (sheetName, ref) => `${String(sheetName).toLowerCase()}!${ref.toUpperCase()}`;

  function resolveCell(sheetName, reference) {
    const sheet = findSheet(workbook, sheetName);
    if (!sheet) return "#REF!";
    const address = reference.replace(/\$/g, "").toUpperCase();
    const key = makeKey(sheet.name, address);
    if (cache.has(key)) return cache.get(key);
    if (active.has(key)) return "#CYCLE!";
    let coordinates;
    try { coordinates = parseAddress(address); } catch { return "#REF!"; }
    const cell = sheet.rows?.[coordinates.row]?.[coordinates.column];
    if (!cell) return null;
    if (cell.type !== "formula") return cell.value;
    active.add(key);
    const context = {
      getCell: (targetSheet, ref) => resolveCell(targetSheet ?? sheet.name, ref),
      getRange: (targetSheet, start, end) => {
        const target = findSheet(workbook, targetSheet ?? sheet.name);
        if (!target) return "#REF!";
        const a = parseAddress(start); const b = parseAddress(end);
        const rows = [];
        for (let r = Math.min(a.row, b.row); r <= Math.max(a.row, b.row); r += 1) {
          const row = [];
          for (let c = Math.min(a.column, b.column); c <= Math.max(a.column, b.column); c += 1) row.push(resolveCell(target.name, cellAddress(r, c)));
          rows.push(row);
        }
        return rows;
      }
    };
    const value = evaluateFormula(cell.formula, context);
    active.delete(key);
    cache.set(key, value);
    return value;
  }

  for (const sheet of workbook.sheets ?? []) {
    for (let rowIndex = 0; rowIndex < (sheet.rows ?? []).length; rowIndex += 1) {
      for (let columnIndex = 0; columnIndex < sheet.rows[rowIndex].length; columnIndex += 1) {
        const cell = sheet.rows[rowIndex][columnIndex];
        if (cell.type === "formula") {
          cell.display = resolveCell(sheet.name, cellAddress(rowIndex, columnIndex));
        } else {
          cell.display = cell.value;
        }
      }
    }
  }
  workbook.calculationErrors = [...cache.entries()].filter(([, value]) => typeof value === "string" && value.startsWith("#")).length;
  return workbook;
}
