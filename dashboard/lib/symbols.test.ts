import { normalizeSymbol, parseSymbols } from "./symbols";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

assert(normalizeSymbol("aapl") === "US.AAPL", "bare US ticker");
assert(normalizeSymbol("700") === "HK.00700", "HK numeric pad");
assert(normalizeSymbol("HK.00700") === "HK.00700", "prefixed HK");
assert(parseSymbols("AAPL, MSFT, 700").join(",") === "US.AAPL,US.MSFT,HK.00700", "list parse");
assert(parseSymbols("???, ###").length === 0, "reject junk");
console.log("symbols tests ok");
