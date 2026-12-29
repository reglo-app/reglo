# Test plan

What we test in REGLO, how, with which tool and when (TECH-09). It is a living document: update it in the same PR as the feature or the test it describes.

Figures in this document were measured on `develop` on 16 December 2026. Values marked **to validate** are proposals waiting for a team decision.

## 1. Test pyramid

| Level | What | Tool | Where | Runs |
|---|---|---|---|---|
| Unit | Business rules without database or network: score formula, validators, listeners, React components | PHPUnit, Vitest, pytest | `api/tests/Entity`, `api/tests/Security`, `web/src/**/*.test.ts(x)`, `data-service/service/tests` | Every push (CI), locally with `make test` |
| API integration | One HTTP request on the real Symfony kernel and a PostgreSQL test database: status code, JSON, what is stored, e-mails sent | PHPUnit (`WebTestCase`) | `api/tests/Controller`, `api/tests/Tenant`, `api/tests/Command` | Every push (CI) |
| Data service integration | FastAPI endpoints through the test client: token, validation, score | pytest | `data-service/service/tests` | Every push (CI) |
| End to end (web) | A user journey in Chromium: pages, keyboard, mobile size | Playwright | `web/e2e` | Every push (CI) |
| Security | Tenant isolation, role matrix, security headers, dependency and image scans | PHPUnit, Playwright, `composer audit`, `npm audit`, `pip-audit`, Trivy | see section 6 | Every push, every Monday, before each deploy |
| Accessibility | Keyboard, labels, contrast, text alternative of charts | Playwright (keyboard, tables), manual audit | `web/e2e`, TECH-07 | Every push; manual audit during acceptance |
| Load | Response times and errors under 20 then 50 users | k6 (TECH-06) | `tests/load` (to create) | Once on preprod before the freeze |
| Acceptance | The three journeys of section 5 done by people outside the dev team | Manual, with the grid | preprod | Acceptance phase (25 January – 12 February 2027) |

### Current size

| Suite | Tests | Command |
|---|---|---|
| API (PHPUnit) | 588 tests, 3,567 assertions | `make test` (or `docker compose exec -e APP_ENV=test api vendor/bin/phpunit`) |
| Web (Vitest) | 586 tests in 59 files | `make test` |
| Data service (pytest) | 43 tests | `python -m pytest -q` in `data-service/service` |
| E2E (Playwright) | 71 tests in 17 files | `CI=1 npx playwright test` in `web` |

### What each level does not cover

- **The E2E tests run against the mocked API** (`API_MOCKS=all`, see README). They prove the pages and the journeys, not the link with the real API. That link is covered by the API integration tests and by the manual check on preprod after each merge (Definition of Done). `E2E_BASE_URL` runs the same suite against a deployed environment; this is planned for the acceptance phase (TECH-07).
- **The API tests never call the real data service**: `api/tests/DataServiceMock.php` answers in its place. The contract is tested on both sides: the API checks what it sends and how it reads the answer, the data service tests check what it answers.
- **No coverage measure yet**: neither PHPUnit nor Vitest is configured to measure it (see section 7).

## 2. Test data

| Data | Where | Used by |
|---|---|---|
| Two organizations A and B, with an administrator each, created before every isolation test | `api/tests/Tenant/TenantIsolationTestCase.php` | Isolation and role tests |
| A test entity linked to an organization, to check the generic isolation mechanism | `api/tests/Fixtures/Entity/IsolationProbe.php` | `OrganizationOwnershipTest` |
| Users, organizations and answers created by each test, the database emptied between tests | `api/tests/DatabaseResetTrait.php` | All API integration tests |
| Answers of the data service, without network | `api/tests/DataServiceMock.php` | Diagnostic, onboarding, PDF tests |
| Training catalogue | `api/tests/Fixtures/trainings.json` | Training tests |
| Fictive questionnaire `exemple-1` and reference answer sets (all maximum = 100, all minimum = 0, not applicable, proof cap...) | `data-service/service/tests/test_scoring.py` | Score formula |
| Regulatory text from the JORF | `data-service/service/tests/fixtures/JORFTEXT000054977578.xml` | Regulatory watch import |
| Demo organization with a story of progress, real files with validity dates | `php bin/console app:seed-demo` (tested by `SeedDemoCommandTest`) | Manual tests, demos, acceptance |
| Mocked API answers for the web app | `web/src/lib/api/mocks.ts` | Vitest, Playwright |

