#!/bin/sh

# Starts Cove on Render: the website together with the feed updates, so the app needs only one service.
# Feeds are only updated while people use the app. Render can suspend free services that exchange a lot
# of data with other servers, and the database is one of them.

# Render makes a random key, but without the prefix that tells Laravel how it is written.
case "$APP_KEY" in
    base64:*) ;;
    ?*) export APP_KEY="base64:$APP_KEY" ;;
esac

export APP_URL="${APP_URL:-${RENDER_EXTERNAL_URL:-http://localhost}}"
export FEEDS_USER_AGENT="${FEEDS_USER_AGENT:-Mozilla/5.0 (compatible; Cove/1.0; +$APP_URL)}"

# The app touches this file on every visit.
export LAST_VISIT_FILE=/tmp/last-visit
rm -f "$LAST_VISIT_FILE"

visited_recently() {
    [ -n "$(find "$LAST_VISIT_FILE" -mmin -5 2>/dev/null)" ]
}

php artisan optimize || exit 1

# The database can need a moment.
attempt=1
until php artisan migrate --force; do
    [ "$attempt" -ge 10 ] && exit 1
    attempt=$((attempt + 1))
    sleep 3
done

# Update feeds that somebody is waiting for.
while true; do
    if visited_recently; then
        php artisan queue:work --max-time=300 --sleep=5 --memory=96
    fi
    sleep 2
done &

# Look for feeds that are due, and for guests who left. This replaces the scheduler.
while true; do
    if visited_recently; then
        php artisan feeds:refresh
        php artisan guests:prune
        sleep 300
    fi
    sleep 2
done &

exec frankenphp run --config render/Caddyfile
