import { requireIdentity } from "../../../cursor/identity";
import { backendStatus } from "@/lib/quotes";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  return Response.json(backendStatus(), {
    headers: { "cache-control": "private, no-store" },
  });
}
