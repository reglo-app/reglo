## Trello card
<!-- Paste the card link, e.g. https://trello.com/c/xxxxxxxx -->
Trello card:

## Description
<!-- What was done and why, in 2-3 lines -->

## Affected components
- [ ] api
- [ ] web
- [ ] data-service

## Checklist
- [ ] Acceptance criteria of the user story are met
- [ ] Tests added or updated: unit tests, an API integration test per new endpoint, an E2E test if a critical journey changed (see `docs/test-plan.md`)
- [ ] Error and permission cases tested, not only the happy path
- [ ] Isolation tested: new organization data uses `OrganizationOwnedInterface` and is in `TenantIsolationTest` (or not applicable)
- [ ] Lint and tests pass locally
- [ ] No secret or sensitive data in the code
- [ ] Documentation updated if needed (README, .env.example)
- [ ] Trello card moved to "En revue (PR)"

## Screenshots (if the UI changed)
