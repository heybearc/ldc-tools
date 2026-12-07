---
date: 2026-12-07
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- Multi-assign is on STANDBY. Live is still v1.58.1.

### Discoveries / Notes
- Monique Hill received both “Work available” (15:49:50Z) and “Work assigned” (15:50:31Z) for Add Crews to a Project. Both sent to mohill8@gmail.com. That run stays assigned only to her.
- Van Wert Major Reno project people are Monique Hill and Ralphael Hill. A later published process on that project assigns both.
- STANDBY blue CT133 is `d632cf8`. Migration `20261207_work_assignees` applied. Port 3001 health check returned 200. LIVE green was not switched.
- MCP deploy failed at ProxyJump prox (10.92.0.5, no route). Direct SSH to 10.92.3.34 completed the standby deploy. Database backup is pre-migration-20261207_110141.sql.gz.

### Decisions to Promote
- D-LDC-022 is recorded.

### Blockers / Risks
- `deploy_to_standby` still uses host `ldc` through prox. The 10.92.3.0/24 LAN route was down.

### Links / Commands
- STANDBY https://blue.ldctools.com and http://10.92.3.34:3001
- Commit d632cf8

