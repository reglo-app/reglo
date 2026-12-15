# Backups and restore (TECH-04)

Each environment (`/srv/reglo-preprod`, `/srv/reglo-prod`) is backed up by
`deploy/scripts/backup.sh` and restored by `deploy/scripts/restore.sh`. The
deploy workflow copies both scripts to `/srv/reglo-<env>/scripts/` at every
deployment.

## What is saved

| File | Content |
|---|---|
| `database.dump` | PostgreSQL database (`pg_dump`, custom format, compressed) |
| `files.tar.gz` | Uploaded files of the API: evidence documents (`documents`) and profile photos (`uploads`) |
| `regulatory-watch.tar.gz` | Texts of the regulatory watch (SQLite of the data service) |
| `IMAGE_TAG` | Version of the images when the backup was made |
| `SHA256SUMS` | Checksums, checked before any restore |

No password in the scripts: `pg_dump` runs inside the `db` container, with
the variables Docker Compose reads from the `.env` of the environment.

## Where and how long

- `/srv/backups/reglo-<env>/daily/<date>`: the last **7** backups.
- `/srv/backups/reglo-<env>/weekly/<date>`: the Sunday backup, last **4**
  (hard links: no extra disk space).
- `/srv/backups/reglo-<env>/backup.log`: one line per step, `FAILED: ...`
  on an error (the script then exits with code 1 and keeps no partial
  backup).

Change the counts with `BACKUP_DAILY` and `BACKUP_WEEKLY`, the folder with
`BACKUP_DIR`.

A folder on the same disk is not enough: with `BACKUP_S3_URI` set (for
example `s3://<bucket>/reglo-prod`), every backup is also copied to S3.
Nothing is deleted from the bucket by the script: set a lifecycle rule on the
bucket to expire old copies.

## Setting up on the server (once per environment)

To do with Quentin (server access).

1. Create the folder, readable by the `deploy` user only:
   ```
   sudo mkdir -p /srv/backups && sudo chown deploy: /srv/backups && chmod 700 /srv/backups
   ```
2. Deploy once (the workflow copies `scripts/`), then run a first backup by
   hand and read the log:
   ```
   /srv/reglo-prod/scripts/backup.sh
   ```
3. Schedule it with `crontab -e` as `deploy` (03:00 for prod, 03:30 for
   preprod). `MAILTO` sends an e-mail when the script fails or prints an
   error, if the server can send mail:
   ```
   MAILTO=<team address>
   0 3 * * * /srv/reglo-prod/scripts/backup.sh >/dev/null
   30 3 * * * /srv/reglo-preprod/scripts/backup.sh >/dev/null
   ```
   With the copy outside the server:
   `0 3 * * * BACKUP_S3_URI=s3://<bucket>/reglo-prod /srv/reglo-prod/scripts/backup.sh >/dev/null`
4. Check the next day: `ls /srv/backups/reglo-prod/daily` and
   `tail /srv/backups/reglo-prod/backup.log`.

Still to decide as a team: the S3 bucket (or another place outside the
server) and how the team is told about a failure (`MAILTO`, a message).

## Restoring

The restore **replaces** all the data of the environment. Ask the team
first, and make a fresh backup if the current data may still be useful.

```
cd /srv/reglo-prod
scripts/backup.sh                                   # current data, just in case
scripts/restore.sh /srv/backups/reglo-prod/daily/<date>
```

The script:

1. checks the checksums (an altered backup is refused, nothing is touched);
2. asks to type the name of the environment (`reglo-prod`);
3. stops `web`, `api` and `data`;
4. replaces the database with a new empty one, then restores the dump;
5. replaces the uploaded files and the regulatory watch;
6. starts everything again and waits for the health checks.

If the backup was made with another `IMAGE_TAG`, the script says so: run the
migrations (`docker compose exec api php bin/console doctrine:migrations:migrate`)
or set the same `IMAGE_TAG` in `.env` (see "Rollback" in CONTRIBUTING.md).

To restore a copy from S3: `aws s3 sync s3://<bucket>/reglo-prod/daily/<date> /tmp/<date>`,
then `scripts/restore.sh /tmp/<date>`.

## Restore test

Tested on 15/12/2026, on a copy of the production stack started locally
(same `deploy/docker-compose.yml`, images built from the branch), with the
demo data (1 organization, 8 accounts, 12 actions, 9 documents):

- backup: 1.7 s, 184 KB;
- after deleting the actions and the files and adding a table, restore in
  **8 s**: everything came back (same counts, same files), the extra table
  and file were gone, the API answered its health check;
- rotation (`BACKUP_DAILY=2`): the oldest backups were removed;
- database stopped: `FAILED: database dump` in the log, exit code 1, no
  partial backup;
- altered backup: refused by the checksum check, before stopping anything.

To replay on preprod once the scripts are installed (and in CYB-05).
