import {
  cloudConfigured,
  mcpConfigured,
  opendConfigured,
  preferredSource,
} from "./config";
import { fetchCloudQuotes } from "./cloud";
import { fetchMcpQuotes } from "./mcp";
import { fetchOpenDQuotes } from "./opend";
import { sampleQuotes } from "./sample";
import type { BackendStatus, Quote, QuoteResult, QuoteSource } from "./types";

export function backendStatus(): BackendStatus {
  const mcp = mcpConfigured();
  const cloud = cloudConfigured();
  const opend = opendConfigured();
  return {
    mcpConfigured: mcp,
    mcpUsableHere: mcp,
    cloudConfigured: cloud,
    opendConfigured: opend,
    opendHostSet: Boolean(process.env.OPEND_HOST?.trim()),
    sampleFallback: !mcp && !cloud && !opend,
    preferred: preferredSource(),
  };
}

export async function pullQuotes(codes: string[]): Promise<QuoteResult> {
  const preferred = preferredSource();
  if (preferred === "sample") {
    return {
      source: "sample",
      pulledAt: new Date().toISOString(),
      quotes: sampleQuotes(codes),
      warning:
        "No MooMoo credentials are bound yet. Showing labeled sample quotes. Bind MOOMOO_ACCESS_TOKEN for official MCP (https://mcp.moomoo.com/mcp), or MOOMOO_APP_KEY + MOOMOO_PRIVATE_KEY for Cloud REST, or OPEND_HOST + OPEND_WS_KEY for OpenD.",
    };
  }

  const chain: QuoteSource[] = [];
  if (mcpConfigured()) chain.push("mcp");
  if (cloudConfigured()) chain.push("cloud");
  if (opendConfigured()) chain.push("opend");

  const errors: string[] = [];
  for (const source of chain) {
    try {
      const quotes = await fetchFrom(source, codes);
      return {
        source,
        pulledAt: new Date().toISOString(),
        quotes,
        warning: errors.length
          ? `${errors.join("; ")}; used ${label(source)} instead.`
          : undefined,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : `${source} failed`;
      errors.push(`${label(source)}: ${message}`);
    }
  }

  return {
    source: "sample",
    pulledAt: new Date().toISOString(),
    quotes: sampleQuotes(codes),
    warning: `Live pull failed (${errors.join("; ") || "unknown"}). Showing labeled sample quotes.`,
  };
}

function label(source: QuoteSource): string {
  if (source === "mcp") return "MooMoo MCP";
  if (source === "cloud") return "Cloud REST";
  if (source === "opend") return "OpenD";
  return "sample";
}

function fetchFrom(source: QuoteSource, codes: string[]): Promise<Quote[]> {
  if (source === "mcp") return fetchMcpQuotes(codes);
  if (source === "cloud") return fetchCloudQuotes(codes);
  if (source === "opend") return fetchOpenDQuotes(codes);
  return Promise.resolve(sampleQuotes(codes));
}
