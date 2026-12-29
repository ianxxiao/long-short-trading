import { env } from "./config";
import type { Quote } from "./types";

const MARKET: Record<string, number> = {
  HK: 1,
  US: 11,
  SH: 21,
  SZ: 22,
  SG: 31,
  JP: 41,
  AU: 51,
  MY: 61,
  CA: 71,
  CN: 21,
};

type SnapshotBasic = {
  security?: { market?: number; code?: string };
  name?: string;
  isSuspend?: boolean;
  updateTime?: string;
  highPrice?: number;
  openPrice?: number;
  lowPrice?: number;
  lastClosePrice?: number;
  curPrice?: number;
  volume?: number | string;
  turnover?: number;
};

type SnapshotRow = {
  basic?: SnapshotBasic;
};

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function changeFrom(last: number | null, prev: number | null) {
  if (last == null || prev == null || prev === 0) {
    return { change: null, changePercent: null };
  }
  const change = last - prev;
  return { change, changePercent: (change / prev) * 100 };
}

function marketCode(market?: number, code?: string): string {
  if (!code) return "";
  const prefix =
    Object.entries(MARKET).find(([, id]) => id === market)?.[0] ?? "US";
  return `${prefix}.${code}`;
}

function mapRow(row: SnapshotRow): Quote {
  const basic = row.basic ?? {};
  const lastPrice = num(basic.curPrice);
  const prevClosePrice = num(basic.lastClosePrice);
  const { change, changePercent } = changeFrom(lastPrice, prevClosePrice);
  return {
    code: marketCode(basic.security?.market, basic.security?.code),
    name: basic.name || basic.security?.code || "",
    lastPrice,
    openPrice: num(basic.openPrice),
    highPrice: num(basic.highPrice),
    lowPrice: num(basic.lowPrice),
    prevClosePrice,
    change,
    changePercent,
    volume: num(basic.volume),
    turnover: num(basic.turnover),
    bidPrice: null,
    askPrice: null,
    suspension: Boolean(basic.isSuspend),
    updateTime: basic.updateTime || null,
  };
}

function toSecurityList(codes: string[]) {
  return codes.map((full) => {
    const [market, ...rest] = full.split(".");
    return {
      market: MARKET[market] ?? MARKET.US,
      code: rest.join("."),
    };
  });
}

export async function fetchOpenDQuotes(codes: string[]): Promise<Quote[]> {
  const host = env("OPEND_HOST");
  const key = env("OPEND_WS_KEY");
  if (!host || !key) {
    throw new Error("OpenD is not configured (OPEND_HOST and OPEND_WS_KEY).");
  }

  const port = Number(env("OPEND_WS_PORT") || "33333");
  const ssl = env("OPEND_WS_SSL") === "1" || env("OPEND_WS_SSL").toLowerCase() === "true";

  const mod = (await import("moomoo-api")) as {
    default?: new () => OpenDSocket;
  };
  const Socket = mod.default;
  if (!Socket) {
    throw new Error("moomoo-api WebSocket client is unavailable.");
  }

  const websocket = new Socket();
  const login = waitForLogin(websocket, 8000);
  websocket.start(host, port, ssl, key);
  try {
    await login;
    const req = { c2s: { securityList: toSecurityList(codes) } };
    const res = (await withTimeout(
      websocket.GetSecuritySnapshot(req),
      8000,
      "OpenD snapshot timed out",
    )) as {
      retType?: number;
      retMsg?: string;
      s2c?: { snapshotList?: SnapshotRow[] };
    };
    if (res.retType !== 0) {
      throw new Error(res.retMsg || "OpenD snapshot failed");
    }
    const list = res.s2c?.snapshotList ?? [];
    const byCode = new Map(
      list.map((row) => {
        const mapped = mapRow(row);
        return [mapped.code, mapped] as const;
      }),
    );
    return codes.map(
      (code) =>
        byCode.get(code) ?? {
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
        },
    );
  } finally {
    try {
      websocket.stop();
    } catch {
      // Ignore close errors after a failed handshake.
    }
  }
}

type OpenDSocket = {
  onlogin: ((ok: boolean, msg: string) => void) | null;
  start: (ip: string, port: number, ssl: boolean, key: string) => void;
  stop: () => void;
  GetSecuritySnapshot: (req: unknown) => Promise<unknown>;
};

function waitForLogin(socket: OpenDSocket, ms: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("OpenD WebSocket login timed out"));
    }, ms);
    socket.onlogin = (ok, msg) => {
      clearTimeout(timer);
      if (ok) resolve();
      else reject(new Error(msg || "OpenD login failed"));
    };
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
