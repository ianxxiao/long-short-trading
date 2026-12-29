export type QuoteSource = "mcp" | "cloud" | "opend" | "sample";

export type Quote = {
  code: string;
  name: string;
  lastPrice: number | null;
  openPrice: number | null;
  highPrice: number | null;
  lowPrice: number | null;
  prevClosePrice: number | null;
  change: number | null;
  changePercent: number | null;
  volume: number | null;
  turnover: number | null;
  bidPrice: number | null;
  askPrice: number | null;
  suspension: boolean;
  updateTime: string | null;
};

export type QuoteResult = {
  source: QuoteSource;
  pulledAt: string;
  quotes: Quote[];
  warning?: string;
};

export type BackendStatus = {
  mcpConfigured: boolean;
  mcpUsableHere: boolean;
  cloudConfigured: boolean;
  opendConfigured: boolean;
  opendHostSet: boolean;
  sampleFallback: boolean;
  preferred: QuoteSource;
};
