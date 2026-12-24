# LDC Tools Repo-Local Decisions

This file tracks decisions specific to working on the LDC Tools repo.

For shared architectural decisions that apply to all apps, see `.cloudy-work/_cloudy-ops/context/DECISIONS.md`.

---

## D-LDC-001: Container-first development
- **Decision:** All LDC Tools development occurs on containers (ldc-staging, ldc-prod)
- **Why:** Consistent environment, no local dependency conflicts
- **When:** Established as standard practice
- **Pattern:** Local Mac for Windsurf/git, containers for builds/tests/execution
- **Canonical path:** `/opt/ldc-tools/frontend`

## D-LDC-002: Blue-green deployment model
- **Decision:** Use blue-green containers for zero-downtime deployments
- **Why:** Allows testing on STANDBY before switching traffic
- **When:** Infrastructure established
- **Containers:** GREEN (135 - 10.92.3.25), BLUE (133 - 10.92.3.23)
- **Workflow:** Deploy to STANDBY → Test → Release (switch traffic) → Sync STANDBY
- **Critical:** ALWAYS use MCP server to identify current LIVE/STANDBY before deploying
- **Reference:** `.cloudy-work/_cloudy-ops/runbooks/deployment.md` for full workflow

## D-LDC-003: FastAPI backend was intentionally removed
- **Date:** 2026-01-25 (documented)
- **Context:** LDC Tools migrated from FastAPI backend to Next.js-only architecture in v1.18.0 (Sept 2025)
- **Decision:** Application is Next.js full-stack (API routes + Prisma ORM), no separate backend
- **Consequences:** All backend references in docs/scripts are obsolete technical debt, not broken functionality
- **Reference:** See `ARCHITECTURE-HISTORY.md` for complete migration details

## D-LDC-004: Comprehensive cleanup completed
- **Date:** 2026-01-25
- **Context:** 100+ obsolete files remained from FastAPI migration and deprecated APEX/WMACS systems
- **Decision:** Removed all obsolete code, scripts, and documentation; archived historical items
- **Consequences:** Repository is clean, well-documented, and ready for continued development
- **Details:** See `CLEANUP-COMPLETE-REPORT.md` for full cleanup summary

## D-LDC-005: Repository renamed to ldc-tools
- **Date:** 2026-01-25
- **Context:** Repository name "ldc-construction-tools" was verbose; "ldc-tools" is clearer and matches display name
- **Decision:** Renamed GitHub repo and updated all references in codebase
- **Scope:** 30 files updated (package.json, docs, scripts, workflows, configs)
- **Consequences:** 
  - GitHub repo: `heybearc/ldc-tools`
  - Package name: `ldc-tools-mcp`
  - Container paths: `/opt/ldc-tools/frontend`
  - Local directory rename pending (Phase 4)
- **Reference:** See `rename-checklist.md` for complete rename plan

## D-LDC-006: Feedback ID format matches TheoShift (FB-001)
- **Date:** 2026-02-15
- **Context:** D-024 policy requires user-facing feedback IDs; TheoShift uses FB-001 format
- **Decision:** Use FB-001, FB-002, etc. format for feedbackNumber field (not plain 001)
- **Consequences:** All 14 existing feedback items backfilled with FB-001 through FB-014; new feedback auto-increments
- **Reference:** Migration `20260215_add_feedback_number`, D-024 compliance complete

## D-LDC-007: Release notes redesigned with industry-standard UI
- **Date:** 2026-02-15
- **Context:** Original release notes page was huge scrolling wall of technical text; user feedback requested professional layout
- **Decision:** Implement sidebar navigation with collapsible version groups, simplified user-facing content
- **Pattern:** Sidebar groups (v1.20-1.27, v1.10-1.19, v1.0-1.9), single-version focus, removed technical details
- **Consequences:** All 36 release notes accessible, matches industry standards (Stripe, GitHub, Notion)
- **Reference:** Research documented in `docs/RELEASE-NOTES-RECOMMENDATIONS.md`

## D-LDC-008: LDC Tools release verification must use HAProxy routing as runtime truth
- **Date:** 2026-04-28
- **Context:** During v1.27.4 release, MCP deploy/sync operations succeeded but status reporting for ldc-tools intermittently returned `backend: unknown` and stale LIVE/STANDBY labels.
- **Decision:** Treat HAProxy config inspection (`use_backend ... if is_ldc`) as the authoritative runtime source before release/sync decisions whenever MCP status output is ambiguous.
- **Operational rule:** If MCP status and observed version differ, verify HAProxy first, then perform role-based action (LIVE/STANDBY), then re-verify versions on both nodes.
- **Naming standard:** Prefer `ldctools-blue` / `ldctools-green` aliases and avoid `prod/staging` language in deployment workflows.

