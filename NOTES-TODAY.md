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

