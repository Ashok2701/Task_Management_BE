'use strict';

// Links and nested filters are for the app, not for a spreadsheet
const LEFT_OUT = new Set(['drilldown', 'task_filter']);

/** `columns` gives the header when there are no rows. */
function toCsv(rows, columns = []) {
  const cols = rows.length ? Object.keys(rows[0]).filter((c) => !LEFT_OUT.has(c)) : columns;
  const esc = (v) => {
    if (v == null) return '';
    let s = v instanceof Date ? v.toISOString() : typeof v === 'object' ? JSON.stringify(v) : String(v);
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; // CSV/formula injection guard
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
}

function sendCsv(res, rows, name, columns) {
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${name}-${new Date().toISOString().slice(0, 10)}.csv"`);
  return res.send(toCsv(rows, columns));
}

module.exports = { toCsv, sendCsv };
