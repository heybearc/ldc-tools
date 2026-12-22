# Changelog

All notable changes to LDC Tools will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.66.0] - 2026-12-22

### Added
- A process task reference link can use Text to display as its name
- The link sits on its own line in the process preview and on Work

## [1.65.0] - 2026-12-18

### Added
- Process tasks can be moved up or down while creating or editing a process
- Process previews and work-item checkboxes number each task

## [1.64.0] - 2026-12-18

### Changed
- Invitations, password resets, crew notices, and the admin test message go through Cloudigan Mail from ldctools@cloudigan.com
- Admin Email Configuration no longer stores a Gmail app password

## [1.63.1] - 2026-12-17

### Fixed
- On a phone, the conversation list fills the screen, shows the latest line, and includes New chat and Archive
- A long chat loads the newest messages, including the unread one
- The unread count skips messages from someone you blocked

## [1.63.0] - 2026-12-15

### Added
- Work lists every open task in the construction group, including help requests
- Chat status shows Available, Working, Away, Busy, Do not disturb, Be right back, or Offline

### Changed
- The phone keeps the chat list beside the conversation, and a conversation stays unread until it is opened
- Projects opens with a Back button

## [1.62.0] - 2026-12-13

### Added
- Chat keeps the conversation list beside the thread
- GIF search, delivery and seen times, and reference file uploads behind sign-in
- The phone session renews while the app is in use, with an optional Face ID lock

## [1.61.1] - 2026-12-09

### Fixed
- The iOS archive finishes, so the phone update can be installed

## [1.61.0] - 2026-12-09

### Added
- On the phone, Personnel and an admin can add a work item and a process
- My Work lists every assigned task in the group, and finished work

## [1.60.0] - 2026-12-08

### Added
- Anyone can archive a chat and restore it. Admins can restore someone else's archive and delete a chat for everyone
- A process task can include up to four screenshots, and a chat message can include a picture

## [1.59.1] - 2026-12-08

### Fixed
- The privacy page says the app asks for the photo library only when someone replaces a directory photo

## [1.59.0] - 2026-12-07

### Added
- A task or a project process can be assigned to more than one person
- Starting a project process assigns everyone already on that project

### Fixed
- A temporary password must be replaced on the next website or phone sign-in
- Personnel, Construction group, and Ancillary can add or remove a person, including a directory contact with no sign-in
- Directory Cards and Table change how those groups are shown

## [1.58.1] - 2026-12-04

### Fixed
- Assign to lists the whole Personnel team, including invited people and a contact whose volunteer record is inactive
- The assign list scrolls and can be searched

## [1.58.0] - 2026-12-01

### Added
- An open help request can be marked resolved

### Fixed
- Pages stay where you left them when the list refreshes
- A crew-request spreadsheet is recognized by its completion time, so a form whose response numbers start over still imports

## [1.57.0] - 2026-11-27

### Changed
- A new directory person does not get a sign-in account
- Work alerts go to Personnel in the construction group

### Fixed
- A release check emails the operator only

## [1.56.0] - 2026-11-27

### Added
- A shared reference list for the construction group, on the website and in the phone app
- Email, phone, and browser alerts for everyone signed in when claimable work is waiting, including a crew-request import
- An email, phone, and browser alert to a person when someone else assigns them work
- Work mail is sent through Cloudigan Mail as LDC Admin Team

### Fixed
- The header and the chat message box stay inside the window when References is in the header

## [1.55.1] - 2026-11-25

### Fixed
- Chat fills the window, so the message box stays on screen
- A web address in a chat message is a link, including a linked title pasted into the box

## [1.55.0] - 2026-11-18

### Added
- A task or process shows Start, then Finished. Giving the work to someone else, or returning it to the pool, shows Start again.

### Fixed
- Team chat no longer jumps when a refresh finds nothing new

## [1.54.3] - 2026-11-18

### Added
- The work list can show one project, overdue tasks, or open tasks that will not email the requestor

## [1.54.2] - 2026-11-17

### Fixed
- Admin pages use the full window, so the announcements list no longer cuts off Edit and Delete

## [1.54.1] - 2026-11-17

