---
purpose: Archive of rolled daily notes
---


## 2026-10-26

_Rolled from NOTES-TODAY.md_

---
date: 2026-10-26
purpose: Scratchpad for today's discoveries (promote on /end-day)
---

## Today

### Focus
- Resume ldc-tools → Trade Leadership Directory v1 (CG 01.12)

### Discoveries / Notes
- CT133 on **prox2**, CT135 on **prox1**; blue IP **10.92.3.34** (D-068); DB VIP **.23**
- HAProxy `is_ldc_green` bug fixed earlier today
- Oversight directory reads **User** + `TradeTeamOversight` / `TradeCrewOversight` (not VolunteerRole alone)
- Import: Site/Civil ↔ Sitework/Civil alias; created missing crews (LV, rough-in, Masonry, Stucco/EIFS)
- 193/195 imported; Hart + Miller-Sieving still need trade; bare TC Support → TT Support fallback

### Decisions to Promote
- D-068 (already in Cloudy-Work)
- Product thesis: team reference directory first; BA remains SoR for appointments

### Blockers / Risks
- Headshot decision open (source/storage TBD)
- Inferred household trades need human review

### Links / Commands
- STANDBY: http://10.92.3.25:3001
- LIVE: http://10.92.3.34:3001 / https://ldctools.com
- Overview: `/trade-teams/overview`

## 2026-10-27

_Rolled from NOTES-TODAY.md_

---
date: 2026-10-27
purpose: Scratchpad for today's discoveries (promote on /end-day)
---

## Today

### Focus
- Finish directory headshots; explain 210 vs 190

### Discoveries / Notes
- Hub list is 210 profiles. Oversight import is 195 rows / 190 people. All 190 have photos.
- 20 not imported (Other Roles only): Behra x2, Clark, Conner, Holley, Kaminski, Leach, Merritt x2, Perry x2, Plummer x2, Reed x2, Seavers x2, Thompson, Welch x2.
- Hart + Miller-Sieving are TT Support on placeholder team TBD.
- Headshot files live on both nodes under `/var/lib/ldc-tools/directory-photos`, not in git.
- Display code is on STANDBY (`9358935`). Later commits are docs only.

### Decisions to Promote
- v1 directory is trade oversight only. Other Roles stay out until asked.

### Blockers / Risks
- ~9 no-crew TC Support rows still parked as TT Support on an inferred team.
- Inferred household trades still need a human pass in the UI.

### Links / Commands
- STANDBY: http://10.92.3.25:3001/trade-teams/overview
- LIVE: http://10.92.3.34:3001 

## 2026-10-27

_Rolled from NOTES-TODAY.md_

---
date: 2026-10-27
purpose: Scratchpad for today's discoveries (promote on /end-day)
---

## Today

### Focus
- Ship the trade directory as v1.28.0

### Discoveries / Notes
- v1.28.0 is LIVE green CT135 and synced to blue CT133, both `fe08a8c`
- qa-01 short gate plus the directory edit test passed against https://green.ldctools.com
- Empty duplicate trades were deactivated in the shared database, so LIVE and STANDBY both lost those cards
- Site/Civil remains, with no people and no twin
- qa-01 standby detection looks for HAProxy CT136 on prox1 and does not find it

### Decisions to Promote
- An end date deactivates that oversight assignment and keeps the person listed until a replacement in the same role has a start date

### Blockers / Risks
- Inferred household-trade and no-crew rows still need a human pass
- URGENT open feedback: 0

### Links / Commands
- LIVE: https://ldctools.com
- STANDBY: https://blue.ldctools.com
- Release: https://github.com/heybearc/ldc-tools/releases/tag/v1.28.0

## 2026-11-30

_Rolled from NOTES-TODAY.md_

---
date: 2026-10-30
purpose: Scratchpad for today's discoveries (promote on /end-day)
---

## Today

### End of day (2026-11-30)
- SSH to `ldc` and `ldc-staging` works with `~/.ssh/homelab_root` through `ProxyJump prox`.
- Added a LAN route for `10.92.3.0/24` via `10.92.0.1`. It does not survive a reboot.
- MCP deploy to STANDBY blue CT133 succeeded (`main`, `fbf033b`). Health check passed. LIVE stays green CT135. No traffic switch.
- The first deploy that evening restarted GREEN because HAProxy was unreachable.
- Hub dates stay paused.

### Mid-day (2026-11-27, v1.57.0 live)
- Shipped v1.57.0 (`e00a5c6`). LIVE green CT135. STANDBY blue CT133 synced. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.57.0
- Directory adds do not create sign-in accounts. 188 invited directory users were removed. Volunteers and oversight stayed. Work mail goes to Personnel. Release checks email the operator only.
- qa-01 full suite passed on standby before the switch, plus the directory-account test.
- iOS build 23 is on TestFlight. The archive retries actool until Assets.car exists, then writes the icon plist. Android version code 26 was already on the Play internal track.
- MCP could not see green over SSH, so HAProxy was reloaded directly. `ldctools.com` uses `ldc-tools-green`. Backup `haproxy.cfg.bak-ldc-157`.
- Open urgent feedback: not rechecked. Hub dates stay paused.
- Next: new chat.

