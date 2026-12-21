#!/bin/sh
set -eu
for setting in DB_HOST DB_USER DB_PASSWORD; do
    if [ -z "$(printenv "$setting")" ]; then
        echo "Missing required environment variable: $setting" >&2
        exit 1
    fi
done
export DB_SSL_CA=/etc/ssl/certs/ca-certificates.crt
if [ -n "${DB_CA_PEM:-}" ]; then
    DB_SSL_CA=$(mktemp)
    printf '%s\n' "$DB_CA_PEM" > "$DB_SSL_CA"
fi
exec node server.js
