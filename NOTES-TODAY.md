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
