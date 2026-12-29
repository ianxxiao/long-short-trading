import type { Quote } from "./types";

const SAMPLE: Record<string, Omit<Quote, "code">> = {
  "US.AAPL": {
    name: "Apple",
    lastPrice: 273.14,
    openPrice: 271.05,
    highPrice: 274.8,
    lowPrice: 270.42,
    prevClosePrice: 271.9,
    change: 1.24,
    changePercent: 0.456,
    volume: 42811500,
    turnover: 11680000000,
    bidPrice: 273.1,
    askPrice: 273.16,
    suspension: false,
    updateTime: "2026-12-26 16:00:00",
  },
  "US.MSFT": {
    name: "Microsoft",
    lastPrice: 428.55,
    openPrice: 426.1,
    highPrice: 430.22,
    lowPrice: 425.4,
    prevClosePrice: 427.8,
    change: 0.75,
    changePercent: 0.175,
    volume: 18440200,
    turnover: 7900000000,
    bidPrice: 428.5,
    askPrice: 428.58,
    suspension: false,
    updateTime: "2026-12-26 16:00:00",
  },
  "HK.00700": {
    name: "Tencent",
    lastPrice: 384.2,
    openPrice: 381.0,
    highPrice: 386.4,
    lowPrice: 379.8,
    prevClosePrice: 382.6,
    change: 1.6,
    changePercent: 0.418,
    volume: 15200300,
    turnover: 5830000000,
    bidPrice: 384.0,
    askPrice: 384.2,
    suspension: false,
    updateTime: "2026-12-27 16:00:00",
  },
};

function placeholder(code: string): Quote {
  return {
    code,
    name: code,
    lastPrice: null,
    openPrice: null,
    highPrice: null,
    lowPrice: null,
    prevClosePrice: null,
    change: null,
    changePercent: null,
    volume: null,
    turnover: null,
    bidPrice: null,
    askPrice: null,
    suspension: false,
    updateTime: null,
  };
}

export function sampleQuotes(codes: string[]): Quote[] {
  return codes.map((code) => {
    const row = SAMPLE[code];
    if (row) return { code, ...row };
    return placeholder(code);
  });
}
