#!/bin/sh

# Railway's start command: sh railway/start.sh
#
# Starts the website together with the feed updates, so the app needs only one service.
# Feeds are only updated while people use the app. Without that pause, checking the
# queue would keep the app and its database awake all day and use up the free credit.

# The app touches this file on every visit.
export LAST_VISIT_FILE=/tmp/last-visit
rm -f "$LAST_VISIT_FILE"

visited_recently() {
    [ -n "$(find "$LAST_VISIT_FILE" -mmin -5 2>/dev/null)" ]
}

# A sleeping database needs a moment to wake up. This also creates the database on the first start.
attempt=1
until php artisan migrate --force; do
    [ "$attempt" -ge 10 ] && exit 1
    attempt=$((attempt + 1))
    sleep 3
done

# Update feeds that somebody is waiting for.
while true; do
    if visited_recently; then
        php artisan queue:work --max-time=60 --memory=96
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

# Railway's own start script for Laravel.
exec /start-container.sh
