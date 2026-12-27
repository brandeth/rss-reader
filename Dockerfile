# syntax=docker/dockerfile:1

FROM dunglas/frankenphp:1-php8.6 AS base

# pcntl lets the queue worker stop a feed that takes too long.
RUN install-php-extensions pcntl pdo_pgsql \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

WORKDIR /app

ENV APP_NAME=Frontpage \
    VITE_APP_NAME=Frontpage

FROM base AS build

RUN install-php-extensions zip

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY --from=node:22-bookworm-slim /usr/local/bin/node /usr/local/bin/node
COPY --from=node:22-bookworm-slim /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm

COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --no-progress --no-scripts --no-autoloader

COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN mkdir -p storage/app storage/logs storage/framework/cache/data storage/framework/sessions storage/framework/views \
    && composer dump-autoload --no-dev --optimize \
    && npm run build \
    && rm -rf node_modules

FROM base

COPY docker-php.ini "$PHP_INI_DIR/conf.d/app.ini"
COPY --from=build --chown=www-data:www-data /app /app

# The app listens on a high port, so it needs no special rights and can run as a normal user.
RUN setcap -r /usr/local/bin/frankenphp \
    && chown -R www-data:www-data /config/caddy /data/caddy

# Trusting every proxy is safe here, because Railway's is the only way in and the Caddyfile replaces the visitor's address.
ENV APP_ENV=production \
    APP_DEBUG=false \
    BCRYPT_ROUNDS=12 \
    DB_CONNECTION=pgsql \
    LOG_CHANNEL=stderr \
    LOG_LEVEL=info \
    SESSION_SECURE_COOKIE=true \
    TRUSTED_PROXIES='*' \
    PORT=8080

USER www-data

CMD ["sh", "docker-start.sh"]
