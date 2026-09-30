import { parse } from "csv-parse/sync";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export type ParsedLeads = { totalRows: number; validEmails: string[]; duplicates: number; invalid: number; preview: string[] };
export const parseLeads = (input: string, format: "csv" | "text"): ParsedLeads => {
  const csvRows = format === "csv" ? (parse(input, { relax_column_count: true, skip_empty_lines: true }) as unknown[][]).map((row) => row.map(String)) : null;
  const dataRows = csvRows && csvRows[0]?.some((value) => value.trim().toLowerCase() === "email") ? csvRows.slice(1) : csvRows;
  const values: string[] = dataRows ? dataRows.flat() : input.split(/[\s,;]+/);
  const emails = values.map((value) => value.trim().toLowerCase()).filter(Boolean);
  const unique = new Set<string>(); let duplicates = 0; let invalid = 0;
  for (const email of emails) { if (!emailPattern.test(email)) { invalid++; continue; } if (unique.has(email)) duplicates++; else unique.add(email); }
  return { totalRows: dataRows?.length ?? emails.length, validEmails: [...unique], duplicates, invalid, preview: [...unique].slice(0, 50) };
};
