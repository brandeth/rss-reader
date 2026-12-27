#!/bin/sh

# Runs the website, the feed worker and the scheduler together, so they fit in one small service.
set -e

php artisan migrate --force
php artisan optimize

# The worker restarts every hour to keep its memory use low.
while true; do
    php artisan queue:work --max-time=3600 --memory=96 || true
    sleep 1
done &

while true; do
    php artisan schedule:run --quiet || true
    sleep $((60 - $(date +%s) % 60))
done &

exec frankenphp run --config Caddyfile
