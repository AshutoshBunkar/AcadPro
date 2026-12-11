# AcadPro Free Deployment Plan

**Budget** US$0/month · **Scope** One hosted portfolio demo with synthetic college data · **Repository baseline** d05bb5b on main

## 1. Use these free tiers

| Component | Choice | What to expect |
| --- | --- | --- |
| Frontend and API | One Render Free web service in Singapore | Express serves the Vite build and API on the same HTTPS onrender.com origin. Render sleeps after 15 minutes of inactivity and the first visit after sleep can take about a minute. The filesystem is temporary. |
| App database | MongoDB Atlas Free (M0) | Separate demo database and scoped credentials. MongoDB continues to hold account, academic, and lecture metadata. |
| Private videos | Supabase Storage Free | A private bucket with 1 GB total file storage and a 50 MB maximum file size. Start with a small catalog of compressed demo MP4s. Free egress quotas apply and inactive projects can pause. |
| Email testing | Resend Free | Use the existing Resend integration and its test sender to deliver signup and reset tests to the Resend account owner's inbox. |
| Release checks | Existing GitHub Actions workflow | Build the frontend and run the backend checks on the candidate commit before deploying it. |

Use a Render workspace without a payment method for this demo if available in your account. Render documents service suspension or paused builds when limits are exceeded without a payment method. Keep Atlas and Supabase on their Free tiers. Use the included Render subdomain. SendGrid's new-account Email API offer is a timed trial. [Render Free](https://render.com/docs/free) · [Render billing FAQ](https://render.com/docs/faq#all-of-my-services-run-on-free-instances-can-i-still-be-billed) · [Atlas Free](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/) · [Supabase pricing](https://supabase.com/pricing) · [Supabase file limits](https://supabase.com/docs/guides/storage/uploads/file-limits) · [Resend Free](https://resend.com/pricing) · [Resend test sender](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) · [SendGrid trial](https://www.twilio.com/docs/sendgrid/ui/account-and-settings/upgrading-your-plan)

## 2. Prepare the application

### Serve the React build and API together

