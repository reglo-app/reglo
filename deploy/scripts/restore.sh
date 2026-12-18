#!/usr/bin/env bash
# Restores a backup made by backup.sh (TECH-04) into this environment:
# database, uploaded files and texts of the regulatory watch. Everything
# currently there is REPLACED. See docs/backup.md.
#
# Usage, from /srv/reglo-<env>:
#   scripts/restore.sh /srv/backups/reglo-<env>/daily/<date>
# Add --yes to skip the confirmation (tests only).
set -euo pipefail

usage() {
    echo "Usage: $0 <backup folder> [--yes]" >&2
    exit 2
}

[ $# -ge 1 ] || usage
SOURCE="$(cd "$1" && pwd)" || usage
CONFIRMED="${2:-}"

ENV_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FOLDER="$(basename "$ENV_DIR")"
cd "$ENV_DIR"

for file in database.dump files.tar.gz regulatory-watch.tar.gz SHA256SUMS; do
    [ -s "$SOURCE/$file" ] || {
        echo "Missing in $SOURCE: $file" >&2
        exit 1
    }
done

echo "Checking the files of the backup..."
(cd "$SOURCE" && sha256sum --check --quiet SHA256SUMS)

if [ "$CONFIRMED" != "--yes" ]; then
    echo "Every piece of data of $ENV_FOLDER will be replaced by $SOURCE."
    read -r -p "Type the name of the environment ($ENV_FOLDER) to go on: " answer
    [ "$answer" = "$ENV_FOLDER" ] || {
        echo "Cancelled." >&2
        exit 1
    }
fi

START="$(date +%s)"

# Nothing may write during the restore: the API, the web app and the data
# service stop, the database keeps running.
echo "Stopping the applications..."
docker compose stop web api data

# A new empty database: no table of a later version stays behind.
echo "Restoring the database..."
docker compose exec -T db sh -c 'dropdb -U "$POSTGRES_USER" --force --if-exists "$POSTGRES_DB" && createdb -U "$POSTGRES_USER" "$POSTGRES_DB"'
docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --exit-on-error' \
    <"$SOURCE/database.dump"

echo "Restoring the uploaded files..."
docker compose run --rm --no-deps -T --entrypoint sh api -c \
    'rm -rf /app/var/documents/* /app/var/uploads/* && tar xzf - -C /app/var' \
    <"$SOURCE/files.tar.gz"

echo "Restoring the regulatory watch..."
docker compose run --rm --no-deps -T --entrypoint sh data -c \
    'rm -rf /app/data/* && tar xzf - -C /app' \
    <"$SOURCE/regulatory-watch.tar.gz"

echo "Starting the applications..."
docker compose up -d --wait --wait-timeout 300
if [ -s "$SOURCE/IMAGE_TAG" ] && ! grep -qx "IMAGE_TAG=$(cat "$SOURCE/IMAGE_TAG")" .env; then
    echo "Note: the backup was made with IMAGE_TAG=$(cat "$SOURCE/IMAGE_TAG")."
    echo "If a migration ran since, run: docker compose exec api php bin/console doctrine:migrations:migrate"
fi

echo "Restore done in $(($(date +%s) - START)) s."
