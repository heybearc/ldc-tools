---
date: 2026-12-25
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- Play closed testing. Listing draft is saved. Send for review only when asked. Hub dates stay paused.

### Discoveries / Notes
- `/ship /sync` released v1.67.0. LIVE is blue CT133 and STANDBY is green CT135, both `7f7c3a7`.
- qa-01 full suite passed 70, 1 skipped, plus `generated-release-my-work-request.spec.ts`.
- iOS build 34 is on TestFlight. Android version code 37 is on the Play internal track.
- App Store 1.1.0 is Pending Developer Release on build 33. Listing review is still that build. Release stays manual.
- Admin user list now returns `canRequestWork`, so the grant stays visible after reload.
- App Store 1.1.0 build 33 is Ready for Sale. Unlisted URL opens. Website iOS install is v1.67.1.
- LIVE is green CT135 at `5c12fe8`. STANDBY is blue CT133 at `e32674c`. `main` is `3abc88a`.
- Play Console is signed in as `cory@cloudigan.com` on Cloudigan Team. Dashboard setup is 11 of 12.
- Play listing contact is `help@cloudigan.com`. `ldctools@cloudigan.com` is the app mailbox.
- Default store listing draft is saved: name, short and full description, icon, feature graphic, and three 9:16 screenshots on phone, 7-inch, and 10-inch. Listing is not sent for review. Dashboard setup stays 11 of 12 until that review send.
- Play assets are in `/tmp/ldc-play-assets/`. Website Android install still uses the old closed-test URL.

### Decisions to Promote
- None. D-LDC-029 and D-LDC-030 were already recorded. Listing contact `help@cloudigan.com` is the chosen store email for this listing.

### Blockers / Risks
- Play listing is a saved draft. Do not send it for review unless asked.
- Do not promote Play to production unless asked.
- Do not change the website Android install URL until the closed-test opt-in link works.
- Hub dates stay paused.

### Links / Commands
- https://appstoreconnect.apple.com/apps/6830767824/distribution/ios/version/inflight
- https://play.google.com/console/u/0/developers/6383090753545118819/app/4973782195708885459/app-dashboard
- https://apps.apple.com/us/app/ldc-tools/id6830767824
- https://github.com/heybearc/ldc-tools/releases/tag/v1.67.0
- LIVE http://10.92.3.25:3001
- STANDBY http://10.92.3.34:3001
- https://green.ldctools.com
