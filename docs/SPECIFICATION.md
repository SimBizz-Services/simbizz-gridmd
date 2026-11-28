# GridMD Format Specification

**Version:** 0.1 (draft)  
**Status:** Initial format specification and reference implementation  
**Maintainer and specification steward:** SimBizz  
**File extension:** `.gridmd`  
**Encoding:** UTF-8

## 1. Purpose

GridMD is a human-readable, text-first spreadsheet document format. A GridMD workbook is a UTF-8 text file containing optional metadata, one or more named worksheets, Markdown-style tables, and spreadsheet formulas. A conforming implementation should be able to parse a workbook without requiring the SimBizz GridMD application.

This document defines the initial format. It does not claim compatibility with every Excel feature.

## 2. Document structure

A workbook consists of:

1. Optional YAML-like frontmatter bounded by a line containing `---`.
2. One or more worksheet sections introduced by `@sheet`.
3. One Markdown-style table per worksheet in version 0.1.
4. Optional directives between the sheet declaration and its table.

A minimal workbook:

```gridmd
---
gridmd: "0.1"
title: "Example workbook"
---

@sheet "Sheet1"

| Item | Quantity | Price | Total |
|:---|---:|---:|---:|
| Notebook | 2 | 4.50 | =B2*C2 |
```

Line endings may be LF or CRLF. Parsers normalize line endings internally. Blank lines are ignored between structural elements.

## 3. Metadata

Metadata starts when the first non-empty line is `---` and ends at the next line containing only `---`. Each entry has the form `key: value`.

The `gridmd` key identifies the language version and is recommended in all files. Unknown metadata keys must be preserved by editors. Values are plain strings; quoted strings are recommended for portability.

Recommended keys include `gridmd`, `title`, `author`, `description`, and `locale`.

## 4. Worksheets

A worksheet declaration uses one of these forms:

```gridmd
@sheet "Budget"
@sheet 'Monthly Budget'
@sheet Inventory
```

Sheet names are case-insensitive for uniqueness and may contain spaces when quoted. A new declaration ends the preceding worksheet. Version 0.1 requires unique worksheet names and supports one table per worksheet.

A workbook without an explicit `@sheet` declaration is interpreted as one worksheet named `Sheet1` by permissive readers.

## 5. Tables and coordinates

Tables use Markdown pipe-table syntax. The first row is row 1 and supplies column labels. The delimiter row is required for canonical GridMD output and is not a spreadsheet row. Data rows follow it.

- The first column is A, the second is B, and so on.
- The first table row is spreadsheet row 1.
- Column labels are descriptive text; they do not change A1 coordinates.
- The delimiter row accepts `---`, `:---`, `---:`, and `:---:` alignment forms.
- Missing trailing cells are treated as blank cells.
- A literal pipe in a cell is escaped as `\|`.
- A literal backslash is escaped as `\\` by canonical serializers.
- A cell containing a newline is not supported in version 0.1.

Example:

```gridmd
| Product | Units | Rate | Value |
|:---|---:|---:|---:|
| Paper | 5 | 3.25 | =B2*C2 |
```

## 6. Cell values and types

Readers infer types using this order:

1. Empty cell → blank.
2. A value beginning with `=` and containing an expression → formula.
3. Double-quoted or single-quoted value → text.
4. `TRUE` or `FALSE`, case-insensitive → boolean.
5. A valid decimal/scientific numeric literal → number.
6. ISO date `YYYY-MM-DD` → date.
7. Otherwise → text.

Quoted text is the recommended way to preserve identifiers that resemble numbers, dates, booleans, or formulas. For example, `"00125"` is text, not the number 125.

Canonical serializers should quote ambiguous text values. Values and display formatting are separate: currency formatting must not change the underlying numeric value.

## 7. Formulas

A formula begins with `=`. Formula expressions use Excel-style A1 references and English function names. Formula execution must be performed by a safe expression parser; implementations must not evaluate formulas as arbitrary host-language code.

### 7.1 Operators

The initial operator set is:

