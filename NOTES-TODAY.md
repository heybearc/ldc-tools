---
date: 2026-12-08
purpose: Scratchpad for today's discoveries (promote on /checkpoint)
---

## Today

### Focus
- Unlisted App Store release of iOS 1.1.0 build 24. v1.59.1 is LIVE.

### Discoveries / Notes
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
- Build 24 is not submitted for App Store review yet. Do not release until the unlisted request for Apple ID 6830767824 is approved.
- This Mac still has no LAN route to 10.92.0.5. Deploys use the Tailscale jump.

### Links / Commands
- https://github.com/heybearc/ldc-tools/releases/tag/v1.59.1
- https://ldctools.com/privacy
