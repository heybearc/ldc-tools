# LDC Tools Plan

**Last updated:** 2026-12-25  
**Current phase:** Region work queue  
**Status:** v1.67.1 is LIVE (`5c12fe8`, green CT135). STANDBY blue CT133 is synced (`e32674c`). TestFlight 34 and Play internal 37 are uploaded. Hub dates are paused. App Store 1.1.0 build 33 is Ready for Sale. Play default store listing draft is saved. Closed testing waits on listing review.

---

## Current Phase

### Active Work
- [x] Resume fleet app (CTs, HAProxy, MCP/SSH, DB VIP) (effort: M)
- [x] Deploy latest `main` to STANDBY (green) (effort: S)
- [x] Product brief + import template for Trade Leadership Directory (effort: S)
- [x] Import CG 01.12 hub scrape → oversight tables (effort: M)
- [x] Place Hart + Miller-Sieving as TT Support on placeholder team TBD (effort: S)
- [x] Show hub headshots for all 190 imported people (effort: M)
- [x] Soft-land homepage → directory; hide legacy noise (effort: M)
- [x] Directory search, copy email, add person, edit, end date (effort: M)
- [x] qa-01 release gate, then `/ship` v1.28.0 (effort: S)
- [x] Move people across trades and roles; sisters only Support; `/ship` v1.29.0 (effort: M)
- [x] Retire empty Site/Civil (Sitework/Civil stays) (effort: S)
- [x] Home is the directory; open a team; place a photo; `/ship` v1.30.0 (effort: M)
- [x] Slice 1 — directory groups (Construction group and ancillary, same construction group only)
- [x] Slice 2 — work list
- [x] Slice 3 — projects; `/ship` v1.33.0
- [x] Slice 4 — project dates on the project and the work list
- [x] Slice 5 — process templates; `/ship` v1.35.0
- [x] Admin link, Personnel user list, construction-group access; `/ship` v1.36.0
- [x] CG 01.12 Personnel roster loaded; profile links on STANDBY (`12d9e2b`)
- [x] Directory profiles, invite form, toasts; `/ship` v1.37.0 and v1.38.0
- [x] Resend Invitation; `/ship` v1.38.1
- [x] Slice 6 — crew-request spreadsheet import onto the work list
- [x] Slice 8 — directory contacts are not sign-in accounts
- [x] D-069 — `/ship` classifies site vs phone and builds iOS then Android when `mobile/` changed
- [x] Sign-in logo; `/ship` v1.48.4
- [x] Account create uses platform access; `/ship` v1.48.5
- [x] Created accounts stay on the list, and Add person can choose Personnel; `/ship` v1.48.6
- [x] Phone numbers use (555) 555-5555; `/ship` v1.48.7
- [x] Phone numbers, QA-task hide, and completion email for a selection; `/ship` v1.48.8
- [x] Project search assigns several Personnel people. Chat is the Personnel team only (`81ff84c`, included in the unshipped range).
- [x] Process drafts, publish, and schedule. `/ship` v1.49.0 (`6ed30e6`). LIVE green CT135. STANDBY blue CT133 synced. Chat lists the Personnel team.
- [x] Phone Help articles, publish dates and date sort, completion email uses the task title. `/ship` v1.50.0 (`0c16ce8`). LIVE was green CT135. iOS build 13. Android version code 20.
- [x] Edit a task and label the due date. `/ship` v1.51.0 (`2b5fa31`). LIVE was blue CT133. iOS build 14. Android version code 21.
- [x] Remove a task, edit or remove a project date, drop the Trade teams dashboard card (`6abd487`). Included in the live release.
- [x] Announcements are global or one construction group, with an optional web link. Sign-in emails a password reset. `/ship` v1.53.0 (`d0793d4`). LIVE was green CT135. iOS build 16. Android version code 23.
- [x] Signed-in mobile install page. `/ship` v1.54.0 (`d293de5`). LIVE was blue CT133.
- [x] Footer uses the official App Store and Google Play badges. `/ship` v1.54.1 (`e6b7385`). LIVE green CT135. STANDBY blue CT133 synced. No new store build.
- [x] Admin pages fit the window. `/ship` v1.54.2 (`7edec05`).
- [x] Work list filters: project, Overdue, Email off. `/ship` v1.54.3 (`8c1c190`). LIVE green CT135.
- [x] Start then Finished on a task or process. `/ship` v1.55.0 (`0d744bf`). LIVE blue CT133. STANDBY green CT135 synced. iOS build 17. Android version code 24.
- [x] Chat stays on screen and a web address is a link. `/ship` v1.55.1 (`d882a1a`). LIVE blue CT133. STANDBY green CT135 synced at `1f5318d`. iOS build 19. Android version code 25.
- [x] References, group work alerts, Personnel-only accounts, and Cloudigan Mail. `/ship` v1.57.0 (`e00a5c6`). iOS build 23. Android version code 26.
- [x] Homelab SSH and MCP deploy path restored. STANDBY blue CT133 deployed from `main`. LIVE stays green. No traffic switch.
- [x] Assign to lists the Personnel team, including invited people. `/ship` v1.58.1 (`8f26dbe`). LIVE green CT135. STANDBY blue CT133 synced. No phone build.
- [x] One work item or process can be assigned to several people. A temporary password must be replaced. Directory groups can add and remove a person. `/ship` v1.59.0 (`f208de2`). LIVE blue CT133. STANDBY green CT135 synced. iOS build 24. Android version code 27.
- [x] Archive a chat, and add screenshots to a process task. `/ship` v1.60.0 (`5dd4dc8`). LIVE blue CT133. STANDBY green CT135 synced. iOS build 25. Android version code 28.
- [x] Phone work on v1.61.0 (`5e5b4a0`) shipped inside v1.61.1. Add work, see every assignment, see finished work. iOS build 26. Android version code 29.
- [x] `/ship /sync` v1.61.1 (`792d33b`). Both colors at that commit. Site behavior unchanged.
- [x] My Work stays on My Work, finished items no longer look open, Finish replaces the Finished action, and a Custom month can name its due day (`2a44da0`, `7f3398d`, `77e394e`). On STANDBY with the later chat deploy.
- [x] `/ship /sync` v1.62.0 (`7911ca8`). LIVE blue CT133. STANDBY green CT135 synced. iOS build 27. Android version code 30. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.62.0
- [x] Phone Work tab, Menu, and chat beside the thread (`59b9c2d`). Shipped in v1.63.0. iOS build 29, then 30. Android version code 32, then 33.
- [x] `/ship /sync` v1.63.0 (`8ea3f60`). Group work list and chat status. LIVE green CT135. STANDBY blue CT133 synced. iOS build 30. Android version code 33. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.63.0
- [x] `/ship /sync` v1.63.1 (`e79451b`). Phone chat list, New chat, and the newest message. LIVE blue CT133. iOS build 31. Android version code 34. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.63.1
- [x] Remaining mail through Cloudigan Mail. `/ship /sync` v1.64.0 (`0966ff0`). LIVE green CT135. STANDBY blue CT133 synced. No phone build. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.64.0
- [x] Process task reorder and numbers. `/ship /sync` v1.65.0 (`de053fe`). LIVE blue CT133. STANDBY green CT135 synced. iOS build 32. Android version code 35. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.65.0
- [x] Named process reference links. `/ship /sync` v1.66.0 (`3b3d67c`). LIVE green CT135. STANDBY blue CT133 synced at `702b8b2`. iOS build 33. Android version code 36. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.66.0
- [x] Quiet test cleanup and classified short gate (`ce54b3a`) shipped in v1.67.0. Tests remove leftover users, chat, and work, and they send no group mail or Team chat push. qa-01 classifies the diff (D-076).
- [x] Personal My Work, phone process edit, and request access. `/ship /sync` v1.67.0 (`7f7c3a7`). LIVE blue CT133. STANDBY green CT135 synced. iOS build 34. Android version code 37. Tag https://github.com/heybearc/ldc-tools/releases/tag/v1.67.0