### Changed
- The footer and mobile install page use the official App Store and Google Play badges

## [1.54.0] - 2026-11-17

### Added
- Signed-in Mobile app page with the App Store and Google Play install links

## [1.53.0] - 2026-11-17

### Added
- Announcements can include an optional https link, shown on the site banner and in the phone app
- Sign-in can email a one-time password reset link. The same message is returned whether or not the address matches an account

### Changed
- Announcements are for the whole app or one construction group. Role targeting is no longer saved

## [1.48.5] - 2026-11-11

### Fixed
- Creating an account offers User, Admin, Super Admin, or Read Only, and no longer fails when an organizational role was selected

## [1.48.4] - 2026-11-10

### Fixed
- The sign-in page loads the LDC Tools logo for a signed-out visitor

## [1.48.3] - 2026-11-08

### Changed
- Each phone feature is checked on its own before a release

## [1.48.2] - 2026-11-08

### Fixed
- Mail to example.com, .local, and other undeliverable addresses is not sent
- The phone lets oversight and construction-group staff add a project, trade team, or crew, matching the website

## [1.48.1] - 2026-11-08

### Added
- A chat can be marked unread or read, and Chat shows the unread count

### Fixed
- Sign-in uses the LDC Tools logo and no longer offers a server choice
- Admin Accounts lists sign-in accounts for the construction group
- Saving a project confirms the name and status, and a project can be cancelled

## [1.48.0] - 2026-11-08

### Added
- The phone app alerts for a chat message or an announcement
- The phone app can open processes, a project, and trade teams

### Changed
- Marking work done says whether the completion email was sent

## [1.47.0] - 2026-11-05

### Added
- Public privacy policy and support form for the invite-only app
- Signed-in people can delete their sign-in from the phone app
- A chat message can be reported, and a person can be blocked

## [1.43.0] - 2026-10-31

### Added
- On a tablet, the app shows My Work and the directory side by side
- Pages say what failed and ask you to try again
- An ended session asks you to sign in again

## [1.42.0] - 2026-10-30

### Added
- Phone layout for the menu, directory, chat, help, and release notes
- A new trade or crew person is stored as a directory contact, without a sign-in account
- A phone app project that signs in and shows My Work and the directory

## [1.41.0] - 2026-10-30

### Added
- Team chat and a direct message for the signed-in construction group
- My Work for tasks assigned to you
- Replies on a help request, with unread until the reply is opened
- Finish several selected tasks together

### Fixed
- Help email goes to the Personnel Contact and Assistant
- Bethel and jwpub.org addresses are not emailed
- Finishing a task still returns the requestor

## [1.40.0] - 2026-10-30

### Added
- A task can have no deadline
- Personnel can select several open tasks and assign them to one person

### Fixed
- Work opens on the construction group already chosen in the header

## [1.39.0] - 2026-10-30

### Added
- Import the crew-update spreadsheet onto the work list as claimable tasks
- Finishing an imported request keeps the requestor and emails them when mail is already configured

## [1.38.1] - 2026-10-30

### Fixed
- Resend Invitation can email someone who is already invited and never had an invitation record

## [1.38.0] - 2026-10-30

### Added
- User Management has an invite form that sends a setup email
- Confirmations for cancel, resend, delete, and password reset appear as notices

### Fixed
- An invitation is not kept when the email cannot be sent

## [1.37.0] - 2026-10-30

### Added
- A directory name for construction group, Personnel, or ancillary people opens their profile
- User management can change a person's name and email
- An invitation can be cancelled, and the inactive count includes those people

### Fixed
- The user actions menu stays on screen

## [1.36.0] - 2026-10-30

### Fixed
- Admin opens the Admin Control Center directly
- User management lists the Personnel team for this region, with edit and delete still on screen
- Work and Projects stay in the signed-in construction group for Personnel and a super admin

### Added
- Add a project from the Projects page

## [1.35.0] - 2026-10-30

### Added
- A process checklist for this construction group
- Starting a process puts each step on the work list
- Personnel has its own directory card, separate from the construction group

## [1.34.0] - 2026-10-30

