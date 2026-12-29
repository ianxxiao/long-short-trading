import { createHash, createPrivateKey, randomBytes, sign } from "node:crypto";
import { apiBase, env } from "./config";
import type { Quote } from "./types";

export type CloudSnapshot = {
  code?: string;
  name?: string;
  last_price?: number;
  open_price?: number;
  high_price?: number;
  low_price?: number;
  prev_close_price?: number;
  volume?: number | null;
  turnover?: number;
  bid_price?: number;
  ask_price?: number;
  suspension?: boolean;
  update_time?: number;
};

type CloudResponse = {
  code?: number;
  message?: string;
  msg?: string;
  data?: { snapshot_list?: CloudSnapshot[] } | null;
  snapshot_list?: CloudSnapshot[];
  server_time_ms?: string | number;
};

let clockOffsetMs = 0;

function num(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value;
}

function formatUpdateTime(ms: unknown): string | null {
  if (typeof ms !== "number" || ms <= 0) return null;
  return new Date(ms).toISOString();
}

function changeFrom(last: number | null, prev: number | null) {
  if (last == null || prev == null || prev === 0) {
    return { change: null, changePercent: null };
  }
  const change = last - prev;
  return { change, changePercent: (change / prev) * 100 };
}

export function mapSnapshot(row: CloudSnapshot): Quote {
  const lastPrice = num(row.last_price);
  const prevClosePrice = num(row.prev_close_price);
  const { change, changePercent } = changeFrom(lastPrice, prevClosePrice);
  return {
    code: row.code ?? "",
    name: row.name || row.code || "",
    lastPrice,
    openPrice: num(row.open_price),
    highPrice: num(row.high_price),
    lowPrice: num(row.low_price),
    prevClosePrice,
    change,
    changePercent,
    volume: num(row.volume),
    turnover: num(row.turnover),
    bidPrice: num(row.bid_price),
    askPrice: num(row.ask_price),
    suspension: Boolean(row.suspension),
    updateTime: formatUpdateTime(row.update_time),
  };
}

function signAlg(): "ed25519" | "rsa-sha256" {
  const raw = env("MOOMOO_SIGN_ALG").toLowerCase();
  return raw === "rsa-sha256" || raw === "rsa" ? "rsa-sha256" : "ed25519";
}

function signingHeaders(method: string, path: string, query: string, body: string) {
  const timestamp = String(Date.now() + clockOffsetMs);
  const bodyPart = body
    ? createHash("sha256").update(body).digest("hex")
    : "";
  const signingString = `${timestamp}\n${method}\n${path}\n${query}\n${bodyPart}`;
  const key = createPrivateKey(env("MOOMOO_PRIVATE_KEY"));
  const alg = signAlg();
  const signature =
    alg === "rsa-sha256"
      ? sign("sha256", Buffer.from(signingString), key)
      : sign(null, Buffer.from(signingString), key);

  return {
    "X-Api-Key": env("MOOMOO_APP_KEY"),
    Authorization: signature.toString("base64"),
    "X-Timestamp": timestamp,
    "X-Nonce": randomBytes(16).toString("hex"),
  };
}

function authHeaders(method: string, path: string, query: string, body: string) {
  const token = env("MOOMOO_ACCESS_TOKEN");
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return signingHeaders(method, path, query, body);
}

async function moomooFetch(
  method: "GET" | "POST",
  path: string,
  query = "",
  body = "",
): Promise<CloudResponse> {
  const url = `${apiBase()}${path}${query ? `?${query}` : ""}`;
  const headers: Record<string, string> = {
    ...authHeaders(method, path, query, body),
    Accept: "application/json",
  };
  if (body) headers["Content-Type"] = "application/json";

  const response = await fetch(url, {
    method,
    headers,
    body: body || undefined,
    cache: "no-store",
  });
  const json = (await response.json()) as CloudResponse;
  return json;
}

async function syncClock(): Promise<void> {
  try {
    const response = await fetch(`${apiBase()}/api/v1.0/server-time`, {
      cache: "no-store",
    });
    const json = (await response.json()) as CloudResponse;
    const raw = json.server_time_ms ?? (json.data as { server_time_ms?: string | number } | undefined)?.server_time_ms;
    const serverMs = typeof raw === "string" ? Number(raw) : raw;
    if (typeof serverMs === "number" && Number.isFinite(serverMs)) {
      clockOffsetMs = serverMs - Date.now();
    }
  } catch {
    // Keep last offset; snapshot call will retry on -12006.
  }
}

function isAuthSkew(json: CloudResponse): boolean {
  return json.code === -12006;
}

function errorMessage(json: CloudResponse): string {
  return json.message || json.msg || `moomoo error ${json.code ?? "unknown"}`;
}

export async function fetchCloudQuotes(codes: string[]): Promise<Quote[]> {
  await syncClock();
  const path = "/api/v1.0/quote/snapshot";
  const body = JSON.stringify({ code_list: codes });

  let json = await moomooFetch("POST", path, "", body);
  if (isAuthSkew(json) && env("MOOMOO_APP_KEY")) {
    await syncClock();
    json = await moomooFetch("POST", path, "", body);
  }

  if (typeof json.code === "number" && json.code !== 0) {
    throw new Error(errorMessage(json));
  }

  const list =
    json.data?.snapshot_list ?? json.snapshot_list ?? [];
  const byCode = new Map(list.map((row) => [row.code, mapSnapshot(row)]));
  return codes.map((code) => byCode.get(code) ?? {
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
  });
}
