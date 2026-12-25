---
date: 2026-12-25
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- Check App Store review with `/store-review`. Release This Version only when asked. Hub dates stay paused.

### Discoveries / Notes
- `/ship /sync` released v1.67.0. LIVE is blue CT133 and STANDBY is green CT135, both `7f7c3a7`.
- qa-01 full suite passed 70, 1 skipped, plus `generated-release-my-work-request.spec.ts`.
- iOS build 34 is on TestFlight. Android version code 37 is on the Play internal track.
- App Store 1.1.0 is Pending Developer Release on build 33. Listing review is still that build. Release stays manual.
- Admin user list now returns `canRequestWork`, so the grant stays visible after reload.

### Decisions to Promote
- None. D-LDC-029 and D-LDC-030 were already recorded.

### Blockers / Risks
- Do not click Release This Version unless asked.
- Hub dates stay paused.

### Links / Commands
- https://appstoreconnect.apple.com/apps/6830767824/distribution/ios/version/inflight
- https://github.com/heybearc/ldc-tools/releases/tag/v1.67.0
- LIVE http://10.92.3.34:3001
- STANDBY http://10.92.3.25:3001
- https://blue.ldctools.com
