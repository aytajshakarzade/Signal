# Signal Studio MCP

Use https://signalstudio.social/mcp over Streamable HTTP. Four local tools accept supplied data. signal_account and import_instagram require a user grant. Import consumes a profile request and saves public posts in the active workspace. No private Instagram insights.

Static public OAuth client signal-chatgpt, S256, no client secret. Configure SIGNAL_CHATGPT_CALLBACK to the exact ChatGPT management callback if different from the stable URI. Resource https://signalstudio.social/mcp. Scopes signal.account instagram.import. Reconnect after seven days. Revoke at https://signalstudio.social/oauth/disconnect. Private Site uses a separate fixed callback and client. Pending codes expire in 90 seconds in the single Node process. Use a shared atomic code store before scaling horizontally.

Run node scripts/test-account.mjs and node scripts/test-mcp.mjs. Set the existing APIFY_API_TOKEN in the hosting dashboard for imports. The private Site bundles a snapshot of the editor modules.
