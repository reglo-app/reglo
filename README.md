# REGLO

CSR and QHSE compliance platform.

## Repository structure

- `api/`: backend (Symfony + API Platform)
- `web/`: frontend (Next.js)
- `data-service/`: data service (Python / FastAPI)

## Requirements

- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running)
- `make` (optional, shortcuts for the Docker commands)
- Node.js 22 (only to run the Playwright end-to-end tests on your machine)

On Windows, use Git Bash.

## Getting started

```
git clone git@github.com:reglo-app/reglo.git
cd reglo
cp .env.example .env
make up
```

The first start takes a few minutes (dependencies are installed in the containers).

| Service | URL |
|---|---|
| Web | http://localhost:3000 |
| API | http://localhost:8000 (health check: `/health`) |
| Mailpit (test emails) | http://localhost:8025 |
| PostgreSQL | localhost:5432 |

Without `make`, use `docker compose up -d` instead.

## Common commands

Run `make help` to list everything.

| Command | Description |
|---|---|
| `make up` / `make down` | Start / stop all services |
| `make logs` | Follow the logs |
| `make test` | Run the API and web unit tests |
| `make lint` | Run PHP-CS-Fixer, PHPStan, Prettier and ESLint |
| `make api-shell` / `make web-shell` | Open a shell in a container |

End-to-end tests (Playwright) run on your machine:

```
cd web
npm ci
npx playwright install chromium
npm run test:e2e
```

## Authentication

The API uses opaque access tokens (valid 1 hour, `app.access_token_ttl` in `api/config/services.yaml`). Only a SHA-256 hash of each token is stored in the database.

Apply the migrations, then onboard a client: this creates the organization and its first administrator, who receives an e-mail (in Mailpit locally) with a link to choose a password. The link is valid 48 hours and works once; an expired link lets the user ask for a new one.

```
docker compose exec api php bin/console doctrine:migrations:migrate
docker compose exec api php bin/console app:create-organization "Acme SAS" jeanne.martin@example.com Jeanne Martin
```

The administrator then invites their collaborators from the "Équipe" page (`/team`): each one receives a link valid 7 days, chooses a password and joins the organization with the role chosen in the invitation. An administrator can send at most 20 invitations per hour.

Roles in an organization (`App\Entity\OrganizationRole`, changed from the "Équipe" page): administrator (`ROLE_ADMIN`: team, roles and all data), member (`ROLE_MEMBER`: diagnostic, actions, documents) and reader (`ROLE_READER`: consults only). An organization always keeps at least one administrator. `security.yaml` refuses every `POST`/`PUT`/`PATCH`/`DELETE` on `/api` to readers, except on their own account (`/api/me`, `/api/auth`): a new resource needs no rule of its own for that; restrict it further with `#[IsGranted('ROLE_ADMIN')]` when only administrators may write.

Accounts outside any organization (REGLO team, `--platform-admin` gives `ROLE_PLATFORM_ADMIN`) are created already activated, the password is asked (12 characters minimum):

```
docker compose exec api php bin/console app:user:create team@reglo.site --platform-admin
```

### Forgotten password

"Mot de passe oublié ?" on the login page opens `/forgot-password`. The user types their e-mail and receives (in Mailpit locally) a link to `/reset-password`, valid 1 hour (`app.password_reset_ttl` in `api/config/services.yaml`) and usable once. Choosing a new password closes every session of the account and sends an e-mail telling that the password changed.

- `POST /api/password/forgot` always answers `202`, whether the account exists or not: the page never tells which addresses have an account. Only activated accounts receive a link, at most one per minute.
- Only a SHA-256 hash of the token is stored (`password_reset_token`). A new link replaces the previous one.
- `POST /api/password/check` (`200` with the e-mail, or `410`) and `POST /api/password/reset` (`204`, `410` or `422` for a weak password) take the token of the link.

### Back office

The REGLO team manages accesses at `/admin`: organizations (create with their first administrator, rename, delete), accounts of the clients (add, rename, change the role, send a new activation link, remove) and the team itself (invite, rename, remove). Every new account receives an activation link: nobody chooses a password for someone else.