**To complete with DATA-01**: a reference answer set on the real questionnaire (`api/config/questionnaire/qhse-v1.json`, still provisional) with the expected score per pillar, written by the data team and checked by a test on both sides.

## 3. Scenarios per user story

Columns: **ID**, **Preconditions**, **Steps**, **Expected result**, **Type** (N = nominal, E = error, P = permission or isolation), **Automated** (the test that covers it, or "manual").

Test names are shortened: `Auth::LoginWithWrongPasswordReturnsGenericError` means the method `testLoginWithWrongPasswordReturnsGenericError` of `api/tests/Controller/AuthControllerTest.php`. E2E tests are given as `file.spec.ts › title`.

### US-01 – Organization and its first administrator (Must)

| ID | Preconditions | Steps | Expected result | Type | Automated |
|---|---|---|---|---|---|
| US01-1 | REGLO team account | Create an organization with its administrator in the back office | Organization and administrator stored, activation e-mail sent | N | `AdminOrganizationController::CreatesAnOrganizationAndItsFirstAdministrator`, `CreateOrganizationCommand::SendsTheActivationEmail`, `admin.spec.ts › the REGLO team goes from the organizations to the accounts` |
| US01-2 | Activation e-mail received | Open the link, choose a password | Account active, login works, the link cannot be used again | N | `Activation::ActivationSetsThePasswordAndAllowsLogin`, `Activation::ALinkCanOnlyBeUsedOnce` |
| US01-3 | An organization exists | Create another one with the same name (other case) or the same e-mail | Refused with a clear message | E | `AdminOrganizationController::RefusesATakenNameOrEmail`, `CreateOrganizationCommand::RejectsAnExistingNameWhateverTheCase` |
| US01-4 | Link older than its validity | Open the activation link | Refused, a new link can be asked | E | `Activation::AnExpiredLinkIsRejected`, `activation.spec.ts › a link without token offers a new link` |
| US01-5 | Client account (not REGLO team) | Call the back office API | Refused | P | `Admin/AdminAccessTest` |
| US01-6 | New client organization | First login of the administrator | Onboarding first; nothing else reachable until the first diagnostic is submitted | N | `Onboarding::TheAdministratorReachesNothingElseUntilTheDiagnosticIsSubmitted`, `onboarding.spec.ts › goes through the four steps before the app` |

### US-02 – Authentication (Must)

| ID | Preconditions | Steps | Expected result | Type | Automated |
|---|---|---|---|---|---|
| US02-1 | Active account | Log in with the right e-mail and password | Session opened, `/api/auth/me` returns the user | N | `Auth::LoginWithValidCredentialsReturnsAToken`, `Auth::MeReturnsTheCurrentUserWithAValidToken` |
| US02-2 | Active account | Log in with a wrong password, then with an unknown e-mail, then with a not activated account | The same generic error each time | E | `Auth::LoginWithWrongPasswordReturnsGenericError`, `Auth::LoginWithUnknownEmailReturnsTheSameError`, `Auth::LoginOfANotActivatedUserReturnsTheSameError` |
| US02-3 | Signed in | Log out, then reuse the token | Token deleted, 401 | N | `Auth::LogoutDeletesTheAccessToken`, `Auth::MeWithUnknownTokenIsUnauthorized` |
| US02-4 | Expired token | Call an API route | 401 | E | `Auth::MeWithExpiredTokenIsUnauthorized` |
| US02-5 | Signed out | Open a private page | Redirected to the login page | P | `login.spec.ts › a private page redirects to the login page` |
| US02-6 | Database access | Read the stored token | Only a hash is stored, the hash is not a valid token | P | `Auth::TokenIsStoredHashed`, `Auth::MeWithTheStoredHashInsteadOfTheTokenIsUnauthorized` |
| US02-7 | Forgotten password | Ask a reset link, set a new password | Same answer whether the account exists or not; the new password works | N/E | `PasswordReset::TheAnswerIsTheSameWhenNoEmailIsSent`, `PasswordReset::ANewPasswordReplacesTheOldOneAndClosesEverySession`, `password-reset.spec.ts` |
| US02-8 | Active account | Fail the login 5 times in a row, then use the right password; same with an unknown e-mail | Blocked with the same message in both cases, for 1, then 5, then 15 minutes; the other accounts still log in | E | `Auth::AnAddressIsBlockedAfterFiveFailuresInARow`, `Auth::AnUnknownAddressIsBlockedInTheSameWay`, `Auth::TheBlockGetsLonger`, `Auth::ASuccessfulLoginForgetsTheFailures` |
| US02-9 | Login blocked | Set a new password from the reset link | The new password works at once | N | `PasswordReset::ANewPasswordLiftsTheBlockOfTheLogin` |