### Added
- Dated work on a project, added by Personnel
- The same date shows on the project schedule and on the work list

## [1.33.0] - 2026-10-29

### Added
- Projects list for the signed-in construction group
- Oversight can assign and remove Personnel on a project
- Opening a project returns to that list

## [1.32.0] - 2026-10-29

### Added
- Work list for the signed-in construction group
- Personnel can add a task, assign it, and mark it done
- A claimable task can be claimed by anyone signed in to that group
- Each row shows a deadline, a project date, or a monthly or yearly repeat

## [1.31.0] - 2026-10-29

### Added
- Directory groups for construction group contacts (Contact, Assistant, Support) and ancillary region roles, scoped to the signed-in construction group
- Those people are included in directory search and CSV export

### Changed
- Removed the admin organization hierarchy editor. Signed-in users stay associated with their construction group.

### Fixed
- Profile save accepts an existing directory photo path, so a name-only save no longer returns "Choose an image file"

## [1.3.0] - 2024-12-16

### Added
- **Multi-Tenant Organization Hierarchy**
  - New Prisma models: Branch, Zone, Region, ConstructionGroup, ProjectStaffingRequest
  - Added constructionGroupId to User, TradeTeam, Crew, Project models
  - Seed script for initial hierarchy (US Branch, 5 Zones, Region 01.12, default CG)
  - CG scope utilities (getCGScope, withCGFilter) for data isolation
  - Organization admin page with expandable tree view
  - Hierarchy API route (/api/v1/admin/hierarchy)
  - Region creation API (/api/v1/admin/hierarchy/regions)
  - Construction Group creation API (/api/v1/admin/hierarchy/construction-groups)

- **Hierarchy Management UI**
  - Organization page in Admin sidebar
  - Access level indicator (Full Branch, Zone Level, CG Access)
  - Add Region button for SUPER_ADMIN users
  - Add Construction Group button for SUPER_ADMIN users
  - Auto-expanding tree for zones/regions with data
  - Stats overview (Branches, Zones, Regions, CGs counts)

### Changed
- **Simplified User Permissions Model**
  - Removed adminLevel field from User interface
  - Role now controls all access permissions
  - Added SUPER_ADMIN to top of role dropdown
  - Added READ_ONLY to bottom of role dropdown
  - Removed Admin Level selector from Invite, Create, and Edit user modals

- **Users API**
  - Updated to apply CG scoping based on user role
  - SUPER_ADMIN sees all users
  - Zone Overseer sees users in their zone
  - CG users see only users in their CG

### Technical
- Database schema updated with multi-tenant models
- Used `prisma db push` for schema sync
- CG naming convention: "CG 01.12" format

## [1.2.0] - 2024-12-16

### Added
- **Feedback System**
  - User feedback submission page
  - Admin feedback management page
  - Feedback API routes for submission and management
  - Prisma models: Feedback, FeedbackAttachment, FeedbackComment
  - Feedback link in footer on all pages
  - Feedback Management in Admin Control Center sidebar

- **Comprehensive Help Center Documentation**
  - Trade Teams help page with crew and member management guides
  - Projects help page with status overview and team assignments
  - Volunteers help page with search, import/export instructions
  - Admin Panel help page covering all admin modules
  - Troubleshooting help page with common issues and solutions
  - FAQ sections on all help pages

- **Redesigned Admin Dashboard**
  - Overview stats cards (Users, Feedback, System Health)
  - Recent Activity section with audit log preview
  - Admin Modules navigation grid
  - Environment indicator for GREEN/BLUE/PRODUCTION
  - Removed redundant CSV import and role management (moved to proper locations)

- **User Auto-Activation**
  - Users automatically activated on first successful login
  - INVITED users can now log in (only INACTIVE users blocked)
  - emailVerified timestamp set on first login

### Changed
- Help Center now shows all topics to all users (removed role filtering)
- Added Send Feedback button to Help Center footer section
- User status now computed from emailVerified field for consistency
- Admin can change user status which properly updates emailVerified

### Fixed
- Help topics not displaying for users with non-standard roles
- User Management "Invited" filter not showing users
- Admin unable to change user status to Active
- Status display inconsistency between stats and user list

