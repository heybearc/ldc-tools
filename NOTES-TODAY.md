---
date: 2026-12-22
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- Unlisted is approved. Cancel 1.1.0 Pending Developer Release, then attach build 33.

### Discoveries / Notes
- Apple approved unlisted distribution on 2026-12-22 (case 103037424236). Pricing and Availability shows Unlisted App.
- Version 1.1.0 is still Pending Developer Release and is attached to build 24. TestFlight current build is 33.
- The 1.1.0 page banner says to edit all information, cancel this release. After cancel, status becomes Developer Rejected and the build can change.
- The unlisted App Store URL still 404s because the app is not released. Website iOS install still points at TestFlight.
- Live Processes edit for Monthly PC 01.08 Volunteer Group Creation accepted typing. That question was not finished.
- Shipped v1.66.0. A process task can name the text on its reference link. LIVE is green CT135. STANDBY is blue CT133.
- TestFlight build 33 and Play internal version code 36 are uploaded. The first iOS archive failed on the asset catalog and succeeded on the fastlane retry.
- qa-01 needed `git fetch --tags` before the v1.65.0 baseline resolved. Tailscale had to be brought up so the `prox` jump host worked for MCP deploy.
- Process start JSON still omits `referenceLabel`. The work-items API and the work page include it.

### Decisions to Promote
- None.

### Blockers / Risks
- Do not click Release This Version while 1.1.0 is still on build 24.
- Hub dates stay paused.

### Links / Commands
- https://appstoreconnect.apple.com/apps/6830767824/distribution/ios/version/inflight
- https://apps.apple.com/us/app/ldc-tools/id6830767824
- LIVE http://10.92.3.25:3001
- STANDBY http://10.92.3.34:3001