- A team member signs in on the back office. The switch next to the profile menu goes to the interface of the clients and back. With no organization, that interface stays empty and read only.
- Only `ROLE_PLATFORM_ADMIN` gets in: the routes are `/api/admin/*`, and anybody else sees the "not found" page. The role of a client never gives it. The first account of each environment is created with the command above, the next ones from the "Équipe Réglo" page.
- The back office manages accesses and does not read the data of the clients: `OrganizationFilter` still hides their diagnostics, actions and documents from the team.
- `/admin/statistiques` (`GET /api/admin/statistics`, BI admin phase 1, from the mockup of the data team in `data-service/bi-admin`) shows how the clients use REGLO: accounts (active on 7 and 30 days from their last activity, pending, inactive), organizations, the adoption funnel of the organizations and the content (documents, actions, diagnostics, lessons). Totals only, computed in SQL by `UsageStatistics` (the tenant filter would hide everything from the team). The funnel steps are in `UsageStatistics::FUNNEL_STEPS`. Sessions, page views, errors and feedback are not collected yet (phase 2).
- Deleting an organization is final: accounts, data and files are removed. Its exact name is asked, and checked by the API.
- Each action is kept in the `admin_audit_entry` table (who, what, on whom, when). There is no screen for it yet, read it in the API container:

```
docker compose exec api php bin/console dbal:run-sql "SELECT created_at, actor_email, action, target FROM admin_audit_entry ORDER BY id DESC LIMIT 50"
```

Log in, then send the token in the `Authorization` header:

```
curl -X POST http://localhost:8000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email": "jeanne.martin@example.com", "password": "..."}'
# {"token": "..."}

curl http://localhost:8000/api/auth/me -H 'Authorization: Bearer <token>'
# {"id": "1", "email": "...", "firstName": "Jeanne", "lastName": "Martin", "role": "admin", "organization": {"id": "1", "name": "Acme SAS", "sector": "industry", "headcount": "10_49", "siteCount": "1", "onboardingCompleted": true}}

curl -X POST http://localhost:8000/api/auth/logout -H 'Authorization: Bearer <token>'
# 204: the token no longer works
```

Every `/api` route requires a token, except `/api/auth/login`, `/api/activation/*`, `/api/email-change/*`, `/api/password/forgot|check|reset` and `/api/invitations/check|accept` (the token of the e-mail link is the proof) and `/api/docs`. A user who has not activated their account cannot log in. `/health` is public. The e-mail is case-insensitive. Wrong credentials always return the same generic message.

In the web app, only the Next.js server calls the API (server components and actions, through `API_INTERNAL_URL`): the browser never does. The token is kept in an `HttpOnly` cookie and sent by the server as `Authorization: Bearer`. When the API refuses it (expired or revoked), `/session-expired` deletes the cookie and opens the login page.

### Personal data (GDPR)
Every user, readers included, has a "Mes données" tab in "Mon profil" (US-04):

- `GET /api/me/export` (web: `/account-data`) downloads a JSON file with their profile, their organization, the actions they are responsible for or created, their status changes, the documents they uploaded (metadata only), the documents they opened (access log), their answers to the diagnostic and the training lessons they completed. Nothing about the other members.
- `DELETE /api/me` (body `{"password"}`) deletes the account: the user row with its name, e-mail, password hash and photo, and every session. The organization keeps what the user did (actions, documents, answers): the foreign keys are set to null and the web app shows "Ancien membre". An e-mail confirms it to the old address. The last administrator of an organization is refused, and a REGLO team account is deleted from the back office only.

These two processings belong in the processing register (CYB-05).

### Legal pages
`/mentions-legales`, `/confidentialite` and `/charte-utilisation` are public, signed in or not (`LEGAL_PATHS` in `web/src/lib/legal.ts`). They are linked from the footer of the signed-out pages, the user menu ("Informations légales") and the "Mes données" tab. The texts are provisional: the privacy policy and the charter come from the drafts of the data team (`data-service/docs/10` and `11`), limited to what the application really does. The hosting provider is LWS (Ligne Web Services), servers in France. What the team still has to give (e-mail provider, retention periods) is shown on the page as "À compléter". Change `LEGAL_VERSION_DATE` with the texts.

