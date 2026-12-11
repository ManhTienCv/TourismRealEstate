const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

/**
 * Neutralizes CSV/Spreadsheet Formula Injection (OWASP) and formats RFC 4180 CSV cells.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  let text: string;
  if (value instanceof Date) {
    text = value.toISOString();
  } else if (typeof value === 'object') {
    try {
      text = JSON.stringify(value);
    } catch {
      text = String(value);
    }
  } else {
    text = String(value);
  }

  // Guard against spreadsheet formula injection even if leading spaces precede a formula trigger
  if (FORMULA_PREFIX_REGEX.test(text) || FORMULA_PREFIX_REGEX.test(text.trimStart())) {
    text = `'${text}`;
  }

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Builds a UTF-8 CSV buffer with BOM (\uFEFF) so Vietnamese/Unicode characters open cleanly in Excel.
 */
export function buildCsvBuffer(headers: string[], rows: unknown[][]): Buffer {
  const lines: string[] = [headers.map(sanitizeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(sanitizeCsvCell).join(','));
  }
  const content = `\uFEFF${lines.join('\r\n')}\r\n`;
  return Buffer.from(content, 'utf8');
}
