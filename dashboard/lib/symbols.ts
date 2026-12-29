const MARKET_PREFIX =
  /^(US|HK|SH|SZ|SG|JP|AU|CA|MY|CN|CC)\.[A-Z0-9][A-Z0-9.\-]{0,31}$/;

const BARE_TICKER = /^[A-Z][A-Z0-9.\-]{0,15}$/;

const MAX_SYMBOLS = 12;

export function parseSymbols(raw: string | string[]): string[] {
  const parts = Array.isArray(raw)
    ? raw
    : raw.split(/[\s,;]+/).filter(Boolean);

  const seen = new Set<string>();
  const codes: string[] = [];

  for (const part of parts) {
    const code = normalizeSymbol(part);
    if (!code || seen.has(code)) continue;
    seen.add(code);
    codes.push(code);
    if (codes.length >= MAX_SYMBOLS) break;
  }

  return codes;
}

export function normalizeSymbol(input: string): string | null {
  const trimmed = input.trim().toUpperCase();
  if (!trimmed) return null;

  if (MARKET_PREFIX.test(trimmed)) return trimmed;

  // HK numeric tickers: 700 / 00700 → HK.00700
  if (/^\d{1,5}$/.test(trimmed)) {
    return `HK.${trimmed.padStart(5, "0")}`;
  }

  if (BARE_TICKER.test(trimmed)) return `US.${trimmed}`;

  return null;
}

export const MAX_QUOTE_SYMBOLS = MAX_SYMBOLS;
