# LDC Tools Task State

**Last updated:** 2026-12-25  
**Current branch:** main  
**Working on:** Play closed testing setup. App Store 1.1.0 build 33 is Ready for Sale.

---

## Current Task
LIVE is green CT135 `10.92.3.25` at `5c12fe8` (v1.67.1). STANDBY is blue CT133 `10.92.3.34` at `e32674c` (v1.67.1). HAProxy backend is green. App Store 1.1.0 build 33 is Ready for Sale. Website iOS install points at https://apps.apple.com/us/app/ldc-tools/id6830767824. Play Dashboard setup is 11 of 12. Default store listing draft is saved. Hub dates stay paused.

### What I'm doing right now
Play closed testing. Dashboard setup saved: privacy, sign-in details, ads no, content rating, target audience 18+, data safety, government no, financial no, health no, trader status yes, category Business, website `https://ldctools.com`, external marketing off. Store settings contact email is `help@cloudigan.com`. Default store listing draft is saved: app name LDC Tools, short and full description, icon 512×512, feature graphic 1024×500, and three 9:16 screenshots on phone, 7-inch tablet, and 10-inch tablet. Listing is not sent for review. Closed testing stays locked until the listing is sent for review.

### Exact Next Command
Send the Play store listing for review only when asked. Then add closed testers and promote internal version code 37. Do not promote to production. Do not change the website Android install URL until the closed-test opt-in link works.