## D-LDC-009: Profile photos are cropped only when the user frames them
- **Date:** 2026-10-28
- **Decision:** The edit form lets someone drag and zoom a photo. Save stores that circle. The directory does not auto-center faces.
- **Why:** Automatic face placement clipped the tops of heads. Imported files stay until someone replaces or repositions them.

## D-LDC-010: The directory is the front door; work stays inside the construction group
- **Date:** 2026-10-29
- **Decision:** Directory lists trades, construction group contacts, and ancillary region people. Oversight assigns Personnel to projects. Personnel Contact, Assistant, and Support assign tasks. A claimable task can be taken by anyone signed in to that construction group. No hierarchy editor.
- **Why:** Other regions may use the same app. A person belongs to the construction group where they serve, and that group's data does not leak.

## D-LDC-011: A process is one work item
- **Date:** 2026-10-30
- **Decision:** Starting or claiming a process creates one claimable work item. Steps stay inside it. Completing it marks that item done and stores the date.

## D-LDC-012: Bethel and JW Pub mail is never sent
- **Date:** 2026-10-30
- **Decision:** `bethel.jw.org` and `jwpub.org` (and subdomains) are air-gapped. Crew-request completion mail and help mail never use them. The address can still show on the request.

## D-LDC-015: A new directory person is not a login
- **Date:** 2026-10-30
- **Decision:** Adding a person on a trade or crew stores a directory contact and does not create a user account. If that email already belongs to a user, the role stays on that account. Signed-in users are not removed.
- **Why:** Trade and crew contacts are directory records. Personnel are the people who sign in.

## D-LDC-014: A persons role with no crew is left unchanged
- **Date:** 2026-10-30
- **Decision:** The persons list names current trade roles. A role that includes the trade and crew is current. A role with no crew does not end any assignment. The list has no start or end dates, so no end date is written.
- **Why:** Ending a crew from an incomplete line would drop the wrong person.

## D-LDC-017: Phone screen tests run on this Mac
- **Date:** 2026-11-08
- **Decision:** Maestro drives the iOS Simulator, and later an Android emulator, on this Mac. The test build points at STANDBY. No new container. qa-01 keeps the phone API checks.
- **Why:** The iOS Simulator cannot run on qa-01.

## D-LDC-016: Store builds run on this Mac
- **Date:** 2026-11-08
- **Decision:** Fastlane builds and uploads the phone app locally. Android uses the existing Expo upload key and the TheoShift Play service account. A paid Expo plan is not required for that upload.
- **Why:** The free Expo plan's Android cloud builds were used up until 2026-12-01.

## D-LDC-018: Start then Finished replaces the Done button
- **Date:** 2026-11-18
- **Decision:** A task or process shows Start, then Finished. An admin, overseer, assistant, claimer, or assignee can use it. Support cannot unless the work is theirs. The stored status stays OPEN or DONE. `startedAt` records the start. Chat polls do not scroll the page.
- **Why:** Done was one click. The button should show that the work has started, then that it is finished.

## D-LDC-019: Read HAProxy before a deploy when 10.92.3 is not on the LAN route
- **Date:** 2026-11-30
- **Decision:** From this Mac, SSH to `ldc` and `ldc-staging` uses `~/.ssh/homelab_root` through `ProxyJump prox`. Deploys go through `deploy_to_standby`. Before that call, `get_deployment_status` must show a real HAProxy backend. If `10.92.3.0/24` is following Tailscale, add `sudo route -n add -net 10.92.3.0/24 10.92.0.1` first. Do not deploy while the backend is `error`.
- **Why:** That VLAN was matching Tailscale's `10.0.0.0/8`. Status marked both nodes down, and the first deploy restarted GREEN, which was LIVE.

## D-LDC-020: Crew import identity is the completion time
- **Date:** 2026-12-01
- **Applies to:** ldc-tools crew-request import
- **Decision:** A crew-update row is recognized by the form completion time. The response ID is used only when the sheet has no completion time.

## D-LDC-021: Assign to includes the Personnel team
- **Date:** 2026-12-04
- **Applies to:** ldc-tools work assignment
- **Decision:** Assign to lists signed-in accounts in the construction group plus Personnel contacts and Personnel roles, including invited accounts and a contact whose volunteer record is inactive. A directory person with no sign-in account is not assignable.

## D-LDC-022: One work item can be assigned to several people
- **Date:** 2026-12-07
- **Applies to:** ldc-tools work and processes
- **Decision:** A work item or process run keeps one shared row and a `work_item_assignees` list. `assigneeId` stays the first person for older readers. Starting a published project process assigns everyone already on that project. An empty project stays claimable. Each newly added person is notified, except the person who made the change.