### Completed This Phase
- ✅ Resume from Level B — CT133/135 running, onboot on (2026-10-26)
- ✅ D-068 — blue IP `10.92.3.34` (Postgres VIP keeps `.23`)
- ✅ v1.28.0 LIVE green CT135, STANDBY blue CT133, both `fe08a8c` (2026-10-27)
- ✅ v1.29.0 LIVE blue CT133, STANDBY green CT135, both `3222e09` (2026-10-27)
- ✅ v1.30.0 LIVE green CT135, STANDBY blue CT133, both `e11cb3d` (2026-10-28)
- ✅ Oversight import: 195 rows, 190 people, all with photos

---

## Build order

Each slice ships to standby before the next one starts. Every new list is limited to the signed-in construction group. CG 01.12 is the first group. Another region sees only its own rows.

People already on the construction group:

- **Personnel** assign tasks: Personnel Contact, Assistant, and Support (`PC`, `PCA`, `PC-Support`). Support for Amber Allen, Kennedy Allen, Ruth Hirsch, Amber Williams, and Cory L Test is a volunteer role, not a `PersonnelContact` row. Read both.
- **Oversight** assigns Personnel to projects: Construction Group Overseer, Assistant, and Support (`CGO`, `ACGO`, `CG-Support`).
- A claimable task can be claimed, or self-assigned, by anyone signed in to that construction group.

