# AcadPro dashboard and profile implementation plan

**Status** — Implemented across all six screens. Browser verification completed using synthetic API responses on 7 December 2026. Live cross-role and persistence checks await a runnable disposable MongoDB replica. [Verification results and screenshots](docs/dashboard-qa/README.md)

The *Dashboard UI Suggestions* discussion proposed an academic workspace for three different jobs. A student should reach a course quickly, a faculty member should be able to act on a specific teaching assignment, and an admin should see which decisions need attention. Each dashboard gets a distinct first action inside one familiar shell. Each profile has its own purpose and editing permissions.

## Starting point and destinations

Paths below are relative to the repository. Page filenames are under `Frontend/src/pages/`.

| Surface | Route and implementation | First useful action |
| --- | --- | --- |
| Student dashboard | Existing `/dashboard`, `StudentDashboard.jsx` | Open a current course and reach its topics |
| Student profile | Proposed `/student/profile`, new `StudentProfilePage.jsx` | Check academic identity, enrollment history and preferences |
| Faculty dashboard | Existing `/faculty/dashboard`, `FacultyDashboard.jsx` | Open an assigned offering, manage topics or upload a lecture |
| Faculty profile | Existing `/faculty/profile`, `FacultyProfilePage.jsx` | Update office hours or teaching contact information |
| Admin dashboard | Existing `/admin/dashboard`, `AdminDashboard.jsx` and `admin.css` | Review a request or assign a faculty member |
| Admin profile | Existing `/admin/profile`, `AdminProfilePage.jsx` | Inspect account activity or update profile information |

## Phase 1 · Design system and navigation

- [ ] **Unify the theme.** Use the warm-white canvas, deep-teal primary action and editorial heading treatment in `AcadPro-UI-UX-Redesign-Plan.md`. Use a readable sans serif for controls and body text. The suggestions reference Plus Jakarta Sans, Inter and JetBrains Mono; use existing font assets first and reserve monospace for identifiers such as course codes. Apply the same semantic surface, text, border, focus and status colors in `index.css`, `theme.js` and navigation styles. Today `main.jsx` mounts a fixed dark MUI theme, and student/faculty cards contain literal dark colors. Update both so dialogs, menus, inputs and page content follow the header theme control together.
- [x] ~~**Build the shared shell on existing components.**~~ Update `components/layout/AppLayout.jsx`, `Sidebar.jsx` and `TopHeader.jsx`. Keep dashboard, role-specific tasks and profile reachable from desktop navigation and the mobile drawer. Map each profile menu entry to the correct protected route in `App.jsx`. Keep notifications, sign-out and the upper-right theme control available. Offer Light, Dark and System with a persisted selection. Use meaningful breadcrumbs on nested views.
- [x] ~~**Make navigation searchable.**~~ Start global search with the signed-in role’s available destinations and actions. Keep course and directory searches scoped and labeled inside their pages. Add Ctrl/Cmd+K, Escape, focus restoration and a visible search trigger. If data search is added later, query only resources the account can already open.
- [ ] **Define the grid and states.** Phone order follows the task sequence below. At tablet widths use two columns where space permits. On wide screens use a broad work area and a narrow secondary column. Use 14–18 px card corners, Lucide icons and text labels. Reuse `components/common/Skeletons.jsx` and `ErrorState.jsx`. Each independently loaded panel needs a skeleton, an actionable empty state and a retry path. A failed secondary panel should leave primary tasks usable.

**Pass when** changing theme updates an open MUI dialog and its page together, every role can reach its profile using keyboard or touch, and refreshing a protected deep link preserves the correct destination after authentication.

## Phase 2 · Student workspace

- [ ] **Dashboard.** Lead with the student’s name and actual semester, then current courses. Make the course name/code and “Open course” the strongest elements on each card. Keep exactly two course tabs, Current and Archived. Preserve search, the archived semester filter, pending enrollment, and eligible reference resources with a clear reference label. Retain subject, offering, semester and access context when navigating to topics. Use loaded course counts for summary tiles. Place recent notices below courses on mobile.
- [x] ~~**Continue learning and activity.**~~ Enable “Continue learning” after the app has a real last-opened lecture. A first increment can record a successful lecture open on this device, keyed by account, then validate access before displaying the link. Label this “Last opened”; playback position or percentage needs saved player progress. On a first visit, lead directly to courses. Show dated, attributable activity or notifications from real records. Reserve an announcements panel for a source that distinguishes published announcements from account notifications.
- [ ] **Profile.** Add the student-only route and connect `getStudentProfile()` in `api/auth.js` to the existing authenticated `GET /student/profile`. Render approved display fields individually. Group name, MIS, institutional details and academic history; account email may use any domain permitted by the active signup policy. Source history from past enrollments, keeping reference-only resources out of the enrollment record. Use initials for a missing photo and handle incomplete records gracefully. Keep MIS, role and enrollment administrator-managed. Expose supported account recovery and theme preferences. Student profile writes need an explicit server-side editable-field allowlist before exposing an edit form.
- [x] ~~**Digital ID.**~~ Provide an on-demand, accessible text card using existing identity fields. Label it as an AcadPro profile ID. A lazy-loaded Lanyard presentation can follow once the text version works on a phone.

**Pass when** a newly registered student sees the correct pending state, an enrolled student can open a current course, a promoted student can distinguish archived enrollment from reference access, and two accounts using the same browser never share a recent lecture or profile.

## Phase 3 · Faculty teaching workspace

