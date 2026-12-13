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
