# long-short-trading

## MooMoo price dashboard

A small signed-in web app in [`dashboard/`](dashboard/README.md) pulls latest quotes through MooMoo OpenAPI:

1. Official MCP at `https://mcp.moomoo.com/mcp` when an OAuth token is bound
2. Cloud REST (`https://webapi.moomoo.com`) with AppKey signing
3. OpenD gateway WebSocket, if you run OpenD yourself

See [dashboard/README.md](dashboard/README.md) for env vars and how to pull a quote.

## Stock price explorer (GitHub Pages)

Static single-page explorer (unchanged):

https://ianxxiao.github.io/long-short-trading/