| Operator | Meaning |
|---|---|
| `+`, `-` | Addition and subtraction |
| `*`, `/` | Multiplication and division |
| `^` | Exponentiation |
| `%` | Percentage postfix operator |
| `&` | Text concatenation |
| `=`, `<>`, `>`, `<`, `>=`, `<=` | Comparisons |
| `:` | Cell range |
| `()` | Grouping and function calls |

Implementations should follow conventional spreadsheet precedence. Exponentiation is right-associative. Parentheses can be used to make precedence explicit.

### 7.2 References

| Syntax | Meaning |
|---|---|
| `A1` | Relative cell reference |
| `$A$1` | Absolute column and row |
| `$A1` | Absolute column |
| `A$1` | Absolute row |
| `A1:B10` | Cell range |
| `Budget!A1` | Cell on another sheet |
| `'Monthly Budget'!A1` | Cell on a sheet with spaces |

A range cannot span worksheets in version 0.1. Formula copying and relative-reference adjustment are application behaviours, not text parsing rules.

### 7.3 Initial functions

| Function | Purpose |
|---|---|
| `SUM` | Sum numeric values |
| `AVERAGE` | Arithmetic mean of numeric values |
| `MIN`, `MAX` | Minimum and maximum |
| `ABS` | Absolute value |
| `ROUND` | Round to a specified number of decimal places |
| `COUNT`, `COUNTA` | Count numeric or non-empty values |
| `IF` | Conditional result |
| `AND`, `OR`, `NOT` | Logical operations |
| `CONCAT` | Join text values |
| `LEN` | Text length |
| `LEFT`, `RIGHT` | Extract text from either side |

Implementations may add functions, but must not silently assign different meanings to the functions listed here.

### 7.4 Errors

The initial error vocabulary is `#REF!`, `#DIV/0!`, `#VALUE!`, `#NAME?`, `#N/A`, `#NUM!`, and `#CYCLE!`. An implementation should display an error in the cell and make it available to diagnostics.

## 8. Directives

Directives begin with `@` and appear outside the table. Version 0.1 parsers must preserve unknown directives when possible. The following names are reserved for the GridMD ecosystem:

| Directive | Planned meaning |
|---|---|
| `@format` | Display formatting for ranges |
| `@freeze` | Frozen rows and columns |
| `@filter` | Enable filtering on a range |
| `@column` | Column width and display properties |
| `@validate` | Data validation and dropdowns |
| `@conditional` | Conditional formatting |
| `@chart` | Chart definition |
| `@merge` | Merged cell range |
| `@named-range` | Named range declaration |
| `@protection` | Sheet/cell protection metadata |
| `@comment` | Cell comment metadata |
| `@print` | Print layout settings |

The first Studio preview currently recognises sheet declarations and preserves other directives as source metadata; not all reserved directives have visual effects yet.

## 9. Interoperability and loss reporting

CSV represents one flat table and cannot preserve multiple worksheets, formulas as formulas, cell styles, or directives consistently. XLSX import/export is planned as an adapter. Implementations must report unsupported or lossy features instead of silently claiming full fidelity.

## 10. Canonical serialization

A canonical serializer should:

- Emit UTF-8 text and LF line endings.
- Include `gridmd: "0.1"` metadata.
- Quote ambiguous text values.
- Emit one delimiter row after the header row.
- Preserve worksheet names, metadata, formulas, and directives.
- Use stable ordering for metadata and directives where possible.

## 11. Security

GridMD formulas are expressions, not executable scripts. A parser must not execute arbitrary JavaScript, HTML, shell commands, network requests, or embedded scripts. External links and future data connectors should require explicit user action and a clear trust boundary.

## 12. Compatibility policy

The `gridmd` version is the compatibility boundary. A minor-version implementation may add functions and optional directives while preserving existing meanings. Breaking changes to syntax or formula semantics require a new major language version. Unknown metadata and directives should be retained where possible to support forward-compatible editing.

---

Copyright 2026 SimBizz. The GridMD format specification and official reference implementation are maintained by SimBizz. The implementation is distributed under the Apache License, Version 2.0. See the repository `LICENSE` and `NOTICE` files. The SimBizz and SimBizz GridMD names and marks are not granted for trademark use by that licence.
