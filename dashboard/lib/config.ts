import type { QuoteSource } from "./types";

export function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

/** Official hosted MCP needs an OAuth Bearer token (same tokens as REST). */
export function mcpConfigured(): boolean {
  return Boolean(env("MOOMOO_ACCESS_TOKEN"));
}

/** AppKey signing is Cloud REST only — MCP is OAuth Bearer, not AppKey. */
export function cloudConfigured(): boolean {
  return Boolean(env("MOOMOO_APP_KEY") && env("MOOMOO_PRIVATE_KEY"));
}

export function opendConfigured(): boolean {
  return Boolean(env("OPEND_HOST") && env("OPEND_WS_KEY"));
}

export function preferredSource(): QuoteSource {
  if (mcpConfigured()) return "mcp";
  if (cloudConfigured()) return "cloud";
  if (opendConfigured()) return "opend";
  return "sample";
}

export function apiBase(): string {
  return env("MOOMOO_API_BASE") || "https://webapi.moomoo.com";
}

export function mcpUrl(): string {
  return env("MOOMOO_MCP_URL") || "https://mcp.moomoo.com/mcp";
}