**Known gap**: the limit is per e-mail address only. The login goes through the Next.js server, so the API does not see the IP of the user: a few passwords tried on many addresses are not limited.

### US-03 – Invitation of collaborators (Must)

| ID | Preconditions | Steps | Expected result | Type | Automated |
|---|---|---|---|---|---|
| US03-1 | Administrator | Invite an e-mail with a role | Invitation stored, e-mail sent, shown as pending | N | `Invitation::AnAdministratorInvitesACollaborator`, `Invitation::TheInvitationGivesItsRole`, `team.spec.ts › an administrator sees the team and the pending invitations` |
| US03-2 | Invitation received | Open the link, give the names and a password | The person joins the organization with the role; the link cannot be used again | N | `Invitation::TheInvitedPersonJoinsTheOrganizationAsAMember`, `Invitation::ALinkWorksOnlyOnce` |
| US03-3 | Administrator | Invite an address already registered or already invited | Refused with a neutral message | E | `Invitation::AnAddressAlreadyRegisteredIsRefusedWithANeutralMessage`, `Invitation::AnAddressAlreadyInvitedIsRefused` |
| US03-4 | Expired or unknown link | Open it | Refused, shown as expired | E | `Invitation::AnExpiredLinkIsRefusedAndShownAsExpired`, `Invitation::AnUnknownTokenIsRefused` |
| US03-5 | Member or Reader | Invite, cancel or resend | 403 | P | `Invitation::AMemberCannotInviteNorSeeTheInvitations`, `Invitation::AMemberCannotCancelNorResend` |
| US03-6 | Organizations A and B | A lists, cancels or resends an invitation of B | B's invitations never visible nor changed | P | `Invitation::TheListShowsOnlyThePendingInvitationsOfTheOwnOrganization`, `Invitation::AnInvitationOfAnotherOrganizationCannotBeCancelledNorResent` |
| US03-7 | Administrator | Send more than 20 invitations in one hour | Refused | E | `Invitation::TooManyInvitationsAreRefused` |

### US-05 – Step-by-step diagnostic with saving (Must)

| ID | Preconditions | Steps | Expected result | Type | Automated |
|---|---|---|---|---|---|
| US05-1 | Member, no draft | Answer the first question | A draft starts, the answer is saved | N | `Diagnostic::TheFirstAnswerStartsTheDraftAndAnswersAreSaved`, `diagnostic.spec.ts › starts the diagnostic from the dashboard and answers with the keyboard` |
| US05-2 | Draft started | Change or remove an answer, come back later | The latest answers are kept; all members share one draft | N | `Diagnostic::AnAnswerCanBeChangedOrRemoved`, `Diagnostic::TheMembersOfTheOrganizationShareOneDraft` |
| US05-3 | Draft started | Send a value outside the question, or "not applicable" where not allowed | Refused | E | `Diagnostic::AnInvalidAnswerIsRefused`, `Diagnostic::NotApplicableOnlyWhereTheQuestionAllowsIt` |
| US05-4 | Reader | Answer a question | 403; the Reader can still read | P | `Diagnostic::AReaderConsultsButCannotAnswerNorSubmit` |
| US05-5 | Organizations A and B | A reads B's draft | Never visible | P | `Diagnostic::AnotherOrganizationNeverSeesTheDraft` |
| US05-6 | Questionnaire | Load it | It has the four QHSE pillars | N | `Diagnostic::TheQuestionnaireHasTheFourQhsePillars` |

### US-06 – Submission, score and result per pillar (Must)