## D-LDC-024: Chat shows a thread, a searched GIF, and a stored file
- **Date:** 2026-12-13
- **Applies to:** ldc-tools chat, references, and the phone app
- **Decision:** The website chat list sits beside the thread. A GIF comes from GifJif through `/api/v1/chat/gifs`, and the server accepts only `gifjif.com`. Seen uses the existing channel `readAt`, with the weekday and time. An uploaded reference is a row in `reference_files` and opens only for a signed-in session. Face ID unlocks the saved phone session. Push is the notification path, not Background App Refresh.
- **Why:** The GIF button was opening the photo library. A file link has to stay behind login. The installed store build does not get Face ID or the background mode until the next upload.

## D-LDC-023: Finish is the action; a custom month can name its due day
- **Date:** 2026-12-13
- **Applies to:** ldc-tools work and processes
- **Decision:** After Start, the button says Finish. The Finished section and the "Finished {date}" badge stay. Monthly stays a plain repeat. Under Custom, a month unit can set `dueRule`: a day of the month, the last day, or the first through fourth or last weekday. Work already started keeps its old schedule line until it is started again.
- **Why:** Finished on an open task read as already done. A monthly process had no place to say the first of the month or the first Monday.

## D-LDC-026: Chat status follows sign-in and a started task
- **Date:** 2026-12-15
- **Applies to:** ldc-tools site and phone chat
- **Decision:** Status updates from the session. Available means signed in. Working means an open task they started. Away follows a short idle period, then Offline. They can choose Busy, Do not disturb, Be right back, or Appear offline, with a short note. Do not disturb holds chat alerts while they are signed in. Work on the phone lists every open task in the group, including unassigned work that is not claimable.
- **Why:** The list only showed assigned and claimable work, and chat had no way to see who was signed in and working.

## D-LDC-027: Phone chat opens the list, then the conversation
- **Date:** 2026-12-17
- **Applies to:** ldc-tools phone chat
- **Decision:** On a phone, Chat opens the full conversation list, with the latest line, the unread count, New chat, and Archive. Choosing a conversation opens that thread. Chats returns to the list. A wide screen still keeps the list beside the thread. A long thread loads the newest messages.
- **Why:** The narrow list hid New chat and the unread message, so the phone did not match the website.

## D-LDC-025: Phone chat stays beside the thread, and Available is Work
- **Date:** 2026-12-15
- **Applies to:** ldc-tools phone and tablet
- **Decision:** The channel list stays beside the thread at every width. Tabs are My Work, Work, Chat, Directory, and Account. Work lists this group's open tasks and claimable work, and Personnel can add work there. Menu on each screen opens Projects, References, Processes, Trade teams, Feedback, Help, and Admin. The route file stays `available.tsx` so existing alerts still open Work.
- **Why:** More hid those places. A phone that replaces the list with the thread is not the Slack layout that was asked for.

## D-LDC-013: Team chat is separate from help
- **Date:** 2026-10-30
- **Decision:** Each construction group has one team room and direct messages, with browser notifications after the person turns them on. Help stays a note on the work item and emails only the Personnel Contact and Assistant.

## D-LDC-028: Tests clean up and never notify the group
- **Date:** 2026-12-22
- **Applies to:** ldc-tools
- **Decision:** A test or deployment check removes the users, work, chat, and directory people it created. Release-check work and chat send no email or push to the construction group or the operator.
- **Why:** Test runs left accounts in the app and sent work mail and Team chat messages to people using the live site.

## D-LDC-029: Store listing review is a separate workflow
- **Date:** 2026-12-23
- **Applies to:** ldc-tools phone app
- **Decision:** `/ship` uploads iOS to TestFlight and Android to the Play internal track. `/store-review` checks App Store and Play status, submits a chosen listing build when asked, and releases an approved iOS version only when asked. After the first App Store release, later listing updates still go through Apple review on a new marketing version.
- **Why:** Tester uploads and store listing review are different steps. Submitting every upload would put unfinished tester builds into review.

## D-LDC-030: My Work is assigned work, and CG can send requests
- **Date:** 2026-12-23
- **Applies to:** ldc-tools
- **Decision:** My Work lists only work assigned to the signed-in person. Construction group oversight and staff, and any account an admin grants `canRequestWork`, can send a request. That request stays unassigned until Personnel assigns it. Those people are not Personnel.
- **Why:** My Work was showing group work and work the person created for someone else. Construction group members needed a way to ask for work without becoming Personnel.
