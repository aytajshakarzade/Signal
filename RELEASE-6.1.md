# Signal Studio 6.1 — Public Profile Edition

## Run on Windows
1. Extract the ZIP once. Open the `.env` file in the root folder.
2. Set `APIFY_API_TOKEN` using https://console.apify.com/settings/integrations and `GROQ_API_KEY` using https://console.groq.com/keys. The supplied archive contained an apparent live Groq credential; the release removes it rather than redistributing it. Rotate that key. No social OAuth developer keys are required for the new flow.
3. `npm ci` then `npm start` (Node >=22.13). Open the address printed by the server.
4. Create a Signal Studio account, open **Profil analizi**, choose a platform, enter a public username or profile URL, consent and select **Profili analiz et**. Public data is stored in the authorized workspace. A next-content recommendation is produced from at least three available posts, using Groq if configured and a labeled statistical template otherwise.

## Sources and limits
- Instagram: existing Apify Reel actor; TikTok: existing public video actor; YouTube: existing Shorts actor; Facebook: public Pages only. Existing actor mappings retained, not live-verified.
- LinkedIn: `socialscrapers/linkedin-profile-posts-scraper`, documented profileUrls, maxPostsPerSource, authorPublicId, reactionsCount, commentsCount: https://apify.com/socialscrapers/linkedin-profile-posts-scraper . New adapter is mock-tested, not live-tested. The actor is third-party, not a LinkedIn official integration, and availability may change.
- Only publicly available posts and returned metrics, not private impressions/Insights, followers' identities or ownership verification. Use sources in compliance with applicable platform terms and privacy law.
- Free: 1 request/day, 5 results; Go/Pro: 3 requests/hour, 25 results. Local in-process limits; up to four active public scrape calls per server. Apify credits and external rate limits still apply. No live or multi-instance load guarantee.
- No automatic posting in default public-profile mode. Export and manual publishing remain. Legacy OAuth adapter source and existing data are retained for compatibility; OAuth start/callback/sync/scheduler and API publishing are disabled by default (`SOCIAL_OAUTH_ENABLED=false`).
- A username is not proof of ownership. For Instagram, TikTok and LinkedIn, author handles are checked; Facebook and YouTube use the requested page/channel input and returned post URLs (no independent ownership verification).
- A new fetch updates previously imported posts in the same user's workspace/profile rather than duplicating them. Recommendation cache is keyed by profile source. Unknown metrics display as unavailable in the profile cards.

## Test status
- Existing 97 automated tests passed after removal of an accidental duplicate nested project. One additional mock-based profile flow test passed: username import, LinkedIn mapping, duplicate refresh, profile-specific recommendations, cross-user isolation, OAuth disabled and invalid post URL rejection. Legacy OAuth tests explicitly opt in to compatibility mode.
- JavaScript syntax checks passed. Live Apify/Groq calls and browser responsiveness were not verified. Old screenshots removed to avoid misrepresenting the new UI. Earlier release documents may describe legacy features.
