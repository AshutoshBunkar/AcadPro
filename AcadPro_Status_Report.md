# AcadPro local status and integration report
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
