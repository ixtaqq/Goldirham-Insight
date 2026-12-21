/** Light-on-transparent logos that need a dark tile, on the site and on share images. */
export const DARK_MARK_SYMBOLS: ReadonlySet<string> = new Set([
  "CEG", "AMZN", "QQQ", "SMH", "AXIA3.SA", "ANET", "MRVL", "IBM", "CDNS", "ABBV", "CAT", "UNH", "ARKQ", "ARKK", "V",
]);

export function isDarkMark(symbol: string): boolean {
  return DARK_MARK_SYMBOLS.has(symbol);
}
