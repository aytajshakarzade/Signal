#!/bin/bash
pkill -f "node src/server.mjs"; sleep 0.5
cd "$(dirname "$0")/.." && SIGNAL_STUDIO_SKIP_DOTENV=true PORT=4200 NODE_ENV=test SIGNAL_TEST_RELAX_RATE_LIMITS=true DB_DRIVER=sqlite DATA_FILE=/tmp/s40data/app-data.json GOOGLE_CLIENT_ID=qa-placeholder GOOGLE_CLIENT_SECRET=qa-placeholder GROQ_API_KEY=mock GROQ_BASE_URL=http://127.0.0.1:4300 SUPER_ADMIN_USERNAMES=${SUPER_ADMIN_USERNAMES:-adminuser} nohup node src/server.mjs > /tmp/server40.log 2>&1 &
sleep 2; curl -s -o /dev/null -w "%{http_code}\n" localhost:4200/
