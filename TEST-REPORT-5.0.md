# Signal Studio 5.0 test report

Environment: Node.js 22.16.0, local Linux sandbox, SQLite, no personal API credentials. Command: `npm test`. Result: 96 passed, 0 failed. Includes 3 new regression tests covering Pinterest's mocked OAuth/pagination/refresh, sync crash recovery, asset compression/cache and concurrent duplicate registration. Previous 93 tests passed. No external API credentials were used.

Browser test: attempted with installed Chromium; blocked by the runtime's administrator policy at localhost. Visual quality and interaction checks in a real browser remain unverified. Existing CSS/HTML structure tests passed.

## Synthetic read-only load test

`node qa/v5-load.mjs` against a local server with a fresh temporary SQLite database; warm asset cache. Four requests per concurrent virtual worker, rotating through `/api/health/ready`, `/`, `/assets/styles.css` and `/assets/app.js`. HTTP 2xx responses only; includes full response-body transfer. Results are machine-specific, not a production capacity claim.

| Concurrent workers | Requests | HTTP errors | Requests/s | p95 ms | p99 ms |
|---:|---:|---:|---:|---:|---:|
| 10 | 40 | 0 | 455 | 36.3 | 48.1 |
| 50 | 200 | 0 | 658 | 164.7 | 170.5 |
| 100 | 400 | 0 | 927 | 215.5 | 246.6 |
| 250 | 1000 | 0 | 986 | 541.1 | 582.9 |

At 250 concurrent workers the p95 exceeded the proposed 300 ms goal. Authenticated write workloads, AI processing, OAuth traffic and external APIs were not load tested. Repeat on the actual production hosting resources before making capacity claims. No 500/1000-concurrent-user tests were performed.