### Mock data
Features whose API endpoints do not exist yet still use the data of `web/src/lib/api/mocks.ts`. `API_MOCKS` (see `.env.example`) lists them; by default `dashboard`, while the signed-in user (`me`) comes from the API. The dashboard only keeps the mock base of its summary: its score, actions, documents to renew and regulatory watch are real. The QHSE pillar pages (`/domains/{key}`) are built from the real diagnostic, action plan, documents to renew and regulatory watch. It is read by the server at runtime. The Playwright tests start their own server with `API_MOCKS=all` on port 3100.

`make test-api` creates and migrates the test database (`reglo_test`) before running PHPUnit.

### Demo data
`app:demo:seed` creates the fictive organization "Atelier Démo" (content in `api/src/Demo/DemoData.php`, same team as the web mocks): 8 accounts (2 administrators, 5 members, 1 reader), a first diagnostic 3 months ago and a better one last week (scores computed by the data service, so it must be up), 12 actions with their history (some late, one due soon), 9 documents with real files (one expired, two to renew), 3 places with a QR code and 4 reports (two to handle), and trainings followed. Dates are relative to the day it runs. No e-mail is sent.

```
docker compose exec api php bin/console app:demo:seed            # password generated, shown once
docker compose exec api php bin/console app:demo:seed --reset    # delete the demo and create it again
docker compose exec api php bin/console app:demo:seed --ask-password
```

Every demo account has the same password. The command only touches "Atelier Démo", and refuses to run on the production site (`APP_WEB_URL` on `app.reglo.site`) without `--production`. Run it again with `--reset` before a demo, so the dates are current.

## QHSE diagnostic

The questionnaire of the diagnostic (US-05) is `api/config/questionnaire/qhse-v1.json`, in the format of the data service (`data-service/service/reglo_data/questionnaire_example.json`, checked by its `validate_questionnaire()`). The current one is **provisional**: replace the file with the one of DATA-01, no code change needed. Its `version` is stored on each diagnostic.

Each organization has at most one draft, shared by its members and saved answer by answer (`PUT /api/diagnostics/current/answers`); `POST /api/diagnostics/current/submit` validates it once every mandatory question is answered. Readers only consult.

## Onboarding of a new organization
An organization created by the back office or `app:create-organization` starts with `onboarding_pending = true` (organizations that already existed are not affected). Its first administrator goes through four steps on `/onboarding` before anything else: welcome, profile of the organization (`PATCH /api/organization`: name, sector, headcount, number of sites; administrators only), the QHSE diagnostic and the score. Submitting the first diagnostic ends the onboarding (`onboarding_completed_at`).

Until then the API refuses everything else (`OnboardingGateListener`):
- to the administrators, with 403 `onboarding_required`, except the routes of the four steps;
- to the members and readers, with 403 `onboarding_pending`: they only keep their own account (`/api/auth/*`, `/api/me/*`) and `GET /api/organization`. The web app shows them `/onboarding/attente` until the diagnostic is validated.

The login answer carries `onboardingPending`; the web app keeps it in the `reglo_onboarding` cookie and `proxy.ts` sends every page to `/onboarding` while it is set. The cookie only saves a round trip: the API decides, and a 403 `onboarding_*` sends the user back to the onboarding.

## Documents to renew

An evidence document can have a last valid day (`validUntil`, US-18): set at the upload (optional field "Valable jusqu'au") or later with `PATCH /api/documents/{id}` (body `{"validUntil": "YYYY-MM-DD"}` or `null`), by its author or an administrator. A document is **to renew** when it has expired or expires within 60 days (`Document::RENEWAL_DAYS`, same value in `web/src/lib/documents/validity.ts`): `GET /api/documents?validity=to_renew&sort=validity` lists them, soonest first. They show in the "Justificatifs à renouveler" block of each pillar page and in the alerts of the dashboard, with the late actions.

## Reports by QR code
US-20. An administrator creates a place (`/signalements/lieux`, at most 100) and prints its A4 poster (PDF, `GET /api/reporting-places/{id}/poster`). The QR code opens `/signaler/{token}`: anyone on site reports a danger, a near miss or a leak from their phone, with an optional photo and an optional contact, **without account**.

