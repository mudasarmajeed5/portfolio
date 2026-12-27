# Portfolio handoff — 27 December 2026

## Current state

Ten implementation commits on local `main`, from `6e01ce8` through `a072148`. Nothing was pushed or deployed. The last local check found no server responding on port 3000. Start it with `pnpm dev`.

Preserve the user's existing edits to `AGENTS.md` and deletion of `.idea/.gitignore`. Read the current brief before changing the app.

## What changed

- Kept the Next.js desktop architecture. Added compact Material 3 styling, a skippable intro, résumé shortcuts, a social preview, and full-screen mobile apps.
- Added Terminal, quick settings, independent wallpaper and accent controls, reduced motion, window snapping, and searchable Activities. Ctrl+K opens Activities. Ctrl+backtick switches windows.
- Fixed flashes during project navigation and window dismissal. Keep scroll resets before paint and hold the transparent exit frame until React hides the window. Scroll reveals are limited to offscreen preview content.
- Added project grid/list views and previous/next project links. Reduced the launcher close icon to 16px while retaining a 44px phone target.
- Fixed Snake sizing, input, pausing and restart. Added a yellow desktop car with six destinations. Click the car or press W, steer with WASD or arrows, press F near a highlighted shortcut, and Escape to exit. Driving is desktop-only.

## Content and code map

- `/` loads `features/Portfolio.tsx`. Files contains Home, About Me, Projects, Experience, Skills and Contact. Terminal, Snake and Appearance are separate windows. `/preview` is the scrolling portfolio.
- `public/mudassar_majeed.pdf` is the latest approved résumé, including the phone number. It supersedes the earlier PDF. The current profile lists 3+ years, Carbonrepro and DevForest AI. See `features/profile.ts`, `ResumeContent.tsx` and `skills/skillGroups.ts` under `features/`.
- `lib/projects.ts` loads Mortego, Construction AI, LeadPulse and GCR Pro from `content/projects/`. CivicConnect and Slack Clone are preserved outside that folder. GCR Pro's 10,000 concurrent users were a load test.
- Desktop styles are in `app/desktop.css` over the earlier global styles. Driving lives in `features/drive/`. Snake uses `features/Snake.tsx` and `features/snakeGame.ts`.

## Verification

Lint, production build and 11 tests passed. Chrome checks covered desktop and mobile sizes, themes, reduced motion, résumé download, navigation, driving and Snake. No console errors were observed in the final run. Local production homepage Lighthouse scored 99 performance and 100 accessibility.

```sh
pnpm install --frozen-lockfile
node --test features/hooks/usePortfolioNavigation.test.mjs features/snakeGame.test.mjs features/drive/drive.test.mjs
pnpm lint
pnpm build
pnpm dev
```