| ID | Preconditions | Steps | Expected result | Type | Automated |
|---|---|---|---|---|---|
| US06-1 | Every mandatory question answered | Submit | Answers and questionnaire sent to the data service, score stored, new draft possible | N | `Diagnostic::SubmittingSendsTheAnswersAndTheQuestionnaireThenStoresTheScore`, `Diagnostic::AFullDiagnosticIsSubmittedThenANewDraftCanStart` |
| US06-2 | Result available | Open the result | Global score, score per pillar, maturity, priority actions, the same data as a table | N | `diagnostic.spec.ts › shows the score of the latest diagnostic, also as a table` |
| US06-3 | A mandatory question without answer | Submit | Refused with the missing questions | E | `Diagnostic::SubmittingNeedsEveryMandatoryAnswer` |
| US06-4 | Data service down | Submit | Clear error, the draft is kept | E | `Diagnostic::WhenTheScoreCannotBeComputedTheDraftIsKept` |
| US06-5 | Organizations A and B | A reads B's result | Never visible; a Reader of B sees it | P | `Diagnostic::AnotherOrganizationNeverSeesTheResultButAReaderDoes` |
| US06-6 | Reference answers | Compute the score | All maximum = 100, all minimum = 0, not applicable excluded, proof cap, maturity levels, same input gives the same result | N | `test_scoring.py` (`tout_au_maximum_donne_100`, `tout_au_minimum_donne_0`, `non_applicable_exclu_du_calcul`, `regle_de_preuve_plafonne_sans_justification`, `niveaux_de_maturite`, `resultat_deterministe`) |
| US06-7 | Second diagnostic submitted | Open the result | The previous score is shown for the trend | N | `Diagnostic::TheResultShowsThePreviousScoreForTheTrend` |

### US-09 – Actions: creation, assignee, status (Must)

| ID | Preconditions | Steps | Expected result | Type | Automated |
|---|---|---|---|---|---|
| US09-1 | Member | Create an action for another member | Stored; the assignee gets an e-mail | N | `Action::AMemberCreatesAnActionAndTheAssigneeIsToldByEmail`, `actions.spec.ts › creates an action from a priority action of the result, with the keyboard` |
| US09-2 | Action created | The assignee moves the status | One step at a time, history kept (who, when) | N | `Action::TheAssigneeMovesTheStatusOneStepAtATimeAndItIsKept`, `actions.spec.ts › opens an action of the plan and sees its history` |
| US09-3 | Member | Create with an empty title, a date in the past... | Refused with a message per field | E | `Action::AnInvalidActionIsRefusedWithAMessagePerField` |
| US09-4 | Action | Jump two statuses | Refused | E | `Action::AStatusThatIsNotTheNextOrPreviousStepIsRefused` |
| US09-5 | Organizations A and B | Assign an action of A to a user of B | Refused | P | `Action::AnActionIsNeverGivenToSomeoneOfAnotherOrganization` |
| US09-6 | Reader | Create, edit or delete an action | 403; the Reader can still read | P | `Action::AReaderConsultsButNeverWrites` |
| US09-7 | Member who is not the assignee | Move the status | Refused; only the assignee or an administrator can | P | `Action::OnlyTheAssigneeOrAnAdministratorMovesTheStatus` |

### US-11 – Secure upload of evidence (Must)

| ID | Preconditions | Steps | Expected result | Type | Automated |
|---|---|---|---|---|---|
| US11-1 | Member | Upload a PDF, image or office file | Stored outside the public folder under a random name | N | `Document::AcceptedFormatsAreKept`, `Document::TheFileIsKeptUnderARandomNameOutsideThePublicFolder`, `documents.spec.ts › deposits a document` |
| US11-2 | Member | Upload an executable renamed `.pdf` | Refused: the real type is checked, not the extension | E | `Document::OtherFilesAreRefusedWhateverTheirExtension`, `documents.spec.ts › refuses a format, and shows why the server refused a file` |
| US11-3 | Member | Upload exactly 20 MB, then 20 MB + 1 byte | The first accepted, the second refused with a clear message | E | `Document::AFileOfExactly20MegabytesIsAccepted`, `Document::OneByteMoreIsRefusedWithAClearMessage` |
| US11-4 | Organizations A and B | A downloads or deletes a document of B | Not found | P | `Document::AnotherOrganizationsDocumentIsNeverFoundNorDeleted`, `Document::AnotherOrganizationAndAnonymousVisitorsNeverSeeADocument` |
| US11-5 | Reader | Upload or delete | Refused; download allowed | P | `Document::AReaderConsultsAndDownloadsButNeverWrites` |
| US11-6 | Signed out | Download a document | Refused (no public link) | P | `Document::AnonymousRequestsAreRefused` |

