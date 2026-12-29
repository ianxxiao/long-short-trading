import { requireIdentity } from "../../../cursor/identity";
import { pullQuotes } from "@/lib/quotes";
import { rateLimit } from "@/lib/rate-limit";
import { parseSymbols } from "@/lib/symbols";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  if (!rateLimit(identity.sub)) {
    return Response.json(
      { error: "Too many quote pulls. Wait 30 seconds." },
      { status: 429, headers: { "cache-control": "private, no-store" } },
    );
  }

  let body: { symbols?: unknown } = {};
  try {
    body = (await request.json()) as { symbols?: unknown };
  } catch {
    return Response.json(
      { error: "Send JSON with a symbols string or array." },
      { status: 400, headers: { "cache-control": "private, no-store" } },
    );
  }

  const raw = body.symbols;
  if (typeof raw !== "string" && !Array.isArray(raw)) {
    return Response.json(
      { error: "symbols must be a string or array of strings." },
      { status: 400, headers: { "cache-control": "private, no-store" } },
    );
  }

  const codes = parseSymbols(
    Array.isArray(raw) ? raw.map(String) : raw,
  );
  if (codes.length === 0) {
    return Response.json(
      { error: "No valid symbols. Try US.AAPL or HK.00700." },
      { status: 400, headers: { "cache-control": "private, no-store" } },
    );
  }

  const result = await pullQuotes(codes);
  return Response.json(result, {
    headers: { "cache-control": "private, no-store" },
  });
}
