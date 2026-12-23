---
date: 2026-12-23
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- Ship quiet test cleanup when asked. Cancel 1.1.0 Pending Developer Release, then attach build 33.

### Discoveries / Notes
- Quiet test cleanup is on STANDBY blue CT133 at `a684ef2`. LIVE remains v1.66.0 on green CT135 at `3b3d67c`.
- Removed 33 leftover test accounts, 11 matching directory people, and 21 leftover Team chat test messages from the shared database.
- Test work no longer emails the operator or the group. Test chat sends no push and stays hidden from other people until cleanup deletes it.
- qa-01 full suite passed 132, 1 skipped, after the create-user list stayed visible until cleanup. After that run the shared database had no leftover test users, chat, or directory people.
- D-LDC-028: tests clean up after themselves and never notify the group.
- Classified qa-01 testing (D-076) is on STANDBY blue CT133 at `ce54b3a`. Short gate ran 1 test in 42s. LIVE remains v1.66.0 on green CT135 at `3b3d67c`.
- D-076 is promoted into Cloudy-Work `df7bd84` and Site-Work `0b3fafb`. Site suites stay full; docs-only diffs may skip.
- `main` is `b6ca7bf` with a Cloudy-Work submodule pin. STANDBY is still `ce54b3a`.

### Decisions to Promote
- D-LDC-028 recorded in repo `DECISIONS.md`.
- D-076 recorded in Cloudy-Work. No new LDC-only decision.

### Blockers / Risks
- Quiet test cleanup and the classified short gate are not LIVE until a ship. LIVE still runs the previous notification code.
- Do not click Release This Version while 1.1.0 is still on build 24.
- Hub dates stay paused.

### Links / Commands
- https://appstoreconnect.apple.com/apps/6830767824/distribution/ios/version/inflight
- https://apps.apple.com/us/app/ldc-tools/id6830767824
- LIVE http://10.92.3.25:3001
- STANDBY http://10.92.3.34:3001