- The public routes (`/api/public/reporting-places/{token}`) are outside the firewall: the report always goes to the organization of the place, never to the one of whoever is logged in on the phone. Unknown and turned off codes get the same 404.
- At most 30 reports per hour and per place (`public_report` limiter). The limit is per place so that no IP address is stored.
- Photos are reduced by the browser, then re-encoded by the API (WebP, 1600 px, no metadata) and only shown to the organization.
- Administrators get an e-mail without the content of the report (at most 10 per hour and per organization). New reports are also in the notifications of administrators and members.
- `/signalements`: an administrator or a member turns a report into an action (`POST /api/actions` with `reportId`, once only) or closes it with a reason. Readers consult, without the contact. Only administrators delete a report, with its photo.

The address in the QR code comes from `APP_WEB_URL`: print the posters from the environment where they will be used.

## Regulatory watch

The data service collects the new official texts of the Journal officiel and EUR-Lex every day (`data-service/docs/08-veille-reglementaire-produit.md`), metadata only. `GET /api/news?domain=&page=` (every role) reads them from the data service (`RegulatoryWatch`), 20 per page, latest first, and gives each text its QHSE pillars. The web app shows them on `/news` (filter by pillar), on the dashboard and on each pillar page; each title opens the official text in a new tab. When the data service does not answer, the API answers 503 and the blocks say the watch is unavailable.

- **Provisional pillars**: the data service still classifies by the themes of the former RSE positioning. `RegulatoryWatch::THEME_PILLARS` maps them (Social to Safety and Hygiene-Health, Waste and Climate law to Environment, CSRD to Quality) until the data service classifies by QHSE pillar itself.
- Local data: `docker compose exec data python -m reglo_data collect --days 30` (open data, no key). Servers: see "Scheduled tasks" in `CONTRIBUTING.md`.

## Trainings

The training catalog (US-13) is `api/config/trainings/catalog.json`: courses (title, summary, QHSE domain, level, free or paid) and their lessons (text, video or PDF). The format is described at the top of `api/src/Training/TrainingCatalog.php`. The current content is **provisional**: the marketing team replaces the file, no code change needed. `TrainingCatalogTest` checks the real file, so a mistake fails the CI instead of breaking the page. Videos must use a privacy-friendly embed (`youtube-nocookie.com/embed/` or `player.vimeo.com/video/`) and come with their transcript (RGAA).

- `GET /api/trainings` (filters `domain`, `access=free|paid`) and `GET /api/trainings/{id}`: a paid course gives its description and program, never the content of its lessons (no payment in the MVP).
- `PUT|DELETE /api/me/trainings/{course}/lessons/{lesson}` marks a lesson as done, or no longer done. The progress is personal, so readers can follow trainings too. It is deleted with the account and part of the data export.

## Installed app (PWA)

The web app can be installed on a phone or a computer (`web/src/app/manifest.ts`, icons in `web/public/icons`). It needs HTTPS: use preprod or production.

- **Android (Chrome):** menu, then "Installer l'application" (or "Ajouter à l'écran d'accueil").
- **iPhone / iPad (Safari):** share button, then "Sur l'écran d'accueil".

The service worker (`web/public/sw.js`, registered in production only) shows `offline.html` when there is no network. It never stores a page, a document or an API answer: the data of an organization must not stay on the device after signing out. Change the cache version in `sw.js` after an edit of `offline.html`.

## Database

PostgreSQL 16, one separate database per environment. The schema only changes through Doctrine migrations (run automatically on each deployment, by hand in local).

- **Local**: open `localhost:5432` with any client (DBeaver, pgAdmin...), user `reglo`, password `reglo`, database `reglo`.
- **Pre-production and production**: https://db.reglo.site (Adminer, password-protected, pick the database in the login form). Setup and access: [deploy/adminer/README.md](deploy/adminer/README.md). The databases themselves have no public port.

## Editor setup (VS Code)

Install the "**EditorConfig**" VS Code extension. It applies the project's indentation (4 spaces) automatically.

## Contributing

Branches, pull requests and commit convention are described in [CONTRIBUTING.md](CONTRIBUTING.md).

## Continuous integration

Every pull request runs the `API checks` and `Web checks` workflows. Both must pass before merging.
