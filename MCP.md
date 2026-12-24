# Signal Studio MCP

Run node scripts/test-mcp.mjs with Node 22.13+. The private ChatGPT deployment uses src/mcp.mjs with a separate authenticated Worker. It runs a snapshot. Redeploy the Worker after changing these modules.

Optional self-hosting: set SIGNAL_PUBLIC_MCP=1 before starting the server to expose POST /mcp over HTTPS. This enables unauthenticated computation on supplied inputs only. Leave unset for private-only use. No account data, tokens, billing, social API calls or publishing.

Tools: review_draft, prepare_post, analyze_posts, forecast_post. Provide post metrics explicitly. Omit missing counts and treat forecasts as estimates.