### Mid-day (2026-11-27)
- LIVE is still v1.55.1 on blue CT133. STANDBY green CT135 is `537a264` (http://10.92.3.25:3001).
- Android 1.1.0 version code 26 uploaded to the Play internal track. Commit `537a264`.
- iOS archive still fails. xcodebuild's actool never finishes the catalog handshake. Build number stayed 19. No TestFlight upload.
- Writing the remote handshake unblocks a standalone actool. The Xcode-spawned ibtoold waits in the error forwarder and never reads it.
- Traffic was not switched. v1.56.0 is not tagged.
- Open urgent feedback: 0. Hub dates stay paused.
- Next: retry the iOS lane only, then tag, switch, and sync.

### Mid-day (2026-11-27, hard budget)
- LIVE is still v1.55.1 on blue CT133. STANDBY green CT135 is `dd933f4` (http://10.92.3.25:3001).
- References on the website and the phone. Whole group gets email, phone, and browser alerts when work is waiting. Assignee gets the same when someone else assigns them.
- Work mail goes through Cloudigan Mail. From is LDC Admin Team at noreply@cloudigan.com. The old To line was the saved Gmail mailbox.
- qa-01 full suite 112 passed on that standby build, plus the reference and work-alert tests.
- v1.56.0 notes are `34f5487` on main. Not deployed. Not tagged.
- iOS archive failed. actool hung. No TestFlight upload. Android not started. Traffic not switched. iOS build 19. Android version code 25.
- Open urgent feedback: 0. Hub dates stay paused.
- Next: new chat. Retry the iOS lane, then Android, then finish `/ship` and `/sync`.

### Mid-day (2026-11-25)
- Shipped v1.55.1 (`d882a1a`). LIVE blue CT133. STANDBY green CT135 synced at `1f5318d` (same version). Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.55.1
- Chat fills the window. A web address in a message is a link. Pasting a linked title keeps the address.
- qa-01 directory gate plus the chat-link test passed on standby before the switch.
- iOS build 19 is on TestFlight. Android version code 25 is on the Play internal track.
- The icon-catalog helper no longer opens the pipe. That open made AssetCatalogAgent abort. A stuck compile is still recycled.
- No shared reference library. Chat and a task reference link are not a team link list. Announcements are admin-only.
- Open urgent feedback: 0. Hub dates stay paused.
- Next: new session before a reference library.

### Mid-day (2026-11-19)
- Shipped v1.55.0 (`0d744bf`). LIVE blue CT133. STANDBY green CT135 synced. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.55.0
- A task shows Start, then Finished. A new assignee, an edit of the assignee, or a claim clears the start. Return to the pool already did. Finished is refused until Start.
- qa-01 full suite 109 passed, plus the start test, before the switch. The schema change forced the full suite.
- iOS build 17 is on TestFlight. Android version code 24 is on the Play internal track.
- Chat no longer jumps when a refresh finds nothing new.
- Open urgent feedback: 0. Hub dates stay paused.
- Next: new session before the next slice.

### Mid-day (2026-11-18, hard budget)
- Shipped v1.54.2 (`7edec05`) and v1.54.3 (`8c1c190`). LIVE green CT135. Tags on GitHub.
- Work list can filter by project, Overdue, and Email off.
- Decision D-LDC-018: the button is Start, then Finished. Admin, overseer, assistant, claimer, or assignee. Support only if the work is theirs. Status stays OPEN or DONE. `startedAt` is the start time.
- Chat polls no longer rebuild the thread or scroll the page when nothing new arrived.
- `d38ccb2` is on STANDBY blue CT133 (http://10.92.3.34:3001). Migration applied. Not shipped. Installed phones still show Done until the next store build.
- Urgent feedback was not rechecked. Hub dates stay paused.
- Next: new chat. Test Start then Finished on standby, then `/ship`.

### Mid-day (2026-11-17, v1.54.1 live)
- Shipped v1.54.0 (`d293de5`) then v1.54.1 (`e6b7385`). LIVE green CT135. STANDBY blue CT133 synced at `e6b7385`. Tags https://github.com/heybearc/ldc-tools/releases/tag/v1.54.0 and https://github.com/heybearc/ldc-tools/releases/tag/v1.54.1
- Signed-in users install from the footer. Badges are Download on the App Store and Get it on Google Play. The same badges are on the Mobile app page.
- iOS stays TestFlight build 16: https://testflight.apple.com/join/U1qScvxu. Android stays version code 23: https://play.google.com/apps/test/com.ldctools.mobile/23. No new store upload.
- qa-01 directory gate plus the mobile-install test passed on standby before the v1.54.1 switch. The first run matched an announcement heading; the test now requires the exact page title.
- Urgent feedback was not rechecked. Hub dates stay paused.
- Next: new session before the next slice.

### Mid-day (2026-11-17, v1.53.0 live)
- Shipped v1.53.0 (`d0793d4`). LIVE green CT135. STANDBY blue CT133 synced at `1ce5f63`. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.53.0
- qa-01 full suite 104 passed, plus the announcement-link test, on green before the switch. The first two gate runs failed and were fixed.
- iOS build 16 is on TestFlight. Android version code 23 is on the Play internal track. Play does not email new testers; send the opt-in link.
- Announcements are global or one construction group and can include an https link. Role targeting is no longer saved.
- Forgot password emails a one-time link. The screen does not say whether the address has an account.
- Urgent feedback was not rechecked. Hub dates stay paused.
- Next: new session before the next slice.

### Mid-day (2026-11-17)
- Shipped v1.51.0 (`2b5fa31`). LIVE blue CT133. STANDBY green CT135 was synced at `0d9d4eb`. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.51.0
- qa-01 admin gate plus the work-edit test passed on standby before the switch.
- iOS build 14 is on TestFlight. Android version code 21 is on the Play internal track.
- An administrator, a Personnel Contact or Assistant, or the submitter can edit a task. A deadline is labeled as the due date.
- Decision: keep the requestor completion email and the help email to Personnel Contact and Assistant. Do not email the group when work is added. A later phone alert should go only to the assignee.
- `6abd487` removes a task, edits or removes a project date, and drops the Trade teams dashboard card. On STANDBY green CT135. Not shipped.
- Urgent feedback was not rechecked. Hub dates stay paused.
- Next: new session before the next slice.

### Mid-day (2026-11-16, v1.50.0 live)
- Shipped v1.50.0 (`0c16ce8`). LIVE green CT135. STANDBY blue CT133 synced. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.50.0
- qa-01 admin gate plus the publish-date test passed on standby before the switch.
- iOS 1.1.0 build 13 uploaded to TestFlight. Android version code 20 uploaded to the Play internal track.
- Phone Help is a topic list of articles. Work and processes show a publish date and sort Newest or Oldest.
- A finished task emails its title. “Crew request completed” is only for a crew request.
- FB-016 is resolved. A photo save no longer checks the overseer limit when the role and crew stay the same. Siding still has two active overseers.
- Urgent feedback was not rechecked. Hub dates stay paused.
- Next: new session before the next slice.

### Mid-day (2026-11-14, v1.49.1 live)
- Shipped v1.49.1 (`5b4023f`). LIVE blue CT133. STANDBY green CT135 synced. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.49.1
- qa-01 directory gate and the chat picker test passed on standby before the switch.
- iOS 1.1.0 build 12 uploaded to TestFlight. Android version code 19 uploaded to the Play internal track.
- actool no longer waits forever: the watcher opens the catalog handshake, and a stuck actool is killed so the archive retries once.
- Chat starts from New chat. The conversation list does not show the whole Personnel team.
- Open urgent feedback: 0. Hub dates stay paused.

### Mid-day (2026-11-14, ship stopped)
- Chat starts from New chat: search or the person list. The conversation list no longer shows the whole Personnel team.
- qa-01 gate passed on https://blue.ldctools.com. Directory gate plus `generated-release-chat-picker.spec.ts`. The first picker test failed because it counted conversation buttons. The rerun passed.
- v1.49.1 notes are on main (`79c68ff`). No GitHub tag. LIVE stays v1.49.0 on green CT135.
- iOS archive hung in actool after the handshake pipes were already open. Build 12 was not uploaded. `app.json` is still build 11. Android was not started. Traffic was not switched. Sync was not run.
- Next: rerun `npm run release:ios`, then Android, then tag, deploy standby, and switch.

### Mid-day (2026-11-14, v1.49.0 live)
- Shipped v1.49.0 (`6ed30e6`). LIVE green CT135. STANDBY blue CT133 synced. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.49.0
- qa-01 full suite 98 passed, plus the generated process test. The first gate failed because port 443 on `10.92.3.3` was closed; the rerun passed.
- iOS 1.1.0 build 11 uploaded to TestFlight. Android version code 18 uploaded to the Play internal track. The actool pipe deadlock is unblocked by `mobile/scripts/hold-asset-catalog-pipes.py`.
- Live chat had been listing 206 CG 01.12 accounts. The Personnel team is 15 people. That list is what v1.49.0 serves.
- Open urgent feedback: 0. Hub dates stay paused.
- Next: new session before the next slice.

### Mid-day (2026-11-12, ship stopped)
- Process templates stay drafts until published. Schedule is one time through yearly, or custom. Standalone or project. One work item per start.
- qa-01 full suite 98 passed on GREEN, plus the generated process test. Empty requestor email was hidden by the release-check filter. Fixed in `f927b88` on STANDBY.
- v1.49.0 notes are on main (`1ab944e`). No tag. That commit is not on STANDBY. LIVE stays v1.48.8 on blue CT133.
- iOS archive hung twice in actool. Builds 11 and 12 were not uploaded. `app.json` is build 10. Android was not started. Traffic was not switched. Sync was not run.
- Open urgent feedback: 0. Hub dates stay paused.
- Next: rerun the iOS lane, then Android, tag, deploy, switch, and sync. New session before the next slice.

### Mid-day (2026-11-11, personnel search and chat)
- Shipped v1.48.8 (`df42264`). LIVE blue CT133. Completion email stays off after a shift-select. qa-01 directory and volunteers gate plus the email-off test passed.
- Project assign is a search. Check several Personnel people, then assign them together (`c8fe9a2`). Checked on STANDBY: two names, then Assign 2 people.
- Chat no longer lists the directory. Message one person and team chat are the Personnel team only (`81ff84c`). STANDBY search showed 15 people, not 205.
- STANDBY green CT135 is `81ff84c`. LIVE stays v1.48.8. Not switched.
- Urgent feedback was not rechecked. Hub dates stay paused.
- Next: test https://green.ldctools.com, then `/ship`. New session before the next slice.

### Mid-day (2026-11-11, assign and chat)
- Project assign lists every Personnel person, including invited accounts (`6c4a93f`). The system menu was hiding names past the first screen.
- Chat lists every person. Team chat is first and a message there goes to the whole group (`15ba2b3`).
- Notifications failed until the service worker was active. Refresh STANDBY and turn them on again.
- The long console trace is the 1Password extension. One app line: Mark Stoner's directory photo returns 404.
- STANDBY blue CT133 is `15ba2b3`. LIVE stays v1.48.7 green CT135. Not switched.
- Urgent feedback was not rechecked. Hub dates stay paused.
- Next: test https://blue.ldctools.com, then `/ship`. New session before the next slice.

### Mid-day (2026-11-11, phone format and QA tasks)
- Shipped v1.48.6 (`8220ede`) then v1.48.7 (`962eeb0`). LIVE green CT135. STANDBY blue CT133 is `2ca911f`.
- v1.48.6: created accounts stay listed, several can be invited, Add person includes Personnel. v1.48.7: phone numbers show as (555) 555-5555 and a partial number is rejected.
- Invitations send by SMTP as LDC Tools `<no-reply.ldctools@gmail.com>` through `corya1992@gmail.com`. Gmail Sent does not keep a copy. `mecoj@hotmail.com` has an expired invitation and was never sent.
- Deleted 3 QA work items and 3 QA process templates. Lists that skip a "QA " title are on STANDBY only.
- Open urgent feedback: 0. Hub dates stay paused.
- Next: `/ship` the QA-task hide. New session before the next slice.

### Mid-day (2026-11-11, accounts)
- Shipped v1.48.5 (`99313b9`). LIVE green CT135. STANDBY was synced to blue, then blue CT133 took `ec017c7`. qa-01 full suite 95 passed, plus the create-user test.
- Create User was sending organizational roles. Prisma rejected them. The form now offers User, Admin, Super Admin, or Read Only.
- A created account with a password was missing from Accounts. The list now includes those accounts. Several rows can be edited, and an account that was never emailed can be invited.
- Directory Add person Place now includes Personnel and Construction group, then the trades. Checked on STANDBY.
- Open urgent feedback: 0. Hub dates stay paused.
- Next: `/ship` so live has the accounts list and Personnel place. New session before the next slice.

### Mid-day (2026-11-11)
- Shipped v1.48.4 (`1683f98`). LIVE blue CT133. STANDBY was synced, then green CT135 took `fd1d11b`. qa-01 full suite 94 passed, plus the sign-in logo test.
- Signed-out `/logo.svg` was redirected to sign-in, so the logo was a blank circle. Public files now load without a session.
- The release gate writes QA rows into the shared database. The old rows and the v1.48.4 leftovers are deleted. Available work is 174 open crew requests.
- Release tests now delete QA work, processes, and chat when they finish. That code is on STANDBY only.
- A claimed task still shows the Claimable tag. Sort stays by due date. Not changed.
- Open urgent feedback: 0. Hub dates stay paused.
- Next: `/ship` so live has the test cleanup. New session before the next slice.

### Mid-day (2026-11-09)
- Shipped v1.48.3 (`5b47b4c`). LIVE green CT135. STANDBY blue CT133, synced. qa-01 directory gate plus the phone-feature API test passed.
- Each phone feature has its own Maestro flow. Android emulator: 10/10 passed. iOS was not rerun.
- iOS 1.1.0 build 10 is in App Store Connect. Android version code 17 is on the Play internal track. First iOS archive failed on the asset catalog; the retry uploaded. No icon change.
- How people use the site and the phone is unchanged.
- Urgent feedback was not rechecked. Hub dates stay paused.
- Next: new session before the next slice.

### Mid-day (2026-11-08, ship and phone tests)
- Shipped v1.48.2 (`9d35d12`). LIVE blue CT133. STANDBY green CT135. qa-01 directory and admin gate passed, plus the mail and phone-create tests.
- Undeliverable addresses are not mailed. Phone create permissions match the website.
- iOS 1.1.0 build 8 is in App Store Connect. Android 1.1.0 version code 16 is on the Play internal track. Those lanes were not run again at ship.
- Phone UI tests use Maestro on this Mac (`b2dfbab`). Deployed to STANDBY green CT135. No new container. qa-01 still checks the phone API only.
- iOS Simulator 27.2 is installed. No Android emulator image yet. `mobile/.env.test` is still missing.
- Urgent feedback was not rechecked. Last note: 1 (FB-004, resolved, not closed). Hub dates stay paused.
- Next: `npm run test:phone` after `mobile/.env.test`. New session before the next slice.

### Mid-day (2026-11-08, governance)
- Promoted D-069. `/ship` classifies site, phone, phone API, or docs. A `mobile/` change builds iOS then Android on this Mac. The site still goes to standby.
- Cloudy-Work is `e85b8fa`. The command files were already on `f47d2d4`.
- STANDBY green CT135 has the site fixes (`0e45f7f`, http://10.92.3.25:3001). LIVE stays blue CT133. Not switched.
- No phone binary was built for that mobile diff. Next `/ship` runs both store lanes.
- Urgent feedback was not rechecked. Hub dates stay paused.
- Next: `/ship` when ready. New session before the next slice.

### Mid-day (2026-11-08, later)
- Local Fastlane is on `main` (`5614175`). STANDBY blue CT133 http://10.92.3.34:3001. LIVE stays green CT135. Not switched.
- Android 1.1.0 version code 15 is on the Play internal track. Signed with the existing upload key. Same Play service account as TheoShift.
- Xcode 27.2 is installed. iOS signing is no longer blocked on a missing Xcode.
- Open urgent feedback: 1 (FB-004, resolved, not closed). Hub dates stay paused.
- iOS 1.1.0 build 8 is in App Store Connect. Android 1.1.0 version code 16 is on the Play internal track.

### Mid-day (2026-11-08)
- Phone day-to-day tools and alerts are on `main` (`93497af`). STANDBY blue CT133 http://10.92.3.34:3001. LIVE stays green CT135. Not switched.
- iOS 1.1.0 build 4 is in App Store Connect. Build 5 (badge and lock screen) is queued: `135cc6b2`, submission `d7c6ba9a`. Android Expo builds are used up until 2026-12-01.
- Gmail send works. Completion mail now says when it fails. 37 open crew requests still have the email box off.
- Bugbot: phone create-team and create-project are narrower than the website. Not fixed.
- Directory photo save skips the role limit when the placement is unchanged. Siding still has two active TCOs.
- Open urgent feedback: 0. Hub dates stay paused.
- Next: attach iOS build 5 after Apple processes it. New session before the next slice.

### Mid-day (2026-11-07)
- No code changes since v1.47.0 (`b9733db`). LIVE green CT135. STANDBY blue CT133 is synced.
- Open urgent feedback: 0. Hub dates stay paused.
- Next: a new store build. App Store Connect still has iOS 1.0.3 build 2, which predates delete-account, report, and block.
- `mobile/android/` is a local prebuild and stays untracked. It includes a debug keystore.
- Matt Hirsch’s password reset from Nov 4 is still the open mail follow-up.

### Morning (2026-11-05)
- Shipped v1.47.0 (`b9733db`). LIVE green CT135. STANDBY blue CT133. qa-01 full suite 88 passed, plus the generated store-review test.
- https://ldctools.com/privacy and https://ldctools.com/support are public.
- iOS 1.0.3 build 2 in App Store Connect does not include the new phone screens. A new store build is still required.

### Mid-day (2026-11-04, afternoon)
- Shipped v1.46.2 (`333704c`). LIVE blue CT133. STANDBY green CT135 is synced. qa-01 admin gate plus the generated email test passed.
- Gmail rejected the old app password. The new password is saved. The test was sending a blank password after save. That is fixed.
- Matt Hirsch (`mwhirsch1975@gmail.com`) did not get the 2:11 PM reset. Send it again from User Management.
- iOS 1.0.3 build 2 is submitted. App Store Connect app `6830767824`. Submission finished.
- The emulator red screen was TheoShift’s dev server on port 8081. LDC Tools uses port 8082. No Play Store upload.
- Open urgent feedback: 0. Hub dates stay paused.

### Mid-day (2026-11-04)
- v1.46.1 (`be16844`) is LIVE on blue CT133. STANDBY green CT135 is synced. Phone icon and launch image are centered.
- Apple team is Cloudigan IT Solutions LLC (`S42AL6JZDB`). App ID registration is in progress: description LDC Tools, explicit bundle ID `com.ldctools.mobile`.
- Associated Domains stays off. The app has no universal links.
- iOS build still needs an interactive `eas build --platform ios --profile production` after the App ID exists.
- Open urgent feedback: no new items in this session. Hub dates stay paused.

### Mid-day (2026-11-03, evening)
- Shipped v1.45.1 (`216e247`). LIVE blue CT133. STANDBY green CT135 is `17ddbd4` (chat composer above the keyboard). `main` is `3b66c0d` (Android version code only).
- qa-01 directory gate plus generated chat tests passed before the switch.
- Emulator has 1.0.1 version code 7. Play internal testing has 1.0.1 version code 8 at `/Users/cory/Downloads/ldc-tools-1.0.1-version-code-8.aab`.
- Opt-in works. Download test app returns Item not found. Release is Available to internal testers. No countries editor on that track.
- Open urgent feedback: 0. No new items in this session.
- Apple Developer enrollment is still in process. Hub dates stay paused.
- Start a new chat before the next slice.

### Mid-day (2026-11-03, later)
- Shipped v1.45.0 (`32553ab`). LIVE green CT135. STANDBY blue CT133 synced, including version code `300c4d6`. qa-01 full suite 81/81 plus the work-step tests.
- Claimed work opens for step checkoff, Done, and Return to pool. Phone chat is in the app. Starting a process keeps the project and confirms it.
- Emulator APK 1.0.1 (version code 3): https://expo.dev/artifacts/eas/5yE3xvT9Y5-XxKpJ-36xD1waYzbznOKuqSm6NbINH9A.apk
- Play bundle 1.0.1 (version code 4): https://expo.dev/artifacts/eas/pCB4NpPvFwyJ7AJrmCdEn3xT4T04jAiTEgv22MhUgg0.aab
- Open urgent feedback: 0. No new items in this session.
- Apple Developer enrollment is still in process. Hub dates stay paused.
- Start a new chat before the next slice.

### Mid-day (2026-11-03)
- Shipped v1.44.0 (`2919abf`). LIVE blue CT133. STANDBY green CT135 synced. qa-01 directory gate plus the generated store-app tests passed on standby before the switch.
- Preview APK is installed on the Medium Phone emulator. Server should be `https://ldctools.com`.
- The Play bundle `d3f35b24` predates v1.44.0. Internal testing needs a new app bundle.
- Open urgent feedback: 0. No new items in this session.
- Phone pass of the first store build worked. v1.44.0 adds Available, directory sections, profiles, and the logo.
- Apple Developer application is in process. Google Play Developer account is ready.
- v1.43.0 (`cc8dcde`) was the previous LIVE release.
- Store app 1.0.0 lists Construction group, Personnel, and ancillary with the trade crews. A tablet loads that list once.
- Android APK is built: https://expo.dev/accounts/corya92/projects/ldc-tools/builds/aaff87f3-9a0f-4dca-b0e9-496d2ae734bc
- iOS EAS build cannot sign until Apple enrollment finishes and Expo account `corya92` has a team.
- Bundle ID and Android package are `com.ldctools.mobile`.
- Open urgent feedback: 0.
- Hub dates stay paused. The persons list still has no start or end dates.
- Start a new chat before the next slice.

### Mid-day (2026-10-31)
- Shipped v1.43.0 (`cc8dcde`). LIVE green CT135. qa-01 directory gate plus the generated user-error test passed on standby before the switch.
- Blue STANDBY is `8478d64` (status note after the release). The release commit is `cc8dcde`.
- Tablet: My Work and the directory sit side by side. A phone stays on two tabs. The app is not in the stores.
- An ended session asks you to sign in again. A dropped connection stops the spinner.
- A tablet still calls the home API twice. Unit tests for those messages are not in `npm test`.
- Hub dates stay paused. The persons list still has no start or end dates.
- Open urgent feedback: 0 (no new items in this session). Governance submodule is `15f30eb`.
- Start a new chat before the next slice.

### Focus
- Shipped v1.42.0 (`2351513`). LIVE blue CT133, STANDBY green CT135. qa-01 full suite 74/74 plus the generated mobile test. Phone layout and directory contacts. The Expo app is not in the stores. Hub dates stay paused.
- Shipped v1.41.0 (`16ffef1`). LIVE green CT135, STANDBY blue CT133. qa-01 full suite 72/72 plus the generated chat test. Team chat, My Work, help replies, and finishing several tasks. Hub dates stay paused.
- Shipped v1.40.0 (`9f368a3`). LIVE was blue CT133. qa-01 full suite 71/71. Work uses the header group, a task can have no deadline, and several tasks can be assigned together. Bulk claim was left out.

### Mid-day (checkpoint)
- Persons workbook is on main (`c4b37bf`). Compare tool is `41db3b5`: 211 people, 119 fully listed, 71 left unchanged because a role has no crew.
- No start or end dates in the list, so no assignment was ended.
- qa-01 directory gate passed on STANDBY blue after the v1.41.0 sync.
- Open urgent feedback: 0.
- Governance submodule is `15f30eb`. Context budget blocks the next prompt around 40k tokens.

### Mid-day (evening)
- v1.42.0 is live on blue. Green is synced to `2351513`.
- A new trade or crew person is a directory contact. The phone menu, stacked directory crews, and chat list-then-thread shipped.
- The store app is `mobile/`. It signs in and shows My Work and the directory. It stays portrait. Wide tablet layout is not built.
- Open urgent feedback: 0.
- This session shipped the release. Start a new chat before the next slice.

### Mid-day (after v1.41.0)
- v1.41.0 is live. The notes below described STANDBY before the ship.
- A process is one work item. Steps stay inside it. Done stores a date. Done rows sit in a collapsed section. Bulk select, page size, My Work, and a dashboard summary of assigned work are on STANDBY.
- Help emails only the Personnel Contact and Assistant. Replies and an unread mark stay on the work item. Chat is separate: one team room and direct messages, with browser notifications after Turn on notifications.
- `bethel.jw.org` and `jwpub.org` are never mailed, on crew requests and on help. Crew-request completion email can be turned off on one request or in bulk.
- Open urgent feedback: 0. Chat and the email toggles were not retested in the browser after `8b8291c`.
- The persons list is in the trade leadership workbook. It has current roles and no start or end dates. Incomplete crew roles are left unchanged.

### Mid-day
- Shipped v1.37.0 (`756ef8b`): directory profile from a name; admin name, email, and cancel invitation. Then v1.38.0 (`9f56415`): invite form on User Management and toast confirmations.
- Shipped v1.38.1 (`e384d04`): Resend Invitation failed because it wrote `regionId` and `zoneId` onto `UserInvitation`. qa-01 admin gate passed. Both nodes synced.
- An invited person only gets email from Send invitation email or Resend Invitation, and only when Email Configuration is active. The Invited label also means they have not finished setup.
- The v1.31.0 announcement was still active through 2026-11-12. Dismiss did not stick. Set `isActive` false.
- Open urgent feedback: 0.
- The persons list is in the trade leadership workbook. It has current roles and no start or end dates. Incomplete crew roles are left unchanged.

### Discoveries / Notes
- The form export is `Construction Group 01.12 LDC Crew Update Request(1-212).xlsx` (212 rows). Mapped columns: ID, Your Email, Choose an Action, Your Name, Volunteer Name, Volunteer BA ID, Crew Name, Project Roster Name, Questions or Comments. Four rows have a name and no email. The same form ID is skipped on a later import.
- Shipped v1.36.0 (`7537896`). Admin is a direct link. User management lists this region's Personnel. Super admin and Personnel keep a construction group, so Work and Projects can add items. LIVE green CT135, STANDBY was synced to the same commit.
- CG 01.12 Personnel roster from the hub screenshot is in the shared database, including invited user accounts. New accounts have no password until an admin sets one.
- Personnel, Construction group, and Ancillary names open a profile on STANDBY (`12d9e2b`). Live does not have that until the next ship.
- User management name and email inputs were not bound, so Save reported success and wrote the old values. Cancel invitation is on the row menu for invited users.
- Open urgent feedback: 0.
- Shipped v1.35.0 (`422989e`). Processes start onto the work list. Personnel has its own directory card. Sign-in opens the dashboard. qa-01 full suite 64/64 plus 6 generated tests. LIVE blue CT133, STANDBY green CT135.
- The crew-request spreadsheet is not in the repo. Slice 6 stays unmapped until that file is here.
- Open urgent feedback: 0.
- Shipped v1.33.0 (`9db88f9`). Projects list. Oversight assigns Personnel. qa-01 full suite 61/61.
- Shipped v1.34.0 (`707ae63`). A project date shows on the project and the work list. LIVE green CT135, both nodes were synced on that release before the next slice.
- Processes (`163f0a3`) are on STANDBY blue CT133. Starting a template creates a work item per step, with its explanation. The standby check passed. Not shipped.
- `/help/projects` is no longer a retired route, so the projects help page loads.
- Local `git push` over SSH was denied. The release and process commits went out with `gh` credentials.
- The persons list is in the trade leadership workbook. It has current roles and no start or end dates. Incomplete crew roles are left unchanged.
- Removed 167 volunteer records that were not in the directory and had no login. Removed Dathan Sours and Tobias Torres. Kept the other asked-about accounts.
- Construction group section on CG 01.12: Cory Allen (Contact), Matt Hirsch (Assistant), Amber Allen, Cory L Test, Ruth Hirsch, Kennedy Allen, Amber Williams (Support). Ancillary is empty.
- Support for those five is a volunteer role, not a PersonnelContact row.
- Saving a profile accepts an existing `/api/v1/directory-photos/` path. Zoom is only for a new crop.
- Shipped v1.31.0 (`7bbb610`). LIVE blue CT133, STANDBY green CT135. qa-01 directory+admin gate plus directory-groups tests passed. Docs note `9681859` is after the release and is not on the nodes.
- Hub start and end dates stay paused until the Persons export is back.
- Shipped v1.32.0 (`33baf50`). LIVE green CT135, STANDBY blue CT133. qa-01 full suite 60/60 plus the work-list test passed.
- Projects (`58009bd`) is on STANDBY blue only. The page lists name, number, location, status, start, end, and the Builder Assistant link. Oversight assigns Personnel. Not shipped. 

### 2026-10-28
- Import export alerts were escaped backticks, so the component did not typecheck. Restored real template literals.
- qa-01 standby detection now reads HAProxy CT136 on prox3 (`10.92.0.7`). CT136 is not on prox1. LDC ACL is `is_ldc`; STANDBY is `https://blue.ldctools.com` while green is LIVE.
- Directory toolbar wraps so Export CSV is not clipped. Edit can move a person to any trade, crew, or role. Sisters can only be Support.
- Shipped v1.29.0. LIVE blue CT133, STANDBY green CT135, both `3222e09`. qa-01 full suite 68/68.
- Empty Site/Civil deactivated. The live trade is Sitework/Civil.
- Imported headshots are still the files under directory-photos. Face centering only changed the circle. The app never stored the larger originals.
- Save crops a photo only after it is dragged, zoomed, or replaced. A name-only save leaves the picture alone.
- Shipped v1.30.0. LIVE green CT135, STANDBY blue CT133, both `e11cb3d`. qa-01 directory+admin gate plus the photo-position tests passed.
- No usage watch or alert. Sign-in updates lastLogin and loginCount. Admin health is on demand only.

### Decisions to Promote
- D-LDC-011: a process is one work item. Steps stay inside it.
- D-LDC-012: never mail `bethel.jw.org` or `jwpub.org`.
- D-LDC-013: team chat is a construction-group room plus direct messages. Help stays on the work item.
- D-LDC-010: directory groups plus construction-group work. Oversight assigns projects. Personnel assign tasks. Claimable tasks can be claimed by the team.
- Sisters can only be Support. Mark Sister on each woman; they are not classified automatically.
- The populated trade name is Sitework/Civil. Site/Civil was an empty duplicate.
- Profile photos are framed by hand in the edit form. Save stores that circle. Display does not shift the photo. 

### Blockers / Risks
- 

### Links / Commands
- 

## 2026-12-06

_Rolled from NOTES-TODAY.md_

---
date: 2026-12-01
purpose: Scratchpad for today's discoveries (promote on /end-day)
---

## Today

### Focus
- Ship help resolve, scroll fix, and crew-import completion times.

### Discoveries / Notes
- A help reply does not email the person who asked. Ask for help emails Personnel Contact and Assistant.
- Page jumps came from `overflow-x: clip` on the body. Work, My Work, and chat restore scroll on refresh.
- October crew form IDs 1–212 are finished. Completion times from the October spreadsheet are stored on those 212 rows. No new work items.
- A refreshed form is recognized by completion time, not the response ID.

### Decisions to Promote
- Crew import identity is the form completion time. Response ID remains only when the sheet has no completion time.

### Blockers / Risks
- None for this release. Both nodes run v1.58.0. The October file stays out of the importer.

### Links / Commands
- LIVE blue CT133 http://10.92.3.34:3001
- STANDBY green CT135 http://10.92.3.25:3001
- Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.58.0
- Commits 1406d55, 4f1ab83, 76ed008, 89c7baf 

## 2026-12-07

_Rolled from NOTES-TODAY.md_

---
date: 2026-12-06
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- Shipped v1.58.1. Assign to lists the whole Personnel team.

### Discoveries / Notes
- The old Assign to list was active sign-in accounts only. Amber Allen, Justin Williams, and Lydia Hall are invited. Donzea Jordan is active, with an inactive volunteer record.
- Cory L Test is Personnel Support and has no User row for corylallen@gmail.com.
- qa-01 release gate passed: directory overview plus generated-release-assign-team. The v1.58.0 tag was not on the qa-01 clone; the gate used commit 89c7baf.
- LIVE is green CT135. STANDBY is blue CT133. Both are 8f26dbe. No phone build.

### Decisions to Promote
- D-LDC-020 and D-LDC-021 are recorded.

### Blockers / Risks
- The 10.92.3.0/24 LAN route was down at this checkpoint. SSH to ldc failed with no route to host.

### Links / Commands
- Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.58.1
- LIVE green http://10.92.3.25:3001
- STANDBY blue http://10.92.3.34:3001 

## 2026-12-08

_Rolled from NOTES-TODAY.md_

---
date: 2026-12-07
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- v1.59.0 is LIVE on blue and synced on green. Hub dates stay paused.

### Discoveries / Notes
- Monique Hill received both “Work available” (15:49:50Z) and “Work assigned” (15:50:31Z) for Add Crews to a Project. Both sent to mohill8@gmail.com. That run stays assigned only to her.
- Van Wert Major Reno project people are Monique Hill and Ralphael Hill. A later published process on that project assigns both.
- STANDBY blue CT133 is `d632cf8`. Migration `20261207_work_assignees` applied. Port 3001 health check returned 200. LIVE green was not switched.
- MCP deploy failed at ProxyJump prox (10.92.0.5, no route). Direct SSH to 10.92.3.34 completed the standby deploy. Database backup is pre-migration-20261207_110141.sql.gz.

### Decisions to Promote
- D-LDC-022 is recorded.

### Blockers / Risks
- This Mac cannot reach `10.92.0.5` on the LAN. `prox` in `~/.ssh/config.d/homelab.conf` is Tailscale `100.122.148.128`. Deploys through that jump succeeded.
- Privacy page now says photo library access is asked only to replace a directory photo. Needs a LIVE release before App Store review.
- Screenshot-on-a-process-step was design advice only. Not built.

### Shipped
- v1.59.0 (`f208de2`). qa-01 full suite 118 passed. LIVE blue CT133. STANDBY green CT135. iOS build 24. Android version code 27. https://github.com/heybearc/ldc-tools/releases/tag/v1.59.0

### Links / Commands
- STANDBY https://blue.ldctools.com and http://10.92.3.34:3001
- Commit d632cf8


## 2026-12-09

_Rolled from NOTES-TODAY.md_

---
date: 2026-12-08
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- Unlisted App Store release. v1.60.0 is LIVE on blue.

### Discoveries / Notes
- v1.60.0 (`5dd4dc8`) is LIVE on blue CT133. STANDBY green CT135 is synced. qa-01 full suite 120 passed, 1 skipped. Chat archive test passed. Screenshot form test skipped: the test account has no Add process button.
- Anyone can archive a chat and restore it. Admins restore another person’s archive and can delete a chat for everyone. Team chat comes back empty. Archive is per person.
- iOS build 25 is on TestFlight with submission skipped. Android version code 28 is on the Play internal track.
- The App Store version is Waiting for Review. The unlisted sentence goes in App Review Information → Notes. The Account Holder still submits Apple’s unlisted request. Play has no unlisted listing. Closed testing is the nearest option.
- Privacy page now says photo library access is only for replacing a directory photo. LIVE at https://ldctools.com/privacy. v1.59.1 (`1a9c77b`). qa-01 gate passed.
- LIVE green CT135 at v1.59.1 (`1a9c77b`). STANDBY blue CT133 is `12e57ae`. Migration `20261208_task_screenshots_and_chat_images` applied. No traffic switch.
- Required screenshot slots: iPhone Dynamic Island medium 1206×2622, iPad 13-inch 2752×2064. Resized jpgs are in Downloads/app-store-iphone and Downloads/app-store-ipad.
- Real names were removed from the chat and My Work screenshots. The demo label Apple Reviewer remains.
- iPad chat header is fixed in source (`12e57ae`). It ships with the next store build after this review. No new store build now.
- New process form has Cancel. Each task is a card: what to do, a short note, and up to four pasted screenshots. Work uses one checkbox size and a thumbnail.
- Chat emoji button and GIF button are on the website and the phone app. A GIF is pasted or chosen. There is no GIF search catalog.
- Content rights answer for this app is Yes: members upload the photos and messages. Age rating is Messaging and Chat plus infrequent profanity. Primary category Business. Price Free. Privacy URL https://ldctools.com/privacy.
- Computer Use still needs Cursor turned on for Accessibility and Screen Recording on this Mac.

### Decisions to Promote
- None.

### Blockers / Risks
- The App Store version is Waiting for Review. Do not release until the unlisted request for Apple ID 6830767824 is approved. The review note is not saved yet.
- This Mac still has no LAN route to 10.92.0.5. Deploys use the Tailscale jump.

### Links / Commands
- https://github.com/heybearc/ldc-tools/releases/tag/v1.59.1
- https://ldctools.com/privacy

## 2026-12-13

_Rolled from NOTES-TODAY.md_

---
date: 2026-12-09
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- v1.61.0 is on STANDBY green only. The iOS archive does not finish on this Mac.

### Discoveries / Notes
- Personnel on the phone can add work, open Add process, and see every assigned open task plus finished work. qa-01 gate passed. Tag v1.61.0 (`5e5b4a0`).
- LIVE is still v1.60.0 on blue CT133. Traffic was not switched. Android was not built.
- `killall AssetCatalogAgent` does not match `AssetCatalogAgent-AssetRuntime`. Killing `ibtoold` during the catalog step cancels the splash-screen compile.
- The symbol step exits 0 without `Assets.car`. The thinned catalog step inside `xcodebuild` writes the icon PNGs and then never writes `Assets.car`. The same catalog compiles in a few seconds outside `xcodebuild`.
- iOS build number is 25. Builds 26 and 27 were never uploaded. Catalog script is `a97332a` on main and on STANDBY green.
- App Store version is Pending Developer Release. Do not click Release This Version until Pricing and Availability shows Unlisted App.

### Decisions to Promote
- None. EAS or another Mac is the way past Xcode 27.2. That switch was not made.

### Blockers / Risks
- Required iOS store build failed. Do not switch traffic and do not sync.
- Unlisted distribution is still a separate Account Holder request for Apple ID 6830767824.

### Links / Commands
- https://github.com/heybearc/ldc-tools/releases/tag/v1.61.0
- https://developer.apple.com/support/unlisted-app-distribution/ 

## 2026-12-15

_Rolled from NOTES-TODAY.md_

---
date: 2026-12-13
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- v1.61.1 is LIVE and synced. Later `main` commits are not on STANDBY.

### Discoveries / Notes
- The Chainsaw item was still open. After Start the button said Finished, so it looked done.
- The action button now says Finish (`77e394e`). The Finished section and the Finished date badge stay.
- A Custom month can set a due day: day of the month, last day, or first through last weekday. Monthly itself stays a plain repeat. Existing runs keep the old schedule line.
- My Work edits stay on My Work (`2a44da0`). A finished item hides Overdue and keeps a saved note (`7f3398d`).
- Assignee alerts for notes, and screenshots on notes, were asked and then set aside. Not started.
- iOS build 26 is on TestFlight. Android version code 29 is on the Play internal track. The installed app does not have Finish or the due day yet.

### Decisions to Promote
- Recorded D-LDC-023.

### Blockers / Risks
- Dec 13 `get_deployment_status` reports both colors down, HAProxy backend `error`, and LIVE/STANDBY swapped versus the last verified switch (LIVE green CT135, STANDBY blue CT133). Public site still answers. Do not deploy until the backend is real.
- `20261212_process_due_rule` is a nullable column and has not been applied. The next standby deploy needs `runMigrations: true`.

### Links / Commands
- https://github.com/heybearc/ldc-tools/releases/tag/v1.61.1

### Later the same day
- Chat is a list beside the thread. GIFs come from GifJif. Seen uses channel `readAt` with weekday and time. Reference files stay behind login. Recorded D-LDC-024.
- Phone session refresh extends stay-signed-in. Face ID unlocks that session. Push is not Background App Refresh. The installed build does not have the native flags yet.
- qa-01 first gate failed on the My Work heading and the Project combobox. Exact selectors in `1a3d410`. Later gate: 125 passed, plus 4 generated specs.
- STANDBY deploy finished 15:14 UTC, before version commit `25e9e61` (10:31 local). LIVE stayed green. `reference_files` and nullable `dueRule` are on the shared database.
- iOS lane archived three times and each failed on `CompileAssetCatalogVariant`. Build 27 was discarded. Android did not start. No tag, no `switch_traffic`, no sync. 

## 2026-12-16

_Rolled from NOTES-TODAY.md_

---
date: 2026-12-15
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- Phone Work tab and side-by-side chat are on STANDBY. Store builds are uploaded. Live traffic was not switched.

### Discoveries / Notes
- Tabs are My Work, Work, Chat, Directory, and Account. Menu on each screen opens Projects, References, Processes, Trade teams, Feedback, Help, and Admin.
- Chat keeps the channel list beside the thread on a phone. The phone column is about 38% of the width. Archive and mark-read stay on the thread.
- Work lists assigned tasks and claimable work. Personnel can add work. The route file stays `available.tsx`.
- Sign-out no longer writes a new token after the store is cleared (`eedc96e`).
- STANDBY green CT135 `10.92.3.25` is on `59b9c2d`. LIVE blue CT133 stays `7911ca8` (v1.62.0). TestFlight build 29. Play internal version code 32 (`bb040d0`).

### Decisions to Promote
- Recorded D-LDC-025.

### Blockers / Risks
- Do not click Release This Version until Pricing and Availability shows Unlisted App. Distribution is still Public. The Dec 8 unlisted request was not applied as of Dec 14.
- Hub dates stay paused.

### Links / Commands
- https://github.com/heybearc/ldc-tools/releases/tag/v1.62.0
- STANDBY http://10.92.3.25:3001

## 2026-12-18

_Rolled from NOTES-TODAY.md_

---
date: 2026-12-16
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- v1.63.0 is LIVE on green. Both colors are on `8ea3f60`.

### Discoveries / Notes
- Work lists every open task in the group. Help requests come first. Unassigned work that is not claimable is included.
- Chat status follows the session. Working means an open task they started. Do not disturb holds chat alerts while they are signed in.
- Recorded D-LDC-026. qa-01 full suite passed because the presence table changed the schema.
- iOS build 30 is on TestFlight. Android version code 33 is on the Play internal track.

### Decisions to Promote
- Recorded D-LDC-026.

### Blockers / Risks
- Do not click Release This Version until Pricing and Availability shows Unlisted App.
- Hub dates stay paused.

### Links / Commands
- https://github.com/heybearc/ldc-tools/releases/tag/v1.63.0
- LIVE http://10.92.3.25:3001
- STANDBY http://10.92.3.34:3001 

## 2026-12-22

_Rolled from NOTES-TODAY.md_

---
date: 2026-12-18
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- v1.65.0 is LIVE on blue. Both colors are synced.

### Discoveries / Notes
- Process tasks can be moved up or down while creating or editing a process.
- The process preview numbers each task. On Work, the number sits beside the checkbox that marks the task done.
- iOS build 32 is on TestFlight. Android version code 35 is on the Play internal track.
- The phone chat list uses the construction group on the user account. The website uses the volunteer group, or the group a super admin selected. A different email is a different account. Archived chats stay under Archive.

### Decisions to Promote
- Recorded D-LDC-027.

### Blockers / Risks
- Do not click Release This Version until Pricing and Availability shows Unlisted App.
- Hub dates stay paused.

### Links / Commands
- https://github.com/heybearc/ldc-tools/releases/tag/v1.65.0
- LIVE http://10.92.3.34:3001
- STANDBY http://10.92.3.25:3001

## 2026-12-23

_Rolled from NOTES-TODAY.md_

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

## 2026-12-24

_Rolled from NOTES-TODAY.md_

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

## 2026-12-25

_Rolled from NOTES-TODAY.md_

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

## 2026-12-28

_Rolled from NOTES-TODAY.md_

---
date: 2026-12-25
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- Play closed testing. Listing and Alpha 37 are in review. Hub dates stay paused.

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
- Default store listing draft is saved: name, short and full description, icon, feature graphic, and three 9:16 screenshots on phone, 7-inch, and 10-inch. Listing and closed testing Alpha 37 were sent for review.
- Play assets are in `/tmp/ldc-play-assets/`. Website Android install still uses the old closed-test URL.
- Closed testing Alpha is Active with release 37 in review, United States, and testers `LDC Tools Testers` (4 users). Web opt-in URL is `https://play.google.com/apps/testing/com.ldctools.mobile`. Public Play listing still 404s while review is open.

### Decisions to Promote
- None. D-LDC-029 and D-LDC-030 were already recorded. Listing contact `help@cloudigan.com` is the chosen store email for this listing.

### Blockers / Risks
- Play listing and closed testing Alpha 37 are in review. Leave that review in place.
- Do not promote Play to production unless asked.
- Do not change the website Android install URL until the closed-test opt-in link works after approval.
- Hub dates stay paused.

### Links / Commands
- https://appstoreconnect.apple.com/apps/6830767824/distribution/ios/version/inflight
- https://play.google.com/console/u/0/developers/6383090753545118819/app/4973782195708885459/app-dashboard
- https://apps.apple.com/us/app/ldc-tools/id6830767824
- https://github.com/heybearc/ldc-tools/releases/tag/v1.67.0
- LIVE http://10.92.3.25:3001
- STANDBY http://10.92.3.34:3001
- https://green.ldctools.com
