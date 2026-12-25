# Quality score and evidence

Measured locally and in GitHub CI on 2026-10-15. The private single-host reference is implemented. Public/network
and real-device acceptance remains external work; this is not an availability or public-service claim.

| Area | Status | Observed evidence |
| --- | --- | --- |
| Consumer boundary | Verified locally | Four npm packages at exact versions, registry-only lockfile entries, verified signatures, frozen install, no source aliases |
| Authorization | Verified locally | Missing identity, room membership, invalid Origin/header/method, bounded issuance/session and fail-closed configuration tests |
| Browser app | Verified locally | All four built pages; denied ICE opens no signaling; native video/chat/hangup and exact accepted file bytes |
| Edge/images | Verified locally | Two app images; actual supplied non-root Traefik; HTTPS/WSS, authenticated ICE, Docker API restrictions and repeatable ACME initialization |
| TURN | Verified locally | UDP/TCP/TLS, REST credentials, wrong/expired auth and blocked loopback/metadata peers; relay-only bytes and ICE restart |
| Complete relay path | Verified locally | Built app fetched ICE credentials and selected relay candidates for video/chat/file transfer through Traefik SNI TURN/TLS |
| Harness/lifecycle | Verified locally | Docs/import/artifact/Compose checks, strict types, structured startup, per-worktree ports, clean shutdown and temporary Docker cleanup |
| Public reachability | Pending external acceptance | Real DNS/ACME/NAT/firewall, mobile/Safari hardware and restrictive networks |

`pnpm check` passed 42 unit/model/request tests plus the native application smoke, builds, types,
lint and repository checks. Coverage over server source (excluding process entrypoint) and the
client ICE boundary: statements **98.31%**, branches **94.42%**, functions **97.43%**, lines **100%**.
The enforced floor is 85% for each metric. These numbers do not cover every UI/controller line.
A deliberate forwarded-payload mutation was caught and restored. No skipped cases or retries
were introduced. Screenshots in `.artifacts/app-call.png` and `.artifacts/app-transfer.png` were inspected.

`pnpm build:images`, `pnpm test:deployment` and `pnpm test:turn:deployment` passed. The TURN
fixture uses temporary self-signed certificates and a test-only loopback exception; production
policy is unchanged. All fixture containers/networks/volumes/credentials were removed. The
actual `pnpm dev` launcher served four routes and ICE API on overridden ports and closed both
ports on shutdown. Frozen install and artifact refresh also passed.

The framework independently passed its full gate, all existing browser regressions and retained
UDP/TCP TURN contract after production assets moved out. No framework API changes were needed.
See the [completed plan](exec-plans/completed/001-bootstrap.md) for the test-first sequence.

The public repository is [peerweavejs/peerweave-deployment-example](https://github.com/peerweavejs/peerweave-deployment-example).
[GitHub CI passed](https://github.com/peerweavejs/peerweave-deployment-example/actions/runs/38757877341)
the complete app gate, both image builds, actual authenticated Traefik HTTPS/WSS and controlled
Coturn UDP/TCP/TLS/SNI checks at commit `ffb27fd1e886a93c116193f89cb13c3a00cdbead`.
Source was committed and pushed; no package publication or production deployment was performed.
Provide production hostnames, credentials, membership, secret/certificate files and external
acceptance evidence using the [deployment guide](webrtc-production.md).

## Rich-app regression ownership (2026-10-15)

This repository now solely owns the four richer Gyral pages and their original browser/model/
protocol regressions. The framework keeps one separate vanilla TypeScript video page. All 126
browser assertion statements across 18 cases were verified unchanged by AST comparison; only
fixture paths, explicit development room memberships and the ICE API proxy changed. The three
existing model/protocol files match byte-for-byte. No app runtime source, packaged library or
production deployment configuration changed.

The updated `pnpm check` passed all 42 unit/model/request cases, all 18 migrated browser cases,
and the built native app smoke. Browser checks include the four routes in both themes across
Chromium, Firefox and WebKit, mobile layout, keyboard navigation, 200% zoom and axe. Coverage
remains the values above. The complete workflow runs these checks before its existing image,
Traefik and Coturn gates. See the [completed plan](exec-plans/completed/003-browser-regressions.md).

## Gyral 0.3.7 upgrade (2026-10-28)

`@gyral/core` and `@gyral/testing` moved from 0.3.6 to 0.3.7 with no app source change. `pnpm check`
passed all 42 unit/model/request cases, all 18 browser cases and the built app smoke, with the
coverage values above unchanged. Image and Docker deployment checks were not rerun for this
dependency change. See the [completed plan](exec-plans/completed/004-gyral-0.3.7.md).

## Gyral 0.3.8 upgrade (2026-10-29)

`@gyral/core` and `@gyral/testing` moved from 0.3.7 to 0.3.8. The Vite config uses `gyral()`,
the page runtime supplies its drivers as a list typed by each page's token, and the transfer
page's file parser uses `on()`. `pnpm check` passed all 42 unit/model/request cases, all 18
browser cases and the built app smoke, with the coverage values above unchanged. The image build
and both Docker deployment checks passed. With Gyral's development checks forced on, no view
rendered differently when skipped. Built JavaScript and CSS grew by 842 bytes gzipped. See the
[completed plan](exec-plans/completed/005-gyral-0.3.8.md).

## Relay departure fix (2026-12-23)

The relay discards signals that cross a peer's departure instead of rejecting them. Lint, repository
checks, build, types, all 43 unit/model/request cases, all 18 browser cases, the built app smoke,
the image build and both Docker deployment checks passed. The WebKit layout case ran in Playwright's
container because the host lacked its libraries. The Docker checks ran one at a time from a copy
with normal file modes: files checked out as `600` cannot be read by the non-root containers. Remote
CI has not run. See the [completed plan](exec-plans/completed/006-relay-peer-departure.md).

## Dependency refresh (2026-12-23)

`pnpm audit` went from three advisories, one critical, to none. All 43 unit/model/request cases, all
18 browser cases, the built app smoke, the image build and both Docker deployment checks passed with
coverage unchanged. No test, assertion or deadline changed. The WebKit layout case again ran in
Playwright's container. See the [completed plan](exec-plans/completed/007-dependency-refresh.md).

## Automated updates and session limit (2026-12-23)

Dependabot now proposes weekly npm, Docker, Compose and GitHub Actions updates. That required
two changes:

- `apps/web/package.json` names the vendored archives. Dependabot downloads only archives named
  there, and in a simulated run its lockfile update failed without them.
- Dockerfile pins sit directly on `FROM` lines, and Traefik's pin is written on both services
  instead of behind a YAML anchor, because Dependabot cannot reliably rewrite the other forms.

The relay's memory of 64 past sessions per member has its own case, which fails for limits of 63 or
65. All 44 unit/model/request cases, 17 browser cases, the built app smoke, the image build and both
Docker deployment checks passed. The WebKit layout case was left to CI.

## Peerweave from npm (2026-12-25)

The app installs `@peerweave/*` 0.1.0 from npm, which replaces the checked-in archives described in
earlier entries. All 44 unit/model/request cases, 17 browser cases, the built app smoke, the image
build and both Docker deployment checks passed. The WebKit layout case was left to CI; its Chromium
and Firefox parts passed. `pnpm audit` found no advisories and all 145 packages have verified registry
signatures. Coverage: statements 98%, branches 94.3%, functions 97.5%, lines 100%.

In a first run during an image build, two browser cases missed their one-second limit while connecting.
Both then passed five times in a row on the old and the new packages, with overlapping times, and in
the full rerun. No test or limit changed. See the [completed plan](exec-plans/completed/008-npm-packages.md).