### 1. Directory groups — done

Show three groups on the directory, all for the signed-in construction group:

- Trade teams and crews (already there)
- Construction group: overseer, assistant, and support
- Personnel: Personnel Contact, Assistant, and Support
- Ancillary: other region-support and construction-group staff who are not those two groups

A directory contact who is not Personnel stays a contact. Do not create a login for them. New trade and crew people are directory contacts. People who already have an account stay on that account.

Done when the directory lists Personnel and ancillary people beside the trades, and a person from another construction group does not appear.

### 2. Work list — done

Add one work item, scoped to the construction group. This is the list processes, project dates, and crew requests all feed.

Fields: title, detail, optional explanation, optional reference link, timing, project (optional), claimable or not, assignee, status, requestor name and email (optional).

Timing is one of: a deadline, a date on a project, or a repeat of monthly or yearly.

Personnel can create a task and assign it. If it is claimable, a signed-in teammate can claim it or assign themselves. The list shows the timing on the row.

Done when Personnel can post a task, assign it, and a teammate can claim a claimable one. The row shows deadline, project date, or repeat.

### 3. Projects — done

Unhide a short projects page. Fields to show: name, number, location, status, start, end, Builder Assistant link. Oversight assigns Personnel to the project. No crew assignment, no budget, no congregation.

Done when Oversight can put a Personnel person on a project, and the project list is only that construction group.

### 4. Project schedule

Dated work on a project, such as PPS meeting prep or assessment queues setup. Each entry is also a work item with that date, so it shows on the work list. Do not bring back the old trade-crew calendar. `ProjectScheduleEntry` is shaped for trade crews and volunteer counts; store these items as work items with a project and a date instead of reusing that shape.

Done when a dated project item appears on the project and on the work list. Personnel add the date on the project. It is a work item with that project and date.

### 5. Processes

A process template belongs to the construction group. Each step has an explanation and an optional reference document. Starting or claiming a process creates one work item. The steps stay inside it.

Done when a template can be started and its steps show on the work list with their explanations.

### 6. Crew-request import — done

Import the Microsoft Form spreadsheet `Construction Group 01.12 LDC Crew Update Request`. Each row becomes a claimable work item. Columns: ID, Your Email, Choose an Action, Your Name, Volunteer Name, Volunteer BA ID, Crew Name, Project Roster Name, Questions or Comments. Completing the item keeps the requestor and sends email when mail is already configured. Importing the same form ID again does not add a second task.

