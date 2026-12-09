export interface ImportUser { name: string; email: string; role: string; status: string }
export function parseUserCsv(text: string): ImportUser[] {
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false, closed = false;
  text = text.replace(/^\uFEFF/, '');
  const pushCell = () => { row.push(cell.trim()); cell = ''; closed = false; };
  const pushRow = () => { pushCell(); if (row.some(Boolean)) rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i+1] === '"') { cell += '"'; i++; } else { quoted = false; closed = true; } } else cell += c; continue; }
    if (c === ',') pushCell();
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i+1] === '\n') i++; pushRow(); }
    else if (c === '"' && !cell.trim() && !closed) { cell = ''; quoted = true; }
    else if (c === '"' || (closed && !/\s/.test(c))) throw new Error('Invalid CSV quoting');
    else if (!closed) cell += c;
  }
  if (quoted) throw new Error('Unclosed CSV quote');
  if (cell || row.length || closed) pushRow();
  const headers = (rows.shift() || []).map(x => x.toLowerCase().replace(/[ _-]/g,''));
  const name = headers.findIndex(x => x === 'name' || x === 'fullname');
  const email = headers.indexOf('email'), role = headers.indexOf('role'), status = headers.indexOf('status');
  if (name < 0 || email < 0) throw new Error('CSV must have Name and Email headers');
  return rows.map((r, i) => {
    if (r.length !== headers.length) throw new Error(`CSV row ${i+2} has the wrong number of columns`);
    return {name:r[name],email:r[email],role:r[role] || 'student',status:r[status] || 'active'};
  });
}
export function parseUserPdfLines(lines: string[]): ImportUser[] {
  return lines.flatMap(line => {
    const match = line.match(/[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}/);
    if (!match || match.index === undefined) return [];
    const name = line.slice(0, match.index).replace(/^\d+[\s.)-]+/, '').trim();
    const tail = line.slice(match.index+match[0].length);
    const role = tail.match(/\b(super[ -]?admin|admin|teacher|student)\b/i)?.[0] || 'student';
    const status = tail.match(/\b(active|inactive|suspended|pending)\b/i)?.[0] || 'active';
    return [{ name, email: match[0], role, status }];
  });
}
export function validateImportRows(rows: ImportUser[]) {
  if (!rows.length || rows.length > 200) throw new Error('Select a file containing 1–200 users');
  for (const [i,r] of rows.entries()) {
    if (!r.name.trim() || r.name.length > 100 || r.email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email) || !['student','teacher'].includes(r.role.toLowerCase()) || !['active','inactive','suspended'].includes(r.status.toLowerCase())) throw new Error(`Row ${i+1}: invalid name, email, role or status. Only Student and Teacher are allowed.`);
  }
}
export function csvCell(value: unknown): string {
  let text = String(value ?? '');
  if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
