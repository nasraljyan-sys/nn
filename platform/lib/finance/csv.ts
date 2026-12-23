/**
 * Rows as a CSV file (RFC 4180). A spreadsheet runs a cell that begins with `=`, `+`, `-` or
 * `@` as a formula, and names and notes are typed by people: such a cell gets an apostrophe
 * in front, which spreadsheets show as text. The mark at the start tells Excel it is UTF-8.
 *
 * Pure, so that the escaping can be tested on its own.
 */
export function csvOf<Name extends string>(columns: readonly Name[], rows: Record<Name, string | number | boolean | null>[]): string {
  const cell = (value: string | number | boolean | null): string => {
    if (value === null) return '';
    const text = typeof value === 'string' && /^\s*[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return `\uFEFF${[columns.join(','), ...rows.map((row) => columns.map((name) => cell(row[name])).join(','))].join('\r\n')}\r\n`;
}

/** Halalas as riyals with two digits, from whole numbers alone. */
export const riyalsOf = (halalas: number): string => `${halalas < 0 ? '-' : ''}${Math.trunc(Math.abs(halalas) / 100)}.${String(Math.abs(halalas) % 100).padStart(2, '0')}`;
