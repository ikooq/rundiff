/** UI sort. Source order is the comparison order until the user chooses another mode. */

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function compareName(a, b) {
  return String(a?.name ?? "").localeCompare(String(b?.name ?? ""), "en", {
    numeric: true,
    sensitivity: "base",
  });
}

function compareStatus(a, b) {
  return Number(Boolean(a?.statusChanged)) - Number(Boolean(b?.statusChanged));
}

function metricKey(mode) {
  if (mode === "delta") return "deltaMs";
  if (mode === "baseline") return "baselineDurationMs";
  if (mode === "candidate") return "candidateDurationMs";
  return null;
}

function compareRows(a, b, mode, direction) {
  const key = metricKey(mode);
  if (key) {
    const av = isFiniteNumber(a?.[key]) ? a[key] : null;
    const bv = isFiniteNumber(b?.[key]) ? b[key] : null;
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    const cmp = av - bv;
    return direction === "desc" ? -cmp : cmp;
  }
  const cmp = mode === "name" ? compareName(a, b) : mode === "status" ? compareStatus(a, b) : 0;
  return direction === "desc" ? -cmp : cmp;
}

export function defaultDirection(mode) {
  if (mode === "name" || mode === "source") return "asc";
  return "desc";
}

export function directionText(mode, direction) {
  const desc = direction === "desc";
  if (mode === "name") return desc ? "Z to A" : "A to Z";
  if (mode === "status") return desc ? "Changed first" : "Unchanged first";
  return desc ? "Largest first" : "Smallest first";
}

export function sortRows(rows, mode, direction) {
  const source = Array.isArray(rows) ? rows : [];
  const indexed = source.map((row, index) => ({ row, index }));
  if (!mode || mode === "source") return indexed.map((item) => item.row);
  const dir = direction === "desc" ? "desc" : "asc";
  indexed.sort((a, b) => {
    const cmp = compareRows(a.row, b.row, mode, dir);
    if (cmp !== 0) return cmp;
    return a.index - b.index;
  });
  return indexed.map((item) => item.row);
}
