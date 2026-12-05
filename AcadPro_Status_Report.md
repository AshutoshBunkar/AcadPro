# AcadPro local status and integration report

## Recovery update — 6 December 2026

### Normal Windows PowerShell results provided by user

### Installation follow-up

- User ran `npx.cmd --no-install shadcn add @react-bits/SplitText-JS-TW` in normal PowerShell: registry check and dependency installation succeeded, creating `src/components/SplitText.jsx`.
- `npm ls gsap @gsap/react --depth=0`: PASS, gsap 3.15.1 and @gsap/react 2.1.2 installed.
- `npm run build`: PASS with pre-existing Tailwind v4 CSS directive warnings. The component is not imported by the application, so this build does not exercise it.
- `npm run lint`: FAIL with the existing Fast Refresh export error in `src/components/ui/button.jsx:56`.
- Isolated browser rendering: BLOCKED; the browser could not connect to the temporary local Vite server (`ERR_CONNECTION_TIMED_OUT`). Temporary test files were removed. Runtime, animation, reduced motion and actual React 19 / Tailwind v3 compatibility remain unverified.
- MCP: BLOCKED; no shadcn MCP tools are available in this session and effective MCP configuration still needs user-side setup and a client restart.

- Host network: PASS. Both DNS lookups succeeded; `npm.cmd ping` returned `PONG 487ms`; React Bits registry returned HTTP 200. Codex sandbox network remains restricted.
- CLI registry discovery: PASS on host. `list @react-bits` returned 1,294 items; `search @react-bits -q SplitText` found `SplitText-JS-TW`.
- Component inspection: PASS for retrieving and reviewing the reported source and metadata, not runtime compatibility. It uses JSX, common Tailwind classes, GSAP, ScrollTrigger and GSAP SplitText; it checks `prefers-reduced-motion`. React 19 and Tailwind v3 runtime compatibility remains unverified.
- Dry run: PASS on host. It proposes creating `src/components/SplitText.jsx` and adding `gsap@^3.13.0` and `@gsap/react@^2.1.2`; no existing file was listed for overwrite. Installation was not performed by the dry run, and the component and gsap were absent from the local folder when checked.
- MCP and isolated rendering remain NOT TESTED. CLI discovery is not evidence that MCP is connected.

This update supersedes the earlier snapshot below. Current HEAD is `ddfbaf1` (`Update frontend auth UI, shadcn setup, and status report`). At the start of this recovery, `git status --short` was empty: the earlier auth changes and configuration are now tracked, not uncommitted. Remote sync and backend functionality were not checked.

| Stage | Status | Evidence and remaining work |
| --- | --- | --- |
| Network | BLOCKED | `CODEX_SANDBOX_NETWORK_DISABLED=1`; Node DNS returned `ENOTFOUND` for both `registry.npmjs.org` and `reactbits.dev`, and `Resolve-DnsName` returned `Access is denied` for both. This establishes sandbox restrictions, not whether normal Windows networking works. Escalated sandbox permissions are unavailable under this session's approval policy. |
| Frontend alias | PASS | Tracked `vite.config.js` already maps `@` with `fileURLToPath(new URL('./src', import.meta.url))` and retains React plugin and `strictPort: true`. Tracked `jsconfig.json` already maps `@/*` to `./src/*`. No changes needed. |
| shadcn setup | BLOCKED | Tracked `components.json` already configures JSX (`tsx: false`), Tailwind config, CSS, aliases and registry. Local `npx --no-install shadcn --version` returns `4.24.1`; `info --json` fails resolving `ui.shadcn.com`. Initialization was not rerun, avoiding changes to existing CSS/theme. Compatibility is not fully verified. |
| Registry | BLOCKED | `npx --no-install shadcn list @react-bits` and `npx --no-install shadcn search @react-bits -q SplitText` both failed with `getaddrinfo ENOTFOUND reactbits.dev`. The existing registry entry is present but is not proof of connectivity. |
| MCP | BLOCKED | This is Codex Work desktop (`CODEX_INTERNAL_ORIGINATOR_OVERRIDE=codex_work_desktop`); no shadcn tools are exposed in this session. `codex` is absent from PATH, which does not imply that the client is absent. Effective merged configuration and duplicate server definitions could not be verified. The project `.codex` directory and global settings are outside the permitted writable area, so no MCP settings were changed. Project configuration is loaded only for trusted projects; reload is needed after a valid change. |
| React Bits component | NOT TESTED | No MCP discovery, source inspection, React 19/Tailwind v3 compatibility check, dependency review, installation, or isolated rendering test was possible. |
| Production build | PASS | Initial `npm run build` failed because `border-border` was undefined in Tailwind v3; after adding semantic `border`, `ring` (including opacity), and `foreground` color mappings to `tailwind.config.cjs`, it succeeded. Existing CSS and theme tokens were preserved. Build emits numerous unknown `@theme`/`@utility` warnings from v4-oriented CSS imports; their utilities may not work under Tailwind v3 and require separate compatibility review. The existing large chunk warning remains. |
| Lint | FAIL | `npm run lint` reports one `react-refresh/only-export-components` error at `Frontend/src/components/ui/button.jsx:56`, because the module exports `buttonVariants` alongside a component. No lint configuration or component was modified. |
| Authentication and backend | PASS | No authentication pages, AuthShell, backend, environment, email, or database files were modified during this recovery. This is a change-scope check, not a functional test. |

`npx --no-install shadcn add --help` confirms `--dry-run`, `--diff`, and `--view` are supported. Use the dry run only after network and MCP access work, and review files and dependencies before installation.

### Continuation checkpoint

From normal Windows PowerShell, test host connectivity without changing security settings:

