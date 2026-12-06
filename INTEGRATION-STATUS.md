# Official connection status

| Platform | Code status | Live validation |
|---|---|---|
| Instagram | Existing OAuth / sync; opt-in publishing | Not performed |
| Facebook | Existing OAuth / sync; opt-in publishing | Not performed |
| YouTube | Existing OAuth / video sync | Not performed |
| TikTok | Existing OAuth / video sync | Not performed |
| LinkedIn | Existing OAuth profile; analytics requires approval; opt-in publishing | Not performed |
| Pinterest | New OAuth read-only profile / owned pins, refresh; unavailable metrics remain null | Mock adapter test passed; live access not tested |
| X, Threads, Telegram, Bluesky, Reddit, Snapchat, WhatsApp Business | Not implemented as official connections | Not performed |

API credentials alone do not guarantee permissions. Provider developer app review and appropriate access tiers may be necessary. Pinterest reference: https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/ and https://developers.pinterest.com/docs/api/v5/pins-list/.
