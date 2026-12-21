// Kept apart from lib/compare.ts, which imports the catalog and its articles, so client components can link to a comparison.
export const MAX_COMPARISON_ASSETS = 3;

function symbolsQuery(symbols: readonly string[]) {
  const query = new URLSearchParams();
  for (const symbol of symbols) query.append("symbols", symbol);
  return query.toString();
}

export function comparisonHref(symbols: readonly string[]) {
  const query = symbolsQuery(symbols);
  return query ? `/compare?${query}` : "/compare";
}

export function comparisonExportHref(symbols: readonly string[], format: "csv" | "json") {
  return `/compare/export?${symbolsQuery(symbols)}&format=${format}`;
}

export function comparisonPreviewHref(symbols: readonly string[]) {
  return `/compare/preview?${symbolsQuery(symbols)}`;
}