### Other stories

The Should and Could stories have their tests in the same folders. Main files:

| Story | API | Web (E2E) |
|---|---|---|
| US-04 Personal data export and erasure | `PersonalDataTest` | `settings.spec.ts` |
| US-07 PDF summary, new diagnostic | `DiagnosticReportTemplateTest`, `DiagnosticHistoryTest` | `diagnostic.spec.ts` |
| US-08 How the score is computed | `DiagnosticReportTemplateTest` | `diagnostic.spec.ts › explains how the score is computed, from the result page` |
| US-10 Action tracking, reminders | `ActionTrackingTest`, `SendActionRemindersCommandTest` | `actions.spec.ts` |
| US-12 Document access and links | `DocumentLinkTest` | `documents.spec.ts` |
| US-13 Trainings | `TrainingControllerTest`, `TrainingCatalogTest` | `trainings.spec.ts` |
| US-15 Regulatory watch | `RegulatoryNewsControllerTest` | `news.spec.ts` |
| US-16 Member roles | `RolePermissionTest`, `MemberControllerTest` | `team.spec.ts` |
| US-18 Validity of documents | `DocumentValidityTest` | `documents.spec.ts` |
| US-19 Audit dossier | `AuditDossierTest` | `documents.spec.ts` |
| US-20 Incident report by QR code | `IncidentReportTest` | `reports.spec.ts` |
| BI-01 Usage statistics | `Admin/AdminStatisticsTest` | `admin.spec.ts` |

## 4. Non-functional scenarios

### Load (TECH-06)

Run on **preprod only**, never on production, after telling the team (preprod is unavailable during the test).

| ID | Scenario |
|---|---|
| LOAD-1 | Log in |
| LOAD-2 | Open the diagnostic (questionnaire and draft) |
| LOAD-3 | Save an answer |
| LOAD-4 | Submit the diagnostic and get the score |
| LOAD-5 | List the actions |
| LOAD-6 | Download a document |

Profile: 20 simultaneous users for 5 minutes, then 50. Measures: response time at the 95th percentile, error rate, CPU and memory of the server (`docker stats`). Targets in section 7.

### Accessibility (RGAA / WCAG 2.1 AA)

| ID | Scenario | Automated |
|---|---|---|
| A11Y-1 | The diagnostic can be answered with the keyboard only | `diagnostic.spec.ts › starts the diagnostic from the dashboard and answers with the keyboard` |
| A11Y-2 | An action can be created with the keyboard only | `actions.spec.ts › creates an action from a priority action of the result, with the keyboard` |
| A11Y-3 | Dialogs open and close with the keyboard | `team.spec.ts`, `admin.spec.ts` |
| A11Y-4 | Charts have a table alternative | `diagnostic.spec.ts › shows the score of the latest diagnostic, also as a table`, `admin.spec.ts` |
| A11Y-5 | Pages work on a phone without sideways scrolling | `navigation.spec.ts › uses a drawer on mobile`, `admin.spec.ts`, `legal.spec.ts` |
| A11Y-6 | No serious or critical axe violation on the main pages | Planned in TECH-07 (`@axe-core/playwright`) |
| A11Y-7 | Key journeys with a screen reader (NVDA or VoiceOver), contrast | Manual, TECH-07 |

## 5. User acceptance tests

Three journeys, done on preprod by 3 to 5 people who did not build the product (marketing, design, relatives), during the acceptance phase. Each tester follows the steps without help, and notes each step with the grid below.

**Journey 1 – A new client gets started**
1. The REGLO team creates the organization and its administrator (back office).
2. The administrator opens the activation e-mail, chooses a password, logs in.
3. They fill in the profile of the organization and answer the whole diagnostic, stopping halfway and coming back.
4. They read the score and the priority actions, then download the PDF summary.
5. They create two actions from the priority actions and assign them.

**Journey 2 – An invited member works on the action plan**
1. The administrator invites a member.
2. The member accepts the invitation and logs in.
3. They find the action assigned to them, move it to "En cours", then "En revue".
4. They upload a document as evidence and link it to the action.
5. They find the documents to renew.

