import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { mcpUrl } from "./config";
import { mapSnapshot, type CloudSnapshot } from "./cloud";
import { refreshedAccessToken } from "./oauth";
import type { Quote } from "./types";

const SNAPSHOT_NAMES = [
  "quote_snapshot",
  "quote_market_snapshot",
  "get_market_snapshot",
  "quote_get_security_snapshot",
];

function emptyQuote(code: string): Quote {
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

function pickSnapshotTool(names: string[]): string | undefined {
  const lower = names.map((name) => name.toLowerCase());
  for (const candidate of SNAPSHOT_NAMES) {
    const hit = names.find((name) => name.toLowerCase() === candidate);
    if (hit) return hit;
  }
  const snapshot = names.find((name, i) => {
    const n = lower[i];
    return n.includes("snapshot") && !n.includes("historical");
  });
  return snapshot;
}

function parseToolResult(result: unknown): CloudSnapshot[] {
  const payload = result as {
    structuredContent?: unknown;
    content?: Array<{ type?: string; text?: string }>;
  };

  const fromStructured = extractSnapshots(payload.structuredContent);
  if (fromStructured) return fromStructured;

  for (const part of payload.content ?? []) {
    if (part.type !== "text" || !part.text) continue;
    try {
      const parsed = JSON.parse(part.text) as unknown;
      const list = extractSnapshots(parsed);
      if (list) return list;
    } catch {
      // Not JSON; skip.
    }
  }
  return [];
}

function extractSnapshots(value: unknown): CloudSnapshot[] | null {
  if (!value || typeof value !== "object") return null;
  const obj = value as Record<string, unknown>;
  if (Array.isArray(obj.snapshot_list)) return obj.snapshot_list as CloudSnapshot[];
  const data = obj.data;
  if (data && typeof data === "object") {
    const list = (data as { snapshot_list?: CloudSnapshot[] }).snapshot_list;
    if (Array.isArray(list)) return list;
  }
  if (Array.isArray(obj.quotes)) return obj.quotes as CloudSnapshot[];
  if (Array.isArray(value)) return value as CloudSnapshot[];
  return null;
}

export async function fetchMcpQuotes(codes: string[]): Promise<Quote[]> {
  const token = await refreshedAccessToken();
  if (!token) {
    throw new Error("MOOMOO_ACCESS_TOKEN is not set; official MCP requires OAuth Bearer.");
  }

  const transport = new StreamableHTTPClientTransport(new URL(mcpUrl()), {
    requestInit: {
      headers: { Authorization: `Bearer ${token}` },
    },
  });
  const client = new Client({
    name: "moomoo-price-dashboard",
    version: "0.1.0",
  });

  try {
    await client.connect(transport);
    const listed = await client.listTools();
    const toolName = pickSnapshotTool(listed.tools.map((tool) => tool.name));
    if (!toolName) {
      throw new Error(
        "MooMoo MCP connected but no market-snapshot tool was advertised.",
      );
    }

    const result = await client.callTool({
      name: toolName,
      arguments: { code_list: codes },
    });
    if (result.isError) {
      const parts = Array.isArray(result.content) ? result.content : [];
      const text = parts
        .map((part) =>
          part && typeof part === "object" && "text" in part
            ? String((part as { text?: string }).text ?? "")
            : "",
        )
        .filter(Boolean)
        .join(" ");
      throw new Error(text || "MooMoo MCP snapshot tool returned an error");
    }

    const rows = parseToolResult(result);
    const byCode = new Map(rows.map((row) => [row.code, mapSnapshot(row)]));
    return codes.map((code) => byCode.get(code) ?? emptyQuote(code));
  } finally {
    await client.close().catch(() => undefined);
  }
}