### Recent completions
- ✅ Play default store listing draft saved. Contact email is `help@cloudigan.com`. Text, icon, feature graphic, and three screenshots are on phone and both tablet slots. Listing is not sent for review. Closed testing stays locked until that review send.
- ✅ App Store 1.1.0 build 33 released. Unlisted URL https://apps.apple.com/us/app/ldc-tools/id6830767824 opens. Website iOS install shipped as v1.67.1 (`5c12fe8`). LIVE green CT135. STANDBY blue CT133 synced at `e32674c`.
- ✅ Play app content setup through category and contact. Closed testing is still locked until the store listing is complete and changes are sent for review.
- ✅ Shipped v1.67.0 (`e60869d`, store numbers `7f7c3a7`). Phone My Work lists only assigned work. Personnel can edit a saved process on the phone. An admin can grant request access. qa-01 full suite 70 passed, 1 skipped, plus `generated-release-my-work-request.spec.ts`. LIVE blue CT133. STANDBY green CT135 synced. iOS build 34. Android version code 37. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.67.0. Migration `20261223_can_request_work` applied.
- ✅ Process edit, New process form, assigned-only My Work, and CG requests (`4182ce1`) shipped in v1.67.0.
- ✅ Store listing review is `/store-review` (`13691b0`). `/ship` still uploads TestFlight and Play internal only. D-LDC-029.
- ✅ Classified qa-01 gate (`ce54b3a`) is on STANDBY blue CT133. Short gate covers work, chat, processes, projects, and mail. Old generated specs are archived. STANDBY gate ran 1 test in 42s. D-076 is recorded in MC and Site-Work. Not shipped.
- ✅ Quiet test cleanup (`e55560b`, `a684ef2`) is on STANDBY blue CT133. Test work sends no mail. Test chat sends no push and stays hidden from other people. Leftover test users, directory people, and Team chat messages were removed from the shared database. qa-01 full suite 132 passed, 1 skipped. Not shipped.
- ✅ Shipped v1.66.0 (`3b3d67c`, store numbers `702b8b2`). A process task can name the text shown on its reference link. qa-01 full suite 132 passed, 1 skipped, plus `generated-release-process-reference-label.spec.ts`. LIVE green CT135. STANDBY blue CT133 synced. iOS build 33. Android version code 36. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.66.0. Migration `20261222_process_step_reference_label` applied.
- ✅ Apple approved unlisted distribution for Apple ID `6830767824` (2026-12-22, case 103037424236). Pricing and Availability shows Unlisted App. The App Store URL still 404s because 1.1.0 is not released. Version 1.1.0 is still attached to build 24.
- ✅ Shipped v1.65.0 (`de053fe`). Process tasks can be reordered, and each task is numbered in the preview and beside the done checkbox. qa-01 gate plus `generated-release-process-task-order.spec.ts` passed. LIVE blue CT133. STANDBY green CT135 synced. iOS build 32. Android version code 35. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.65.0
- ✅ Shipped v1.64.0 (`0966ff0`). Remaining mail goes through Cloudigan Mail from `ldctools@cloudigan.com`. qa-01 admin gate plus `generated-release-cloudigan-mail.spec.ts` passed. LIVE green CT135. STANDBY blue CT133 synced. No phone build. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.64.0
- ✅ Shipped v1.63.1 (`e79451b`). Phone chat list, New chat, and the newest message. qa-01 directory gate plus `generated-release-phone-chat-list.spec.ts` passed. LIVE blue CT133. STANDBY green CT135 was synced, then took `98961c7`. iOS build 31. Android version code 34. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.63.1
- ✅ Shipped v1.63.0 (`8ea3f60`). Group work list and chat status. qa-01 full suite plus `generated-release-chat-status.spec.ts` passed. LIVE green CT135. STANDBY blue CT133 synced. iOS build 30. Android version code 33. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.63.0. Presence migration was already applied on the earlier standby deploy.
- ✅ Phone and tablet: chat list beside the thread at every width, Work replaces Available, Menu on each screen, Account holds sign-out (`59b9c2d`). STANDBY green CT135. iOS build 29 (`044a68b`). Android version code 32 (`bb040d0`). No traffic switch.
- ✅ Sign-out no longer restores the session (`eedc96e`). iOS build 28. Android version code 31. Not switched to LIVE.
- ✅ Shipped v1.62.0 (`7911ca8`). LIVE blue CT133. STANDBY green CT135 synced. iOS build 27 is on TestFlight. Android version code 30 is on the Play internal track. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.62.0. The first standby health check raced the restart; the node was healthy on `7911ca8` before the switch.
- ✅ Chat list beside the thread, GifJif search, delivered and seen with weekday and time, reference files behind login, and phone session refresh with optional Face ID (`9ea1bd3`). `reference_files` was applied on the first standby deploy. The shared database also took nullable `dueRule` with that pull of `main`.
- ✅ qa-01 gate passed on STANDBY after the My Work heading and Project combobox selectors were made exact (`1a3d410`). 125 passed, plus 4 generated specs.
- ✅ Finish button and custom due day (`77e394e`) are on `main`. Not deployed. Migration `20261212_process_due_rule` is nullable `dueRule` and has not been applied.
- ✅ A finished item hides Overdue and keeps a saved note (`7f3398d`). Not deployed. The Chainsaw item was still open; the button said Finished.
- ✅ Editing on My Work stays on My Work (`2a44da0`). Not deployed.
- ✅ Shipped v1.61.1 (`792d33b`). iOS archive tooling so the previous phone update can be installed. Site behavior unchanged. iOS build 26 uploaded. Android version code 29 on the Play internal track. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.61.1. Both colors synced. No traffic change in that ship beyond the sync.
- ✅ v1.61.0 is on STANDBY green only (`5e5b4a0`). Personnel can add work and see assigned and finished work. qa-01 gate passed (`generated-release-mobile-work.spec.ts`). Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.61.0. Not LIVE. No store upload.
- ✅ iOS catalog script (`a97332a`) kills `AssetCatalogAgent-AssetRuntime`, leaves the storyboard `ibtoold` alone, and accepts the symbol step that exits without `Assets.car`. The thinned catalog step inside `xcodebuild` still fails. iOS build number is 25. Builds 26 and 27 were never uploaded.
- ✅ Shipped v1.60.0 (`5dd4dc8`). Anyone can archive a chat and restore it. Admins can restore someone else’s archive and delete a chat for everyone. A process task can include up to four screenshots. qa-01 full suite 120 passed, 1 skipped. Generated chat-archive test passed. The screenshot form test skipped because the test account has no Add process button. LIVE blue CT133. STANDBY green CT135 synced. iOS build 25 is on TestFlight (`skip_submission`). Android version code 28 is on the Play internal track. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.60.0. Migration `20261208_chat_archives` applied. Google Play has no unlisted listing. Closed testing is the nearest option.
- ✅ Process tasks and chat pictures (`12e57ae`) shipped inside v1.60.0. Migration `20261208_task_screenshots_and_chat_images` applied. A GIF is a pasted or chosen picture. There is no GIF search catalog.
- ✅ iPad chat header clears the status bar in source (`12e57ae`). It waits for the next store build after this review.
- ✅ Shipped v1.59.1 (`1a9c77b`). Privacy page matches the photo-library prompt. qa-01 gate plus the generated privacy test passed. LIVE green CT135. STANDBY blue CT133 then took the status note `d2d8d71`. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.59.1. No new store build.
- ✅ Shipped v1.59.0 (`f208de2`). qa-01 full suite 118 passed, plus the password, directory, and two-assignee tests. iOS build 24. Android version code 27. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.59.0
- ✅ A temporary password must be replaced on the next website or phone sign-in. Directory groups can add and remove a person. Cards and Table change those groups (`c127542`).
- ✅ Multi-assign (`d632cf8`) shipped in v1.59.0. Migration `20261207_work_assignees` was already applied. `20261207_must_change_password` applied on the shared database.
- ✅ Monique Hill was emailed “Work available” at 15:49:50Z and “Work assigned” at 15:50:31Z for Add Crews to a Project. Both are sent to mohill8@gmail.com. That run stays assigned only to her.
- ✅ Shipped v1.58.1 (`8f26dbe`). qa-01 directory gate plus the assign-team test. LIVE green CT135. STANDBY blue CT133 synced. No phone build. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.58.1
- ✅ Shipped v1.58.0 (`89c7baf`). qa-01 full suite 114 passed, plus the help-resolve test. LIVE blue CT133. STANDBY green CT135 synced. No phone build. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.58.0
- ✅ Restored homelab SSH and deployed with the blue-green MCP (2026-11-27, recorded 2026-11-30). STANDBY blue CT133 (`http://10.92.3.34:3001`) health check passed. LIVE stays green CT135. No traffic switch. The first deploy in that session restarted GREEN because HAProxy was unreachable and the status read called GREEN standby.
- ✅ Shipped v1.57.0 (`e00a5c6`). qa-01 full suite plus the directory-account test. LIVE green CT135. STANDBY blue CT133 synced. iOS build 23. Android version code 26. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.57.0
- ✅ iOS archive retries actool until Assets.car exists, then writes the app-icon plist (`c7e7b3c`). It does not kill the storyboard ibtoold.
- ✅ References, group alerts, assignee alerts, and Cloudigan Mail (`dd933f4`) are on STANDBY green CT135. From is LDC Admin Team `noreply@cloudigan.com`. Each person is the To line. qa-01 full suite 112 passed, plus the reference and work-alert tests.
- ✅ Shipped v1.55.1 (`d882a1a`). Chat fills the window and a web address is a link. qa-01 directory gate plus the chat-link test. LIVE blue CT133. STANDBY green CT135 synced at `1f5318d`. iOS build 19. Android version code 25. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.55.1
- ✅ Shipped v1.55.0 (`0d744bf`). Start, then Finished. A new assignee or a return to the pool shows Start again. qa-01 full suite 109 passed, plus the start test. LIVE blue CT133. STANDBY green CT135 synced. iOS build 17. Android version code 24. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.55.0
- ✅ Start then Finished, and chat no longer jumps the page (`d38ccb2`). Migration `startedAt` applied. Shipped in v1.55.0.
- ✅ Shipped v1.54.3 (`8c1c190`). Work filters: project, Overdue, Email off. LIVE green CT135. STANDBY was synced, then blue took `d38ccb2`. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.54.3
- ✅ Shipped v1.54.2 (`7edec05`). Admin shell fits the window. LIVE was green CT135. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.54.2
- ✅ Shipped v1.54.1 (`e6b7385`). Official App Store and Google Play badges in the footer and on the mobile page. qa-01 directory gate plus the mobile-install test. LIVE green CT135. STANDBY blue CT133 synced. No new store build. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.54.1
- ✅ Shipped v1.54.0 (`d293de5`). Signed-in Mobile app page. TestFlight https://testflight.apple.com/join/U1qScvxu. Play https://play.google.com/apps/test/com.ldctools.mobile/23. LIVE was blue CT133. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.54.0
- ✅ Shipped v1.53.0 (`d0793d4`, store numbers `1ce5f63`). qa-01 full suite 104 passed, plus the announcement-link test. LIVE was green CT135. iOS build 16 is on TestFlight. Android version code 23 is on the Play internal track. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.53.0
- ✅ Shipped v1.51.0 (`2b5fa31`, store numbers `0d9d4eb`). qa-01 admin gate plus the edit test passed. LIVE was blue CT133. iOS build 14 is on TestFlight. Android version code 21 is on the Play internal track. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.51.0
- ✅ Shipped v1.50.0 (`0c16ce8`). qa-01 admin gate plus the publish-date test passed. LIVE was green CT135. iOS build 13. Android version code 20. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.50.0
- ✅ FB-016 resolved. Saving a photo no longer checks the Trade Crew Overseer limit when the role and crew stay the same. Siding still has two active overseers. Those assignments were not changed.
- ✅ Shipped v1.49.1 (`5b4023f`). qa-01 directory gate and the chat picker test passed. LIVE was blue CT133. iOS build 12. Android version code 19. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.49.1
- ⏸ The first v1.49.1 attempt stopped when actool hung. The archive watcher now opens the handshake and retries a stuck catalog compile (`da45232`).
- ✅ Shipped v1.49.0 (`6ed30e6`). qa-01 full suite 98 passed, plus the generated process test. LIVE green CT135. STANDBY blue CT133 synced. iOS build 11 is on TestFlight. Android version code 18 is on the Play internal track. Chat on the live site lists the Personnel team.
- ✅ Process drafts, publish, cadence, and standalone or project shipped in v1.49.0. Work with no requestor email was hidden by the release-check filter; that is fixed in `f927b88`.
- ✅ Version notes for v1.49.0 are on main (`1ab944e`). No GitHub tag. Not deployed.
- ✅ Shipped v1.48.8 (`df42264`). Completion email follows a shift-select. qa-01 directory and volunteers gate plus the email-off test. LIVE blue CT133. STANDBY was synced, then green CT135 took `81ff84c`.
- ✅ Project assign is a search that can add several people. Chat lists and notifies only the Personnel team (`81ff84c`) on STANDBY green CT135. Not shipped.
- ✅ Shipped v1.48.7 (`962eeb0`). Phone numbers use (555) 555-5555. qa-01 directory and volunteers gate plus the phone-format test. LIVE green CT135. STANDBY blue CT133 was synced, then took `2ca911f`.
- ✅ Shipped v1.48.6 (`8220ede`). Created accounts stay on the list, several can be invited, and Add person can choose Personnel. LIVE was blue CT133.
- ✅ Deleted the three QA work items and three QA process templates from the shared database. The hide rule is on STANDBY only (`2ca911f`).
- ✅ Shipped v1.48.5 (`99313b9`). Account create uses platform access. qa-01 full suite 95 plus the create-user test. LIVE green CT135. STANDBY was synced, then blue CT133 took later commits.
- ✅ Created accounts with a password show on Accounts. Add person Place includes Personnel and Construction group (`ec017c7`) on STANDBY blue CT133. Not shipped.
- ✅ Bulk edit and send invitation for accounts that were created without an email (`86cce95`) on STANDBY. Not shipped.
- ✅ Shipped v1.48.4 (`1683f98`). Sign-in logo. qa-01 full suite 94 plus the logo test. LIVE was blue CT133.
- ✅ Removed QA work left by the release gate. Available work is 174 crew requests.
- ✅ Release-test cleanup (`fd1d11b`) is on STANDBY green CT135. Not shipped.
- ✅ D-069 recorded. `/ship` classifies site vs phone and builds both store binaries when `mobile/` changed.
- ✅ Site standby deploy of `0e45f7f` succeeded on green CT135. Main later moved for governance only (`7f43079`).
- ✅ Shipped v1.47.0 (`b9733db`). Public privacy and support, account deletion, chat report and block. qa-01 full suite (88) plus the generated store-review test. LIVE green CT135, STANDBY blue CT133.
- ✅ Shipped v1.46.2 (`333704c`). Password emails use the saved mailbox password. qa-01 admin gate plus the generated email test. LIVE blue CT133, STANDBY green CT135.
- ✅ Shipped v1.46.1 (`be16844`). The phone icon and launch image are centered. qa-01 directory gate plus the generated app-icon test. LIVE was green CT135, then blue before this ship.
- ✅ Shipped v1.46.0 (`f91ed69`). Edit a project, calendar by day week or month, and Projects in the phone app. qa-01 directory gate plus the generated projects and mobile tests. LIVE was green CT135.
- ✅ Shipped v1.45.1 (`216e247`). Chat says Turn off when notifications are already on. qa-01 directory gate plus the generated chat tests. LIVE was blue CT133.
- ✅ Phone chat composer lifts above the keyboard (`17ddbd4`) on STANDBY. Emulator has 1.0.1 version code 7. Play internal testing has version code 8.
- ✅ Shipped v1.45.0 (`32553ab`). Open claimed work, check steps, return to the pool, and chat in the phone app. qa-01 full suite 81/81. LIVE was green CT135.
- ✅ Shipped v1.44.0 (`2919abf`). Claim work, directory sections, and person profiles. qa-01 directory gate plus the generated store-app tests. LIVE was blue CT133.
- ✅ Shipped v1.43.0 (`cc8dcde`). Tablet layout, and failures say what happened. qa-01 directory gate plus the generated user-error test. LIVE green CT135, STANDBY blue CT133.
- ✅ Shipped v1.42.0 (`2351513`). Phone layout and directory contacts. qa-01 full suite 74/74 plus the generated mobile test. LIVE blue CT133, STANDBY green CT135.
- ✅ Shipped v1.41.0 (`16ffef1`). Team chat, My Work, help replies, and finishing several tasks. qa-01 full suite 72/72. LIVE green CT135, STANDBY blue CT133.
- ✅ Shipped v1.40.0 (`9f368a3`). Work opens on the group already chosen. A task can have no deadline. Several open tasks can be assigned to one person. qa-01 full suite 71/71. LIVE blue CT133, STANDBY green CT135.
- ✅ Shipped v1.39.0 (`6ab0f34`). Crew-update import creates claimable work and keeps the requestor. qa-01 full suite 69/69. LIVE green CT135, STANDBY blue CT133.
- ✅ Shipped v1.38.1 (`e384d04`). Resend Invitation no longer writes region fields. qa-01 admin gate passed. LIVE blue CT133, STANDBY green CT135.
- ✅ Shipped v1.38.0 (`9f56415`). Invite form on User Management. Confirmations are toasts.
- ✅ Shipped v1.37.0 (`756ef8b`). Directory names open a profile. Admin can save name and email and cancel an invitation.
- ✅ Turned off the v1.31.0 announcement (it was active through 2026-11-12).
- ✅ Personnel directory names open a profile (`12d9e2b`) on STANDBY
- ✅ Shipped v1.36.0 (`7537896`); qa-01 admin gate plus construction-group access test passed
- ✅ Loaded the CG 01.12 Personnel roster into the shared database
- ✅ Shipped v1.35.0 (`422989e`); qa-01 full suite 64/64 plus generated tests passed
- ✅ Shipped v1.34.0 (`707ae63`); qa-01 directory gate plus the project-schedule test passed
- ✅ Shipped v1.33.0 (`9db88f9`); qa-01 full suite 61/61 plus the projects tests passed
- ✅ Shipped v1.32.0 (`33baf50`); qa-01 full suite 60/60 plus the work-list test passed
- ✅ Shipped v1.31.0 (`7bbb610`); qa-01 directory+admin gate and directory-groups tests passed
- ✅ Shipped v1.30.0 (`e11cb3d`); qa-01 directory+admin gate and photo-position tests passed
- ✅ Shipped v1.29.0 (`3222e09`); qa-01 full suite 68/68 plus generated directory tests passed
- ✅ Deactivated empty Site/Civil; Sitework/Civil remains the live trade
- ✅ Retired empty duplicate trades (Electrical, Exteriors, Interiors, Mechanical, Plumbing, Site Support, Structural) and Test Electrical Team
- ✅ `Host ldc` now points at blue `10.92.3.34`

