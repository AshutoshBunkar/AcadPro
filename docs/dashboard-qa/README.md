# Dashboard browser verification

7 December 2026. Chrome rendered the production build with synthetic account and API responses. Each link opens a screenshot. The previous build had five destinations. Student profile is new.

| Role and route | Previous desktop | 360 px | 768 px | 1440 px |
| --- | --- | --- | --- | --- |
| Student `/dashboard` | [Before](before_-dashboard_1440_baseline.png) | [Light](after_-dashboard_360_light.png) / [Dark](after_-dashboard_360_dark.png) | [Light](after_-dashboard_768_light.png) / [Dark](after_-dashboard_768_dark.png) | [Light](after_-dashboard_1440_light.png) / [Dark](after_-dashboard_1440_dark.png) |
| Student `/student/profile` | New route | [Light](after_-student-profile_360_light.png) / [Dark](after_-student-profile_360_dark.png) | [Light](after_-student-profile_768_light.png) / [Dark](after_-student-profile_768_dark.png) | [Light](after_-student-profile_1440_light.png) / [Dark](after_-student-profile_1440_dark.png) |
| Faculty `/faculty/dashboard` | [Before](before_-faculty-dashboard_1440_baseline.png) | [Light](after_-faculty-dashboard_360_light.png) / [Dark](after_-faculty-dashboard_360_dark.png) | [Light](after_-faculty-dashboard_768_light.png) / [Dark](after_-faculty-dashboard_768_dark.png) | [Light](after_-faculty-dashboard_1440_light.png) / [Dark](after_-faculty-dashboard_1440_dark.png) |
| Faculty `/faculty/profile` | [Before](before_-faculty-profile_1440_baseline.png) | [Light](after_-faculty-profile_360_light.png) / [Dark](after_-faculty-profile_360_dark.png) | [Light](after_-faculty-profile_768_light.png) / [Dark](after_-faculty-profile_768_dark.png) | [Light](after_-faculty-profile_1440_light.png) / [Dark](after_-faculty-profile_1440_dark.png) |
| Admin `/admin/dashboard` | [Before](before_-admin-dashboard_1440_baseline.png) | [Light](after_-admin-dashboard_360_light.png) / [Dark](after_-admin-dashboard_360_dark.png) | [Light](after_-admin-dashboard_768_light.png) / [Dark](after_-admin-dashboard_768_dark.png) | [Light](after_-admin-dashboard_1440_light.png) / [Dark](after_-admin-dashboard_1440_dark.png) |
| Admin `/admin/profile` | [Before](before_-admin-profile_1440_baseline.png) | [Light](after_-admin-profile_360_light.png) / [Dark](after_-admin-profile_360_dark.png) | [Light](after_-admin-profile_768_light.png) / [Dark](after_-admin-profile_768_dark.png) | [Light](after_-admin-profile_1440_light.png) / [Dark](after_-admin-profile_1440_dark.png) |

All 36 combinations rendered the requested route and theme without horizontal page overflow or uncaught JavaScript errors. The audit table scrolls within its panel on phones. All six routes also passed the horizontal overflow check at 200% CSS zoom on a 1440 px viewport.

## Interaction checks

- Navigation search opened with Ctrl+K. Escape closed search, the profile editor and the mobile drawer. Search and drawer triggers regained focus. A signed-out student returned to the requested profile after login. A student opening an admin route returned to the student dashboard.
- Light, Dark and System selections worked. System responded to operating-system changes, and an explicit theme survived refresh. Reduced-motion styles applied.
- Current and Archived supported keyboard navigation. Course links carried archive or reference context. Enrollment history excluded reference-only resources. The digital ID opened on demand. Pending enrollment appeared for an unassigned account.
- Opening a lecture recorded its ID. Returning to the dashboard revalidated access. A revoked lecture disappeared, and a second account could not see the first account’s recent lecture. A notices failure left course links usable. Retry restored the notices panel.
- The faculty topic dialog opened the correct offering’s lecture list. Upload from a topic preselected both offering and topic. A failed profile save retained the form and error. A successful simulated save refreshed office hours and survived a reload against the updated fixture.
- A faculty request reached the admin queue, approval submitted once, and the faculty requests table displayed the updated status. The admin audit table displayed the backend event shape and filtered by status. Canceling assignment removal left the row intact and sent no removal request.

## Build and data access

- Frontend lint and production build passed. Baseline lint had one Fast Refresh error. The initial JavaScript entry changed from 814.50 kB to 434.20 kB (225.84 to 143.07 kB gzip). Protected routes now load their own chunks in addition to the entry.
- Compared with the baseline, the student dashboard reuses the header notification request and conditionally validates a saved lecture. The faculty dashboard adds an instructor-scoped recent uploads request. The admin dashboard builds the pending queue from its existing directory response.
- An isolated production build with the installed SplitText on the student heading generated a 133.36 kB student dashboard chunk. The shipped CSS heading treatment keeps that chunk at 5.64 kB and respects reduced motion.
- All 13 backend unit tests passed. The disposable MongoDB integration suite stopped at local connection setup with EACCES, including when given the installed mongod executable. Database persistence, approval-generated assignments and enrollments, promotion and roster propagation still need a database-backed run.