## [1.1.0] - 2025-12-15

### Added
- **Real Audit Logging System**
  - AuditLog Prisma model for database storage
  - Audit utility functions (`frontend/src/lib/audit.ts`)
  - Audit logs API endpoint (`/api/v1/admin/audit/logs`)
  - Integration with NextAuth signIn/signOut events
  - User management actions logged (update, delete)

- **Data Protection with TrueNAS Backups**
  - Backup API endpoints (`/api/v1/admin/backup` and `/api/v1/admin/backup/info`)
  - Backup script on database server (`/usr/local/bin/backup-ldc-tools.sh`)
  - Daily automated backups at 2 AM via cron
  - Backups stored at `/mnt/data/ldc-tools-backups/database/automated/`
  - Rolling 30-backup retention policy

- **API Auto-Testing**
  - API Status page auto-tests all endpoints on load
  - Client-side testing with pending status indicators

### Changed
- **System Operations Page Redesign**
  - Changed from horizontal grid to vertical list layout
  - Removed old Database Backup operation (replaced by Data Protection)
  - Professional table-like format with status, last run, and actions

- **Admin UI Cleanup**
  - Removed NextAuth v4 tag from admin header
  - Removed Security info box from admin sidebar

### Fixed
- Audit logs API route deployment (was ignored by .gitignore)
- Audit logs fetch missing credentials
- Backup API SSH host key verification
- Backup API admin authentication check

## [1.0.0] - 2025-11-01

### 🎉 Major Release: NextAuth v4 Migration

This is the first stable release of LDC Tools with production-ready authentication.

### Added
- **NextAuth v4 Authentication System**
  - Database-backed authentication with Prisma
  - JWT session tokens (24-hour expiry)
  - Secure password hashing with bcrypt
  - Proper session management
  - Login tracking (lastLogin, loginCount)
  
- **Infrastructure Improvements**
  - Blue-Green deployment setup
  - Container naming: `ldctools-blue` (Container 133) and `ldctools-green` (Container 135)
  - MCP server integration for deployment automation
  - Updated SSH shortcuts for new hostnames

### Changed
- **Application Renamed**: "LDC Construction Tools" → "LDC Tools"
  - Updated all UI references
  - Updated package.json and documentation
  - Simplified branding across the application

- **Authentication Overhaul**
  - Replaced custom WMACS authentication with NextAuth v4
  - Removed hardcoded credentials
  - Migrated from custom session cookies to JWT tokens
  - Updated middleware to use NextAuth session tokens

### Removed
- **WMACS Authentication System** (deprecated)
  - Removed `frontend/src/lib/auth.ts` (hardcoded credentials)
  - Removed `frontend/src/app/api/auth/signin/route.ts` (custom signin API)
  - Removed old session cookie management
  - Cleaned up WMACS references in UI

### Security
- ✅ No more hardcoded passwords in source code
- ✅ Database-backed user authentication
- ✅ Bcrypt password hashing (10 rounds)
- ✅ JWT session tokens with secure httpOnly cookies
- ✅ Proper session expiration handling

### Database
- PostgreSQL database: `ldc_tools` on Container 131 (10.92.3.21)
- NextAuth tables: Account, Session, User, VerificationToken
- User table includes role, regionId, zoneId for RBAC

### Deployment
- **BLUE Environment**: https://blue.ldctools.cloudigan.net (Container 133)
- **GREEN Environment**: https://green.ldctools.cloudigan.net (Container 135)
- Feature branch: `feature/app-rename-and-nextauth-v4`

### Migration Notes
- Existing users must use database credentials (no more hardcoded auth)
- Default admin user: `admin@ldctools.local`
- Sessions from old WMACS auth will be invalidated
- Users need to log in again after upgrade

---

## [0.1.0] - 2025-10-27

### Initial Development Release
- Basic application structure
- WMACS authentication (deprecated)
- Trade teams management
- Role management system
- Admin control panel
- Volunteer management
- Project management

---

## Version History

- **v1.0.0** (2025-11-01) - NextAuth v4 Migration & Production Ready
- **v0.1.0** (2025-10-27) - Initial Development Release
