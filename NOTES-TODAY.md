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
- LIVE still matches crew imports by response ID until this ship. Do not upload the October file to LIVE.

### Links / Commands
- STANDBY blue CT133 http://10.92.3.34:3001
- Commits 1406d55, 4f1ab83 