---

## Known Issues
- This Mac has no route to `10.92.0.0/23`, including Proxmox `10.92.0.5`. `~/.ssh/config.d/homelab.conf` sends `prox` to Tailscale `100.122.148.128`. MCP deploy and `ssh ldc` work through that jump. The `Include` file wins over the later `Host prox` block in `~/.ssh/config`.
- An account created before v1.59.0 keeps its password until an administrator sets a new one.
- App Store version 1.1.0 is Ready for Sale on build 33. Unlisted is approved. iOS build 34 is on TestFlight and is not the listing build. Android version code 37 is on the Play internal track. Play production, beta, and alpha have no releases. Play has no unlisted production listing. Website iOS install points at the unlisted App Store listing. Website Android install still points at https://play.google.com/apps/test/com.ldctools.mobile/23. Play closed testing setup is in progress. Listing contact is `help@cloudigan.com`. Default store listing draft is saved and not sent for review. Listing review is `/store-review`.
- v1.67.1 is LIVE on green CT135 at `5c12fe8`. STANDBY blue CT133 is synced at `e32674c`. `main` is `e32674c`. iOS build 34 and Android version code 37 are uploaded. The installed phone app uses LIVE after the store update.
- Phone chat uses `user.constructionGroupId`. Website chat uses the volunteer construction group, or the group a super admin selected. The same email can then show fewer chats on the phone.
- Android 1.1.0 version code 15 is on the Play internal track. Expo Android cloud builds stay used up until 2026-12-01.
- Phone feature flows passed 10/10 on the Android emulator. iOS Simulator 27.2 is installed. Those flows were not rerun on iOS.
- 37 open crew requests have completion email turned off.
- Play internal test 1.0.1 (8) is Available to internal testers. Download test app still returns Item not found. Opt-in works for corylallen@gmail.com. Countries column is blank and not editable on this track.
- Play bundle: `/Users/cory/Downloads/ldc-tools-1.0.1-version-code-8.aab`. Emulator APK is 1.0.1 version code 7.
- Cory L Test (`corylallen@gmail.com`) is Personnel Support and has no sign-in account, so Assign to cannot list that name.
- Hart + Miller-Sieving parked on trade team TBD until a real trade is known
- ~9 TC Support without crew → parked as TT Support on an inferred team
- Persons list has current roles and no start or end dates. Incomplete crew roles are left unchanged.

---

## Exact Next Command
Send the Play store listing for review only when asked. Then add closed testers and promote internal version code 37. Do not promote to production. Do not change the website Android install URL until the closed-test opt-in link works. Hub dates stay paused.