**Journey 3 – Access between organizations is refused**
1. Two organizations, each with its account.
2. With the account of the first one, try to open an action, a document and the result of the second one by changing the address in the browser.
3. With a Reader account, try to create an action and to answer the diagnostic.

**Grid, for each step**

| Field | Values |
|---|---|
| Done without help | Yes / with a hint / no |
| Time | minutes |
| Understood what to do | 1 (not at all) to 4 (right away) |
| Problem seen | free text |
| Severity | Blocking / major / minor (definitions below) |

- **Blocking**: the journey cannot be finished, or data of another organization is visible.
- **Major**: the journey is finished with help or a workaround, or a message is wrong.
- **Minor**: cosmetic, wording, comfort.

Blocking and major problems are fixed before the end of the acceptance phase; minor ones are planned or written down as known limits. Results go in `docs/acceptance-report.md` (TECH-07).

## 6. Security tests

| What | How | Where |
|---|---|---|
| Tenant isolation | Generic tests on every resource linked to an organization (list, read, change, delete, creation with another organization) and a test that fails if a new entity or resource is not filtered | `api/tests/Tenant` (see CONTRIBUTING.md, "Tenant isolation") |
| Roles | Matrix role × operation (Administrator, Member, Reader, REGLO team) | `RolePermissionTest` and the controller tests |
| Generic errors | Login, invitation and password reset never say whether an account exists | Section 3, US-02 and US-03 |
| Uploads | Real type, 20 MB limit, random name, outside the public folder, download only through the API | Section 3, US-11 |
| Security headers | API and web headers, no violation of the content security policy on the main pages | `api/tests/Security`, `api/tests/Controller/SecurityHeadersTest.php`, `web/e2e/security-headers.spec.ts` (PR #90) |
| Known vulnerabilities | `composer audit`, `npm audit`, `pip-audit` in CI, Trivy on the images, Dependabot | CONTRIBUTING.md, "Dependency scans" (PR #94) |
| Threat model, OWASP checklist | Review before the freeze | CYB-01, CYB-05 |

## 7. Targets and thresholds

| Target | Value | Status |
|---|---|---|
| CI | Every check green before a merge | In place (rulesets) |
| Scenarios | At least 3 per Must story: nominal, error, permission | Met (section 3) |
| E2E | At least one test per critical journey | Met for the journeys of section 5, against the mocked API |
| Coverage of the business code (`api/src`, `web/src/lib`, `data-service/service/reglo_data`) | ≥ 70 % of lines | **To validate**. Not measured yet: needs PCOV or Xdebug in the API test image and `@vitest/coverage-v8` on the web side |
| Response time | 95th percentile < 500 ms, except PDF and score | **To validate**, measured by TECH-06 |
| Error rate under load | < 1 % | **To validate**, measured by TECH-06 |
| Accessibility | No serious or critical axe violation on the main pages | **To validate**, measured by TECH-07 |

## 8. Definition of Done

A card is done only when:

- the acceptance criteria of the card are met;
- unit tests (PHPUnit, Vitest, pytest) and at least one API integration test per new endpoint exist, and one Playwright E2E test for each critical user journey;
- isolation, permission and error cases are tested, not only the happy path; a new resource linked to an organization is in the isolation tests;
- `make lint` and `make test` pass, CI is green, a teammate reviewed the PR;
- the migration is created, `.env.example` and the docs are updated if needed;
- after the merge, it is deployed to preprod and checked by hand.

The pull request template (`.github/pull_request_template.md`) repeats this list as a checklist, with the link of the Trello card.

## 9. When to run what

| Moment | What |
|---|---|
| Before every push | `make lint`, `make test`, `docker compose exec web npx tsc --noEmit`, `CI=1 npx playwright test` (in `web`) |
| Every PR and push to `develop` / `main` | API, web and data service checks; image scan if an image or its dependencies change |
| Every Monday | Image scan, Dependabot PRs |
| Before each deploy | Image scan (a fixable critical vulnerability stops the deploy) |
| After each merge into `develop` | Manual check of the change on preprod |
| Before the freeze (22 January 2027) | Load test (TECH-06), security review (CYB-05) |
| Acceptance (25 January – 12 February 2027) | E2E on preprod, axe, screen reader audit, user tests (TECH-07) |