```powershell
Resolve-DnsName registry.npmjs.org
Resolve-DnsName reactbits.dev
npm.cmd ping
curl.exe -I https://reactbits.dev/r/registry.json
```

If these succeed while Codex DNS fails, enable permitted network access for the Codex workspace through the host application or administrator. If they fail as well, troubleshoot the Windows network/DNS normally. The current automatic approval policy disallows requesting elevated sandbox access.

Once the effective Codex configuration is known and duplicate server definitions have been checked, add the following single server to a trusted project's `.codex/config.toml` (merge with existing settings, do not replace them). The explicit `cmd.exe` form supports Windows `.cmd` resolution; the absolute cwd must remain the Frontend directory:

```toml
[mcp_servers.shadcn]
command = "cmd.exe"
args = ["/d", "/s", "/c", "npx.cmd -y shadcn@4.24.1 mcp"]
cwd = 'C:\Users\ASUS\OneDrive\Desktop\coding\Z_Malicious\AcadPro\Frontend'
```

Restart the Codex client/session and verify that shadcn MCP tools actually appear. Then list/search the React Bits registry, inspect `SplitText-JS-TW` source and dependencies, verify React 19 and Tailwind v3 compatibility, preview with `npx --no-install shadcn add @react-bits/SplitText-JS-TW --dry-run`, install only after reviewing the proposed changes, render it in an isolated temporary test, remove temporary files, and rerun build and lint. If the desktop client does not load project MCP configuration, use its supported MCP settings instead. Do not assume a restart or configuration alone proves a working server.

References: https://developers.openai.com/plugins/build/plugins ; https://ui.shadcn.com/docs/mcp ; https://ui.shadcn.com/docs/components-json ; https://www.reactbits.dev/get-started/introduction
Date: 6 December 2026 (India)

## Scope
Snapshot of the local folder and React Bits/shadcn MCP work. Backend, database, email, security and full UI functionality were not tested. No credentials are included.

## Project folder and Git
Root: C:\Users\ASUS\OneDrive\Desktop\coding\Z_Malicious\AcadPro
Branch: main. Origin: https://github.com/AshutoshBunkar/AcadPro.git. Remote sync was not checked.
Frontend contains source, public assets, installed dependencies, production and demo build folders, npm lockfile, Vite and Tailwind configuration, and environment files. Backend contains controllers, middleware, models, routes, scripts, utilities, server entry points, installed dependencies, npm lockfile, and environment files. Root has README, implementation and UI/UX plans. Environment file contents are excluded.

Git status before this report:
Modified:
- Frontend/src/components/ProtectedRoute.jsx
- Frontend/src/pages/AccountLinkPage.jsx
- Frontend/src/pages/LoginPage.jsx
- Frontend/src/pages/SignupPage.jsx

Untracked:
- Frontend/public/alpine-dusk.webp
- Frontend/src/components/layout/AuthShell.jsx
- Frontend/src/components/layout/auth.css

Those existing changes were preserved; their correctness has not been assessed. This report is itself a new untracked file.

## Frontend and build
Node 22.16.0; npm/npx 11.8.0; React 19.2.8; Vite 8.2.1; Tailwind 3.4.18; framer-motion 13.1.1. Project uses JSX, Tailwind v3, custom theme tokens and class-based dark mode; Vite has no path alias configured.

`npm.cmd run build` passed. Vite warned that the main JavaScript chunk is over 500 kB: approximately 813.57 kB, or 225.59 kB gzip. Performance impact was not measured. Passing the build does not prove features work.

## Issues and status
1. Shell network: curl reported `Could not resolve host: reactbits.dev`; npm ping returned `ENOTFOUND` for registry.npmjs.org. The cause is not known, and this sandbox result does not establish whether the laptop's normal internet works. The registry index was reachable through a separate web browsing service.
2. shadcn: Frontend/components.json is absent and no local shadcn CLI was found. Initialization and React Bits registry configuration are incomplete.
3. Codex MCP: `codex` was not found in shell PATH. CODEX_HOME was unset, no project .codex/config.toml was found, and the default user config had no shadcn server section. Effective app-specific settings remain unconfirmed. The user config is outside the permitted writable area and was not modified or backed up. No shadcn MCP tools were available in this session.
4. React Bits: Registry discovery through CLI or MCP, component source inspection, dependency validation and installation are not complete. SplitText-JS-TW matches the project's JSX and Tailwind stack, pending inspection. Browser rendering, responsiveness, console errors, dark mode and reduced motion remain untested.
5. Build: passes with a large-chunk warning; no runtime impact has been established.

## Recommended next steps
1. From a normal PowerShell terminal run `curl.exe -I https://reactbits.dev/r/registry.json` and `npm.cmd ping`. Investigate DNS and network if they fail; do not disable security checks.
2. In an environment with configuration access and internet, privately back up and inspect the effective Codex config, preserving existing integrations and security settings. Resolve Codex CLI PATH if needed.
3. Initialize shadcn in Frontend using official Vite instructions, preserving Tailwind v3, existing CSS and dark mode. Configure the official React Bits registry in components.json.
4. Configure a single shadcn MCP server using Frontend as its working directory; restart Codex. Verify actual tools and registry discovery. Configuration is not proof of connection.
5. Once discovery works, inspect SplitText-JS-TW source, dependencies and destination, preview if supported, install and test using an isolated temporary demo, then remove the demo.
6. Measure performance before addressing bundle size.

References: https://reactbits.dev/get-started/mcp ; https://reactbits.dev/get-started/installation ; https://ui.shadcn.com/docs/mcp ; https://ui.shadcn.com/docs/installation/vite
