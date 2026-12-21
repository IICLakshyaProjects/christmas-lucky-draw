export type Participant = {
  id: string; // internal unique id
  name: string;
  employeeId: string;
  businessUnit: string;
};

export type DrawRecord = {
  round: number;
  at: string; // ISO timestamp
  poolSize: number;
  winners: Participant[];
};

let counter = 0;
export const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

/** Split one CSV/TSV line, honouring double-quoted fields. */
function splitLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === delim) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const NAME_KEYS = ["name", "fullname", "participant", "participantname", "employeename", "clientname"];
const ID_KEYS = ["employeeid", "empid", "empno", "employeeno", "employeenumber", "id", "empcode", "employeecode", "staffid"];
const BU_KEYS = ["businessunit", "bu", "unit", "department", "dept", "division", "branch"];

/**
 * Parse CSV text, or rows pasted straight from Excel / Google Sheets (tab-separated).
 * Accepts a header row (Name, Employee ID, Business Unit — common variants recognised).
 * Without a header, columns are read in that order.
 */
export function parseParticipants(text: string): { rows: Participant[]; skipped: number } {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
  if (!lines.length) return { rows: [], skipped: 0 };

  const delim = lines[0].includes("\t") ? "\t" : lines[0].includes(";") && !lines[0].includes(",") ? ";" : ",";
  const first = splitLine(lines[0], delim).map(norm);

  let iName = first.findIndex((h) => NAME_KEYS.includes(h));
  let iId = first.findIndex((h) => ID_KEYS.includes(h));
  let iBu = first.findIndex((h) => BU_KEYS.includes(h));
  // Treat the first row as a header only if it has a recognised Name column or 2+ recognised columns.
  const hasHeader = iName !== -1 || [iId, iBu].filter((i) => i !== -1).length >= 2;
  if (!hasHeader) { iName = 0; iId = 1; iBu = 2; }
  if (hasHeader && iName === -1) iName = [0, 1, 2].find((i) => i !== iId && i !== iBu) ?? 0;

  const rows: Participant[] = [];
  let skipped = 0;
  for (const line of hasHeader ? lines.slice(1) : lines) {
    const cells = splitLine(line, delim);
    const name = cells[iName] ?? "";
    if (!name) { skipped++; continue; }
    rows.push({
      id: newId(),
      name,
      employeeId: iId >= 0 ? cells[iId] ?? "" : "",
      businessUnit: iBu >= 0 ? cells[iBu] ?? "" : "",
    });
  }
  return { rows, skipped };
}

/** Normalised business unit for the one-winner-per-unit rule; null when blank. */
export const buKey = (p: Participant): string | null => p.businessUnit.trim().toLowerCase() || null;

/** Number of winners that can still be drawn together when each must be from a different unit. */
export const distinctBuSlots = (ps: Participant[]) => {
  const units = new Set<string>();
  let blank = 0;
  for (const p of ps) { const k = buKey(p); if (k) units.add(k); else blank++; }
  return units.size + blank;
};

/** Key used to detect duplicates: Employee ID if present, otherwise the name. */
export const dupKey = (p: Participant) =>
  p.employeeId ? `id:${p.employeeId.toLowerCase()}` : `nm:${p.name.toLowerCase()}`;

export function toCsv(records: DrawRecord[]): string {
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const lines = ["Round,Drawn At,Pool Size,Name,Employee ID,Business Unit"];
  for (const r of records)
    for (const w of r.winners)
      lines.push([String(r.round), new Date(r.at).toLocaleString(), String(r.poolSize), w.name, w.employeeId, w.businessUnit].map(esc).join(","));
  return lines.join("\n");
}