- [ ] **Dashboard.** Lead with assigned offerings, then Upload lecture and Request subject. Show subject code, semester and section together wherever an offering is selected. Keep year/semester filters, search, the requests tab, topic creation and roster search, sorting, status filtering and export. Link existing `/faculty/upload` and `/faculty/lectures` routes. Carry the offering selection where the destination supports it, or require explicit selection there.
- [x] ~~**Activity and workload.**~~ Derive assigned-offering and pending-request counts from the signed-in faculty member’s records. Link each count to the matching list. Use recent uploads only when records have timestamps and instructor scope. Label counts precisely: one subject taught to two sections is two offerings. Defer engagement charts until lecture-view events and a reporting period exist.
- [ ] **Profile.** Lead with name, designation, department and office hours. Group contact details, specialization, office location and assigned teaching portfolio below. Preserve the existing profile edit and change-password workflows in `api/auth.js`; refresh displayed data after a successful save. Qualifications, experience, research interests, publications and scholar/social links are portfolio extensions. Add optional schema fields, validation and edit support before displaying those sections.

**Pass when** a faculty member teaching the same subject across sections can open the correct roster and topics, submit a subject request and see its actual status, and save office hours that persist after refresh.

## Phase 4 · Admin operations and profile

- [ ] **Dashboard.** Put pending subject requests and faculty allocation near the top. Each pending item should identify the requester, subject and target offering before approval. Follow with searchable directories and enrollment tools. Retain create/edit flows, department and allocation filters, semester management, batch and individual enrollment, promotion and assignment removal. Keep directory selections and filters after dialog actions. Derive summary counts from the same records and filters used by their destination lists.
- [ ] **Interactions.** Reuse the mutations in `api/admin.js`. Disable duplicate submissions while saving. On success refresh the request queue, directories and affected allocation/enrollment views; keep the form and server error visible on failure. Confirm destructive or broad changes with the exact record, section or batch affected. Keep routine lookup and filtering immediate.
- [ ] **Profile and security.** Put editable identity/contact fields first, followed by read-only role and authorized modules, security logs with existing search/filter controls, administrative activity where recorded, and preferences. Retain the existing academic-session action with its current scope. Distinguish login events from other logged actions using actual event types. The hardcoded admin account has no self-service privilege editor. Password changes and 2FA are separate backend authentication work.

**Pass when** an admin can locate a pending request, approve it once, verify the resulting allocation from both admin and faculty views, and cancel a destructive action without changing records. Profile edits and log filters must survive a data refresh as appropriate.

## Phase 5 · Motion and component integration

Use [MotionSites](https://motionsites.ai/) for composition references and [React Bits](https://reactbits.dev/) for selected interactions. Build the functional layout first. These candidates map the earlier design suggestions to specific surfaces.

| Surface | Suggested treatment | Implementation decision |
| --- | --- | --- |
| Welcome and summary | Animated heading, Count Up, Fade Content | Try the installed `components/SplitText.jsx` on one welcome heading. Keep the full accessible text and final numeric values available immediately. |
| Student courses and profile | Spotlight Card, Folder, Pill Nav, Profile Card, Border Glow | Use a subtle focus/hover highlight and a keyboard-operable tab list. Keep course names and actions visible on touch. |
| Faculty workspace | Magic Bento, Animated List, Stepper, Staggered Menu | Use the bento layout for offerings and quick actions. Use a stepper only for a genuinely multi-step workflow. Keep existing upload and roster controls reachable. |
| Admin queues and directories | Count Up, Animated List, restrained transitions | Animate changes to queue items without moving keyboard focus or replaying the entire directory. |
| Optional visuals | Aurora profile cover, mobile Dock, student Lanyard | Evaluate after core QA. Load expensive visuals on demand. Keep one mobile navigation system and a static reduced-motion equivalent. |

- [x] ~~Inspect each proposed registry item~~ and its dependencies before installing its JavaScript/Tailwind variant from `Frontend/`. Use existing Tailwind, Framer Motion, MUI or shared UI primitives when they already deliver the interaction. Keep routine transitions around 150–300 ms, honor reduced motion and avoid blocking navigation on animation.

## Phase 6 · Verification and sign-off

| Check | Acceptance evidence |
| --- | --- |
| Routing and accounts | Open all six destinations directly and from the shell. Check signed-out redirects, wrong-role access, logout/login as another user and refresh. Scope React Query keys or clear user-specific caches at account changes. |
| Cross-role workflow | With local demo records, request a subject as faculty, review it as admin, verify the resulting offering and roster, then verify the enrolled student’s course view. Spot-check promotion, archived access and reference-only access. |
| Data states | Exercise loading, partial API failure, retry, empty data, search with zero results, long names, missing optional fields and a failed save. Refresh after a successful mutation to verify persistence. |
| Layout and accessibility | Check all six screens at 360, 768 and 1440 px, in light and dark themes. Verify keyboard order, visible focus, labeled icon buttons, drawer/dialog focus return, readable contrast, reduced motion and 200% zoom. Allow horizontal scroll inside wide tables only. |
| Build and performance | From `Frontend/` run `npm run lint` and `npm run build` before and after. Compare build output and initial dashboard requests; verify optional visuals are absent from the initial load. Record baseline failures separately. |

- [x] ~~Record the local preview route, role, viewport, theme and observed result for each screen.~~ Capture before/after screenshots with demo records. Mark a phase complete only after its workflow passes locally.

**Execution order** — Capture the current screens and build baseline, unify theme and navigation, deliver the student pair, then the faculty pair, then the admin pair. Add selective motion after the workflows pass. Track backend-dependent enhancements separately so they can ship when their data and permissions are ready.

## Remaining sign-off

The open checkboxes cover implemented features whose full acceptance checks still need verification. Browser fixtures exercised navigation, both profile-save outcomes, request review, accessibility interactions and data isolation. The outstanding database checks are course allocation after approval, persistence of profile edits, enrollment, promotion and roster propagation. Local frontend routes and per-screen evidence are listed in the [browser verification report](docs/dashboard-qa/README.md).
