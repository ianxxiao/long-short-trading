# MooMoo price dashboard

Small signed-in web UI: type a symbol, pull the latest quote from MooMoo / Futu OpenAPI.

The existing GitHub Pages explorer at the repo root is unchanged. This app lives in `dashboard/` and is published separately.

## How quotes are fetched

Official MooMoo documents three layers ([llms.txt](https://open.moomoo.com/llms.txt)):

| Layer | Endpoint | This dashboard |
| --- | --- | --- |
| **MCP** (primary) | `https://mcp.moomoo.com/mcp` | HTTP MCP client when `MOOMOO_ACCESS_TOKEN` is bound |
| **Cloud REST** | `https://webapi.moomoo.com` | AppKey-signed snapshot if MCP has no token |
| **OpenD** | local gateway WS `:33333` / TCP `:11111` | If host + WS key are bound |

MCP is OAuth 2.1 only (`quote:read`). It is built for AI clients (Cursor, Claude Code, Claude Desktop). **This Cursor cloud agent does not have MooMoo MCP installed**, so the agent cannot call those tools itself. The published app also cannot complete the interactive MCP OAuth popup; bind an access token in App Secrets instead.

MooMoo’s own guidance: use MCP in an AI client, REST when adding market data to an app. We still try MCP first from the app when a Bearer token is present, because that is the official hosted MCP.

Trade unlock (`unlock_trade`) is **not** required for market snapshots. OpenD cannot run on this cloud VM.

## Environment / secrets

Set these in Grok Build → Apps → App Secrets (https://cursor.com/dashboard/apps/security/secrets). Do not paste values into chat or into a `.env` on this VM.

| Name | Path | What it is |
| --- | --- | --- |
| `MOOMOO_ACCESS_TOKEN` | MCP (and REST Bearer) | OAuth access token from https://open.moomoo.com Dashboard / MCP consent |
| `MOOMOO_REFRESH_TOKEN` | optional | Refresh token for the same OAuth client |
| `MOOMOO_OAUTH_CLIENT_ID` | optional | OAuth client id if you refresh tokens |
| `MOOMOO_MCP_URL` | optional | Default `https://mcp.moomoo.com/mcp` |
| `MOOMOO_APP_KEY` | Cloud REST | AppKey ID |
| `MOOMOO_PRIVATE_KEY` | Cloud REST | PKCS#8 PEM whose public half is on the AppKey |
| `MOOMOO_SIGN_ALG` | Cloud REST | `ed25519` (default) or `rsa-sha256` |
| `OPEND_HOST` | OpenD | Hostname of a running OpenD |
| `OPEND_WS_PORT` | OpenD | Default `33333` |
| `OPEND_WS_KEY` | OpenD | WebSocket connection key |
| `OPEND_WS_SSL` | OpenD | `1` if TLS (required when OpenD is not localhost) |
| `OPEND_API_PORT` | documented only | TCP API port, default `11111` |

Selection: MCP if access token → Cloud REST if AppKey+key → OpenD if host+key → labeled sample data.

## Pull a quote

1. Open the published app (Grok Build sign-in; no app-specific login).
2. Enter `US.AAPL` or `AAPL, MSFT, 700`.
3. Click **Pull prices**.
4. Cards show last, change, OHLC, bid/ask, volume, and quote time.

Locally (sample mode unless you export the vars above):

```bash
cd dashboard
npm install
npm run dev
```
