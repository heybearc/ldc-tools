---
date: 2026-12-24
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- Ship STANDBY `4182ce1` when asked. Check App Store review with `/store-review`. Leave 1.1.0 in review.

### Discoveries / Notes
- Store listing review is `/store-review`. `/ship` still uploads TestFlight and Play internal only. D-LDC-029.
- Process edit, New process form, assigned-only My Work, and CG requests are on STANDBY blue CT133 at `4182ce1`. LIVE remains v1.66.0 on green CT135 at `3b3d67c`.
- Migration `20261223_can_request_work` applied on STANDBY. qa-01 full suite 69 passed, 1 skipped.
- D-LDC-030: My Work is assigned work, and CG or a granted account can send a request without becoming Personnel.
- The installed phone app still talks to LIVE, so the mobile screens wait for a ship and the next store build.

### Decisions to Promote
- D-LDC-029 and D-LDC-030 recorded in repo `DECISIONS.md`.

### Blockers / Risks
- STANDBY work is not LIVE until a ship. Phone screens need a later store build after that ship.
- Do not click Release This Version while 1.1.0 is Waiting for Review. Release only after approval and only when asked.
- Hub dates stay paused.

### Links / Commands
- https://appstoreconnect.apple.com/apps/6830767824/distribution/ios/version/inflight
- https://apps.apple.com/us/app/ldc-tools/id6830767824
- LIVE http://10.92.3.25:3001
- STANDBY http://10.92.3.34:3001
- https://blue.ldctools.com