Done when a spreadsheet import creates claimable tasks, someone can finish one, and the requestor is still on that task.

### 7. Hub assignments — in progress

The persons list is in `docs/templates/LDC-Trade-Leadership-Import-Template.xlsx` (the sheet with Mobile Phone and Email Address). It has current roles and no start or end dates.

A fully listed role names the trade and, for a crew role, the crew. Those are the current assignments. Any other assignment for that person is older. A role with no crew is incomplete, and that person is left unchanged. Nothing is written until the dates are in the list.

Done when an older assignment gets an end date and the directory shows the current one.

### 8. Directory contacts — done

A person added on a trade or crew is a directory contact. That add does not create a sign-in account. Someone who already has an account keeps it, and the new role is attached to that account. People who have signed in are not removed.

Done when a new trade or crew person shows on the directory and does not appear as a user who can be invited.

### Do not build

Volunteer roster, congregation assignment, budget, crew-to-project assignment, the hierarchy editor, a separate calendar, and logins for directory contacts who are not Personnel.

The store app is a separate Expo project in `mobile/`. It signs in with the same email and password. Tabs are My Work, Work, Chat, Directory, and Account. Work lists this group's tasks and claimable work. Menu opens Projects, References, Processes, Trade teams, Feedback, and Help. On a phone, Chat opens the conversation list, then the thread. A wide screen keeps the list beside the thread. On a tablet, Work keeps the list beside the open task. The directory opens on Construction group, Personnel, Ancillary, or a trade team and then a crew. A person opens a profile with photo, email, and phone. Email opens mail. Phone can call or text. Team chat notifications on the website stay browser push. The app icon is the LDC Tools logo. iOS needs the Apple Developer Program.

## Prioritized Backlog

### High Priority
- [x] Slices 1–6 above

### Do not archive
Projects and crew-change requests stay. The schedule is dated work on the work list, not the old crew calendar. Archive the volunteer roster, congregations, budget, and crew-to-project assignment.
- [x] Fix TypeScript error in ImportExportButtons.tsx (effort: S)

### Medium Priority
- [x] Expand LDC smoke coverage beyond qa-01 quick suite (effort: M)
- [x] Enhanced error messages across application (effort: M)

### Low Priority
- [ ] Performance optimizations for large datasets (effort: L)
- [ ] Code quality improvements — lint warnings, logging (effort: M)
- [ ] Phone chat should use the same construction group as the website, so the same account sees the same conversations.
- [x] Mobile can edit a process, New process opens from a button, My Work lists only assigned work, and CG or a granted account can send a request (effort: M). Shipped in v1.67.0.

### After the current App Store review
- [x] Phone chat thread header clears the status bar (effort: S). On iPad, opening a chat draws All chats and the conversation title into the status bar, so All chats is clipped. Check the iPhone thread the same way. Leave build 24 in review. Do not ship a new store build for this.
- [x] Cancel 1.1.0 Pending Developer Release, attach TestFlight build 33, and submit again. 1.1.0 is Waiting for Review on build 33.
- [x] 1.1.0 is Ready for Sale on build 33. The unlisted link is https://apps.apple.com/us/app/ldc-tools/id6830767824. Website iOS install links point there. Later listing reviews use `/store-review`.
- [ ] Play closed testing: listing draft is saved with `help@cloudigan.com`. Send saved changes for review only when asked, add testers, promote internal version code 37 to closed testing, then verify the opt-in link before changing the website Android install URL. Do not start production unless asked.

---

## Notes

- HAProxy ACL: `is_ldc` → LIVE backend; `is_ldc_blue` / `is_ldc_green` for color hosts
- DB: `postgresql://…@10.92.3.23:5432/ldc_tools` (RW VIP)
- Last verified: LIVE green CT135 v1.67.1 (`5c12fe8`). STANDBY blue CT133 is `e32674c` and healthy. HAProxy backend green. `main` is `3abc88a`.
