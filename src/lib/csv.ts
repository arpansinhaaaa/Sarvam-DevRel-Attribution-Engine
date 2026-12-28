export type ParsedCsv = {
  headers: string[];
  rows: string[][];
  rowCount: number;
  truncated: boolean;
};

const FORMULA_PREFIX = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;

/** Escapes one value for CSV output. Quotes fields with commas or newlines. */
export function escapeCsvField(value: unknown): string {
  if (value === null || value === undefined) return "";
  let text =
    value instanceof Date
      ? value.toISOString()
      : typeof value === "object"
        ? JSON.stringify(value)
        : String(value);
  if (
    typeof value === "string" &&
    FORMULA_PREFIX.test(text) &&
    !PLAIN_NUMBER.test(text)
  ) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** Builds a CSV document with a header row and CRLF line endings. */
export function toCsv(
  headers: string[],
  rows: Array<Array<unknown>>,
): string {
  const lines = [headers.map(escapeCsvField).join(",")];
  for (const row of rows) {
    lines.push(row.map(escapeCsvField).join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}

/**
 * Small, dependency-free CSV parser. Handles quoted fields, escaped quotes,
 * commas and newlines inside quotes, and CRLF line endings. Rows are capped
 * so a large export cannot exhaust memory.
 */
export function parseCsv(input: string, maxRows = 500): ParsedCsv {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let truncated = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      continue;
    }
    if (char === ",") {
      row.push(field);
      field = "";
      continue;
    }
    if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      field = "";
      if (row.some((cell) => cell.trim() !== "")) {
        rows.push(row);
      }
      row = [];
      if (rows.length > maxRows + 1) {
        truncated = true;
        break;
      }
      continue;
    }
    field += char;
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  }

  const headers = (rows[0] ?? []).map((cell) => cell.trim());
  const dataRows = rows.slice(1, maxRows + 1).map((cells) =>
    headers.map((_, index) => (cells[index] ?? "").trim()),
  );
  return {
    headers,
    rows: dataRows,
    rowCount: Math.max(rows.length - 1, 0),
    truncated: truncated || rows.length - 1 > maxRows,
  };
}
