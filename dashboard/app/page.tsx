"use client";

import { FormEvent, useEffect, useState } from "react";
import type { BackendStatus, Quote, QuoteResult } from "@/lib/types";

const DEFAULT_SYMBOLS = "US.AAPL, US.MSFT, HK.00700";

function formatPrice(value: number | null): string {
  if (value == null) return "—";
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
}

function formatVolume(value: number | null): string {
  if (value == null) return "—";
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString();
}

function formatWhen(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-CA", { timeZone: "America/Toronto" });
}

function sourceLabel(source: QuoteResult["source"] | BackendStatus["preferred"]) {
  if (source === "mcp") return "MooMoo MCP";
  if (source === "cloud") return "MooMoo Cloud REST";
  if (source === "opend") return "OpenD gateway";
  return "sample data";
}

export default function Page() {
  const [symbols, setSymbols] = useState(DEFAULT_SYMBOLS);
  const [status, setStatus] = useState<BackendStatus | null>(null);
  const [result, setResult] = useState<QuoteResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/status", { cache: "no-store" })
      .then((response) => response.json())
      .then((payload: BackendStatus) => setStatus(payload))
      .catch(() => setStatus(null));
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ symbols }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "Could not pull quotes");
        setResult(null);
        return;
      }
      setResult(payload as QuoteResult);
    } catch {
      setError("Network error while pulling quotes");
    } finally {
      setBusy(false);
    }
  }

  const live = status && !status.sampleFallback;
  const badgeSource = result?.source ?? status?.preferred ?? "sample";

  return (
    <main className="wrap">
      <div className="top">
        <div>
          <h1>MooMoo price pull</h1>
          <p className="lede">
            Enter one or more symbols and pull the latest quote. Official
            MooMoo MCP is tried first when an OAuth token is bound; otherwise
            Cloud REST, then OpenD, then labeled sample quotes.
          </p>
        </div>
        <div className="badge">
          <span className={`dot ${live ? "live" : "sample"}`} />
          <span>
            Source: <b>{sourceLabel(badgeSource)}</b>
          </span>
        </div>
      </div>

      <form className="panel" onSubmit={onSubmit}>
        <label htmlFor="symbols">Symbols</label>
        <div className="row">
          <input
            id="symbols"
            type="text"
            value={symbols}
            onChange={(event) => setSymbols(event.target.value)}
            placeholder="US.AAPL, HK.00700"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" disabled={busy}>
            {busy ? "Pulling…" : "Pull prices"}
          </button>
        </div>
        <p className="hint">
          Use <code>US.AAPL</code> or a bare ticker like <code>AAPL</code>{" "}
          (US). Hong Kong numbers such as <code>700</code> become{" "}
          <code>HK.00700</code>. Up to 12 symbols, comma or space separated.
        </p>
      </form>

      {error ? <p className="error">{error}</p> : null}
      {result?.warning ? <p className="warn">{result.warning}</p> : null}

      {result ? (
        <>
          <div className="grid">
            {result.quotes.map((quote) => (
              <QuoteCard key={quote.code} quote={quote} />
            ))}
          </div>
          <p className="stamp">
            Last pulled {formatWhen(result.pulledAt)} (America/Toronto)
            {result.source === "sample" ? " · sample, not a live quote" : ""}
          </p>
        </>
      ) : (
        <p className="empty">No quotes yet. Enter symbols and pull.</p>
      )}

      <section className="docs">
        <h2>How this talks to MooMoo</h2>
        <p>
          Official MCP lives at <code>https://mcp.moomoo.com/mcp</code> and is
          OAuth-only (scope <code>quote:read</code>). It is built for AI
          clients (Cursor, Claude), not for this cloud agent — MooMoo MCP is
          not installed here. The published app calls that same MCP endpoint
          as an HTTP client when you bind <code>MOOMOO_ACCESS_TOKEN</code>.
          Without a token it uses Cloud REST (AppKey) or OpenD. OpenD cannot
          run on this VM. Trade unlock is not required for snapshots.
        </p>
      </section>
    </main>
  );
}

function QuoteCard({ quote }: { quote: Quote }) {
  const direction =
    quote.change == null ? "" : quote.change >= 0 ? "up" : "down";
  const sign = quote.change != null && quote.change > 0 ? "+" : "";

  return (
    <article className="card">
      <header>
        <div>
          <div className="code">{quote.code}</div>
          <div className="name">{quote.name}</div>
        </div>
        {quote.suspension ? <span className="badge">Suspended</span> : null}
      </header>
      <div className="price">{formatPrice(quote.lastPrice)}</div>
      <div className={`chg ${direction}`}>
        {quote.change == null
          ? "—"
          : `${sign}${formatPrice(quote.change)} (${sign}${formatPrice(quote.changePercent)}%)`}
      </div>
      <div className="meta">
        <div>
          Open <b>{formatPrice(quote.openPrice)}</b>
        </div>
        <div>
          Prev close <b>{formatPrice(quote.prevClosePrice)}</b>
        </div>
        <div>
          High <b>{formatPrice(quote.highPrice)}</b>
        </div>
        <div>
          Low <b>{formatPrice(quote.lowPrice)}</b>
        </div>
        <div>
          Bid / ask{" "}
          <b>
            {formatPrice(quote.bidPrice)} / {formatPrice(quote.askPrice)}
          </b>
        </div>
        <div>
          Volume <b>{formatVolume(quote.volume)}</b>
        </div>
        <div>
          Quote time <b>{formatWhen(quote.updateTime)}</b>
        </div>
      </div>
    </article>
  );
}
