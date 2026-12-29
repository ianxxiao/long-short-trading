import { apiBase, env } from "./config";

/**
 * Refresh a short-lived MCP/REST access token when a refresh token is bound.
 * Tokens themselves never go to the browser.
 */
export async function refreshedAccessToken(): Promise<string> {
  const access = env("MOOMOO_ACCESS_TOKEN");
  const refresh = env("MOOMOO_REFRESH_TOKEN");
  const clientId = env("MOOMOO_OAUTH_CLIENT_ID");
  if (!refresh || !clientId) return access;

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refresh,
    client_id: clientId,
  });
  const response = await fetch(`${apiBase()}/oauth2/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  const json = (await response.json()) as { access_token?: string; error?: string };
  if (!response.ok || !json.access_token) {
    return access;
  }
  return json.access_token;
}
