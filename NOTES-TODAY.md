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