- [ ] In `Backend/app.js`, serve `Frontend/dist` from a path resolved relative to the module. Fail deployed startup if the build is missing. Add a minimal JSON `GET /health` with a bounded MongoDB readiness check. In `Backend/index.js`, bind to `0.0.0.0` on Render's `PORT`.
- [ ] Add an HTML-only SPA fallback for React routes, including account-link pages. The student, faculty, and admin profile URLs also have GET API handlers. Serve the SPA for HTML navigation to those paths and preserve API JSON behavior, including calls with `X-AcadPro-Client: web`. Vary responses on the request headers used to choose HTML or JSON. Keep missing assets, media responses, and API errors outside the fallback.
- [ ] Pin a current Node 22 patch compatible with the lockfiles and use the same version in GitHub Actions. Run frontend lint and the existing CI suite with its disposable MongoDB replica. [Render web services](https://render.com/docs/web-services) · [Render Node versions](https://render.com/docs/node-version) · [Render health checks](https://render.com/docs/health-checks)

### Store demo videos in a private bucket

The current `/lecture/upload` implementation writes videos to disk and accepts up to 500 MiB. Render Free clears local files at spin-down, restart, or redeploy. Use Supabase Storage before sharing a demo that includes uploads. Keep local disk mode for development and fixtures.

- [ ] Add a Supabase Storage mode. Validate its URL, bucket, and server-only secret at startup. Require `PRIVATE_MEDIA_DIR` only in disk mode. Use a private bucket and configure its file size and media-type limits. Set a demo limit of **40 MB per video**, displayed in the upload form and enforced by the bucket and application. That leaves headroom beneath Supabase's 50 MB ceiling.
- [ ] For uploads, use Express to authorize the faculty member and teaching assignment, reserve a unique object key, and issue a signed upload URL for that key without overwrite enabled. The browser uploads directly to Supabase. Finalize through Express after rechecking authorization and the stored object's size and type. Publish a MongoDB lecture record only after validation, make completion safe to retry, and clean up abandoned objects.
- [ ] For playback, reuse the existing lecture access rules before issuing a short-lived signed download URL. Keep the bucket private, support seeking, and refresh expired URLs through the authorized endpoint as needed. Update lecture deletion to handle object-storage files with retryable cleanup. Keep storage secrets out of Vite and signed URLs out of logs. [Supabase signed uploads](https://supabase.com/docs/reference/javascript/file-buckets-createsigneduploadurl) · [Private downloads](https://supabase.com/docs/guides/storage/serving/downloads) · [Secret keys](https://supabase.com/docs/guides/getting-started/api-keys)

### Set up demo sign-in and email

- [ ] Use `APP_ENV=staging`, keep verification enabled, and set `STAGING_MAILBOX` to the email address registered with the Resend account. Use `onboarding@resend.dev` as the test sender. Test the confirmation and reset workflows with synthetic identities through that inbox.
- [ ] Give reviewers privately shared, pre-created demo student and faculty accounts with unique strong passwords. Keep the demo admin under your control. Before sharing the URL, restrict signup, reset, and other email-triggering endpoints to an operator-controlled demo flow and reflect that in the UI. Existing staging mail redirection alone does not restrict who can trigger messages. Real signup or reset delivery to arbitrary users requires a verified sending domain in Resend. The reviewer demo requires no domain purchase. [Resend domain requirements](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)

## 3. Provision and deploy

1. Create an Atlas **Free M0** cluster or use an existing Free cluster with an isolated `acadpro_demo` database. Create a database-scoped user and allow the Render service's documented outbound CIDRs in the Atlas project. Use temporary narrow access for your computer when seeding. [Atlas Free setup](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/) · [Render outbound IPs](https://render.com/docs/outbound-ip-addresses)
2. Create a Supabase **Free** project and a private bucket named `acadpro-demo-lectures`. Configure its 40 MB upload limit and approved video MIME types. Copy its project URL and secret key into Render's backend environment settings once the storage mode exists. [Supabase upload limits](https://supabase.com/docs/guides/storage/uploads/file-limits)
3. Create a **Free Web Service** for `AshutoshBunkar/AcadPro` on Render. Choose Singapore and the Node runtime. Use the repository root and branch `main`. Disable automatic deploys for initial setup, then deploy the verified revision. [Render setup](https://render.com/docs/web-services)
4. Seed an empty demo database **before the backend first starts successfully**, since startup creates an admin and `Backend/scripts/seed_staging.js` refuses databases that already contain records. Run `node Backend/scripts/seed_staging.js` from the repository root with the staging configuration and a unique `STAGING_DEMO_PASSWORD` of at least 16 characters. The existing fixture creates faculty, admin, and offerings. Create and activate a demo student in the controlled account flow. Upload a short synthetic lecture after startup.
5. Run the acceptance checks below, then share the Render URL and individual demo accounts with reviewers.

| Render setting | Value |
| --- | --- |
| Root directory | Repository root, leave the field blank |
| Build command | `npm ci --prefix Backend && npm ci --prefix Frontend --include=dev && npm run build --prefix Frontend` |
| Start command | `npm start --prefix Backend` |
| Health check | `/health` after implementing it |
| Plan | Free |

### Environment

| Setting | Demo value |
| --- | --- |
| `APP_ENV` and `NODE_ENV` | `staging` and `production` |
| `PUBLIC_APP_URL` | Exact Render HTTPS origin |
| `MONGO_DB_URL` | Atlas Free connection URI with the demo database in the path |
| `JWT_SECRET` | Unique random value of at least 32 characters |
| `ADMIN_EMAIL` and `ADMIN_PASSWORD` | Controlled demo admin and strong unique password |
| `RESEND_API_KEY` | Resend Free API key, with `SENDGRID_API_KEY` unset so Resend is selected |
| `ACTIVATION_FROM` and `STAGING_MAILBOX` | `onboarding@resend.dev` and your Resend account inbox |
| `EMAIL_VERIFICATION_ENABLED` and `EMAIL_DOMAIN_RESTRICTION_ENABLED` | `true` and `false` for synthetic accounts |
| `VITE_API_BASE_URL` | Unset for the same-origin production build |
| `PORT` and `TRUST_PROXY_HOPS` | Render-managed port and verified proxy configuration |
| Proposed storage settings | `MEDIA_STORAGE=supabase`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_LECTURE_BUCKET`. Add and validate these during implementation. |
| `PRIVATE_MEDIA_DIR` | Used in local disk mode after the storage configuration changes |

## 4. Verify before sharing

| Check | Expected result |
| --- | --- |
| HTTPS and routing | Login, account links, and all role profile routes survive refresh. JSON endpoints and media errors keep their expected statuses and content types. |
| Accounts | Reviewer sign-in and sign-out work. Owner-only signup and recovery tests deliver to the controlled inbox. Public visitors cannot trigger account emails. |
| Academic workflow | Faculty requests a subject, admin approves it, and the correct roster updates. A test promotion moves the student to the correct current and archived views. |
| Media | Enrolled student can play and seek. Unauthorized users cannot obtain a playback URL. Bad, oversized, and interrupted uploads create no published lecture. A recording still plays after Render spins down or redeploys. |
| Quotas and recovery | Check the cold start, Atlas and Supabase quota dashboards, and playback after applying a known-good redeploy. Keep a small offline copy of demo fixtures and approved source video files. Record the working commit and deployment ID. |

The earlier local checkout passed the frontend build, frontend lint, and 13 backend unit tests. The build emitted Tailwind CSS minifier warnings. Re-run the checks after implementing this plan and verify the affected styles in the hosted demo.
