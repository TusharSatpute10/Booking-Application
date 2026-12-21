#!/bin/sh
set -eu
: "${DB_HOST:?Set DB_HOST to the hosted MySQL hostname}"
: "${DB_USER:?Set DB_USER}"
: "${DB_PASSWORD:?Set DB_PASSWORD}"
export DB_SSL_CA=/etc/ssl/certs/ca-certificates.crt
if [ -n "${DB_CA_PEM:-}" ]; then
    DB_SSL_CA=$(mktemp)
    printf '%s\n' "$DB_CA_PEM" > "$DB_SSL_CA"
fi
exec node server.js
