# Signal Studio 5.0 — release notes

This is an incremental, tested upgrade of the supplied 4.0 source. It preserves the original application and APIs rather than replacing them with a prototype.

## Changes
- Soft lavender/ivory theme, less prominent outlined icons, subtle card shadows, refined landing hero and compact sidebar by default; old sidebar preference is respected. Mobile card padding and text wrapping improved.
- Bounded in-process static asset cache, Brotli/gzip, conditional ETags and versioned production asset caching; HEAD returns actual file status.
- API concurrency admission cap, request IDs, request/header timeout settings, readiness/liveness endpoints, graceful shutdown, bounded rate-limit memory.
- Concurrent duplicate registration guard. Sync exception handling and recovery persistence fixed; platform start spacing reserves slots before waiting.
- Pinterest OAuth read-only adapter, configuration, UI card and regression test. Existing five providers retained.
- Local `.env`, production example, Windows starter and Render blueprint updated.

## Not completed / not verified
- No real developer credentials or approved provider apps were supplied. Live OAuth, publishing, paid AI, Stripe, and email delivery were not tested. Pinterest was verified with a mocked transport and its documented API endpoints. Additional platforms (X, Threads, Telegram, Bluesky, Reddit, Snapchat, WhatsApp Business) are not implemented as official account connections in this release.
- No PostgreSQL migration, Redis-backed distributed queue, independent worker service or horizontal scaling. The preexisting single-instance architecture remains; the load results are a synthetic local read workload, not a guarantee of production capacity.
- Browser visual QA attempted but Chromium blocked localhost navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`). No new screenshot or visual verification is claimed. Original 4.0 screenshots were not included because they no longer describe the changed interface.
- Dependency installation and real external APIs were not verified in this restricted runtime; tests ran with Node 22.16.0 and system FFmpeg. Install dependencies using `npm ci` on your machine.

See TEST-REPORT-5.0.md, ENVIRONMENT-GUIDE.md and INTEGRATION-STATUS.md. Older reports are historical evidence for version 4.0 only.
