# /store-review

---
description: Check and submit phone store review, separate from /ship
---

# Store review workflow

**`/ship` uploads tester builds. `/store-review` handles App Store and Play listing review.**

Use this when the user asks about App Store review, unlisted release, attaching a build, submitting a new store version, or Play production. Run it on the Mac that has `mobile/fastlane/.env`.

Packet: `mobile/STORE-REVIEW.md`. Status: `cd mobile && npm run store:status`.

---

## What stays on `/ship`

`/ship` and `/sync` still:

1. Build and upload iOS to TestFlight (`skip_submission: true`)
2. Build and upload Android to the Play **internal** track
3. Leave App Store review, Release This Version, and Play promotion to this workflow

A new TestFlight or internal-track upload is tester distribution. Listing review starts only in `/store-review`.

---

## Step 1 — Check current review (always first)

```bash
cd mobile
npm run store:status
```

Report, from that output:

- iOS marketing version, App Store state, attached build, release type
- Latest processed TestFlight build
- Latest review submission state and submitted time
- Play tracks and version codes

Then follow the matching state. Do not cancel, submit, or release until the user asks, except when this command was invoked to submit or release.

| iOS state | What to do |
|-----------|------------|
| `WAITING_FOR_REVIEW` or `IN_REVIEW` | Report the attached build. Leave the submission in place. |
| `PENDING_DEVELOPER_RELEASE` | Report that Apple approved it. Click **Release This Version** only when the user asks. |
| `READY_FOR_SALE` | The listing is live. A later phone update needs a **new** marketing version. |
| `DEVELOPER_REJECTED`, `REJECTED`, or `METADATA_REJECTED` | Report the state. Attach a new build or fix metadata only when the user asks to resubmit. |
| No App Store version | Create the version from `mobile/app.json`, attach a processed build, then submit when asked. |

If the attached build is older than the latest processed TestFlight build, say so. Replacing the build on a version that is waiting for review requires canceling that submission first, and only when the user asks.

---

## Step 2 — Submit for review (only when asked)

Preconditions, all required:

- Live site serves `https://ldctools.com/privacy` and `https://ldctools.com/support`
- Demo account in `mobile/STORE-REVIEW.md` still signs in on production
- Review notes still match that packet, including the unlisted sentence while distribution is unlisted
- Chosen iOS build is processed `VALID` and not expired
- No other iOS version is already `WAITING_FOR_REVIEW` or `IN_REVIEW`

Then:

1. Use the current App Store version if it can still take a build. After a version is `READY_FOR_SALE`, create the next marketing version (`1.1.1`, `1.2.0`, …). Keep `mobile/app.json` `expo.version` aligned with that store version.
2. Attach the chosen processed build. Prefer the latest TestFlight build unless the user names another.
3. Set release to **manual**.
4. Submit for App Store review.
5. Re-run `npm run store:status` and report the new state.

Do not submit every TestFlight build. Several tester builds can land between listing reviews. Submit the build that should appear on the unlisted App Store link.

---

## Step 3 — Release the approved iOS version (only when asked)

When state is `PENDING_DEVELOPER_RELEASE` and the user says to release:

1. Release This Version.
2. Confirm the unlisted App Store URL opens.
3. Point the website iOS install link at that URL, then ship that site change through the normal `/ship` path.

Until that release, the website iOS install link stays on TestFlight.

---

## Android

Play has no unlisted production listing. Closed testing is the nearest public-style option.

- `/ship` keeps uploading to **internal**. Internal testers do not need a production review.
- Promoting a version code to closed testing or production is part of `/store-review`, and only when the user asks.
- After a production listing exists, each production update still goes through Google review.

---

## After the first App Store release

Later phone listing updates use this same command:

1. `/ship` uploads the new tester builds.
2. `/store-review` checks status.
3. When asked, create the next App Store version, attach the chosen build, and submit.
4. Apple reviews that version. Release stays manual unless the user asks for automatic release.

Review itself stays with Apple and Google. This workflow submits, checks, and releases. It does not skip review.

---

## Never

- Submit for review from `/ship` or `/sync`
- Cancel a waiting review unless the user asks
- Release This Version unless the user asks
- Print App Store Connect keys, Play JSON, or the demo password
- Change the live site install links before the unlisted URL works
