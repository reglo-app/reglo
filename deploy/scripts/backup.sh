#!/usr/bin/env bash
# Backup of one environment (TECH-04): the PostgreSQL database, the uploaded
# files (evidence documents, profile photos) and the texts of the regulatory
# watch. Copied by the deploy workflow to /srv/reglo-<env>/scripts/ and run
# by cron from there (see docs/backup.md).
#
# No password here: pg_dump runs in the db container with its own
# environment, read by Docker Compose from the .env of the environment.
#
# Settings (environment variables, all optional):
#   BACKUP_DIR      where to write (default /srv/backups/<folder of the env>)
#   BACKUP_DAILY    daily backups to keep (default 7)
#   BACKUP_WEEKLY   weekly backups to keep (default 4, made on Sundays)
#   BACKUP_S3_URI   copy outside the server, e.g. s3://bucket/reglo-prod
#                   (needs the aws command line and write access)
set -euo pipefail

ENV_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FOLDER="$(basename "$ENV_DIR")"
BACKUP_DIR="${BACKUP_DIR:-/srv/backups/$ENV_FOLDER}"
BACKUP_DAILY="${BACKUP_DAILY:-7}"
BACKUP_WEEKLY="${BACKUP_WEEKLY:-4}"

STAMP="$(date +%Y%m%d-%H%M%S)"
TARGET="$BACKUP_DIR/daily/$STAMP"
LOG="$BACKUP_DIR/backup.log"

mkdir -p "$BACKUP_DIR/daily" "$BACKUP_DIR/weekly"
umask 077

log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') [$ENV_FOLDER] $*" | tee -a "$LOG"
}

# Stops on an error, without keeping a half-written backup. The message also
# goes to stderr: cron e-mails it (MAILTO), see docs/backup.md.
fail() {
    log "FAILED: $*"
    echo "Backup of $ENV_FOLDER FAILED: $*. See $LOG" >&2
    rm -rf "$TARGET"
    exit 1
}

# Removes all but the newest $2 backups of folder $1 (names sort by date).
rotate() {
    local folder="$1" keep="$2"
    find "$folder" -mindepth 1 -maxdepth 1 -type d | sort -r | tail -n "+$((keep + 1))" |
        while read -r old; do
            rm -rf "$old"
            log "removed $old"
        done
}

cd "$ENV_DIR"
log "backup started in $TARGET"
mkdir -p "$TARGET"

# 1. Database, in the custom format of pg_dump (compressed, read by pg_restore)
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner' \
    >"$TARGET/database.dump" 2>>"$LOG" || fail "database dump"

# 2. Uploaded files of the API (evidence documents and profile photos).
# "run" starts a short-lived container on the same volumes: it works even if
# the API is stopped.
docker compose run --rm --no-deps -T --entrypoint tar api czf - -C /app/var documents uploads \
    >"$TARGET/files.tar.gz" 2>>"$LOG" || fail "uploaded files"

# 3. Texts of the regulatory watch (SQLite of the data service)
docker compose run --rm --no-deps -T --entrypoint tar data czf - -C /app data \
    >"$TARGET/regulatory-watch.tar.gz" 2>>"$LOG" || fail "regulatory watch"

# Version of the images: a restore must run the same version (or migrate).
sed -n 's/^IMAGE_TAG=//p' .env >"$TARGET/IMAGE_TAG"

(cd "$TARGET" && sha256sum database.dump files.tar.gz regulatory-watch.tar.gz >SHA256SUMS) ||
    fail "checksums"

# Each file must hold something: an empty dump means pg_dump said nothing.
for file in database.dump files.tar.gz regulatory-watch.tar.gz; do
    [ -s "$TARGET/$file" ] || fail "$file is empty"
done

# Sunday: also kept as a weekly backup (hard links, no extra disk space)
if [ "$(date +%u)" = "7" ]; then
    cp -al "$TARGET" "$BACKUP_DIR/weekly/$STAMP"
    log "kept as a weekly backup"
fi

rotate "$BACKUP_DIR/daily" "$BACKUP_DAILY"
rotate "$BACKUP_DIR/weekly" "$BACKUP_WEEKLY"

# No --delete: a backup removed here (or wiped by mistake) stays in the
# bucket. Old copies expire with a lifecycle rule of the bucket.
if [ -n "${BACKUP_S3_URI:-}" ]; then
    if ! aws s3 sync --only-show-errors --exclude backup.log "$BACKUP_DIR" "$BACKUP_S3_URI" 2>>"$LOG"; then
        log "FAILED: copy to $BACKUP_S3_URI (the local backup is kept)"
        echo "Backup of $ENV_FOLDER: copy to $BACKUP_S3_URI FAILED. See $LOG" >&2
        exit 1
    fi
    log "copied to $BACKUP_S3_URI"
fi

log "backup done: $(du -sh "$TARGET" | cut -f1)"
