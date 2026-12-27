# Mudassar’s Portfolio

A GNOME-inspired portfolio desktop with a system bar, application dock, movable windows, wallpaper themes, project folders, and Snake.

## Development

Use pnpm with the committed lockfile. The test commands below use Node.js 24.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000. Before submitting changes, run the following checks.

```sh
node --test features/hooks/usePortfolioNavigation.test.mjs features/snakeGame.test.mjs features/drive/*.test.mjs
pnpm lint
pnpm build
```

`pnpm start` serves a production build. The build downloads the configured Geist fonts from Google Fonts.

## Adding projects

Create a `.md` file in `content/projects/`. Files are discovered automatically at build time, ordered by the slug list in `lib/projects.ts`, and displayed as folders in the Projects app.

```md
---
title: My Project
category: Web application
technologies: Next.js · TypeScript
image: /projects/my-project/cover.jpg
---
A short description of the project.

More details about the work and its results.

![A screen from the project](/projects/my-project/screen.jpg)
```

Metadata uses one scalar value per line. `title`, `category`, `technologies`, `image`, `period`, `liveUrl`, `repository`, and `description` are supported. The first paragraph supplies the description when it is omitted. Body paragraphs and standalone Markdown images appear inside the opened folder.

Place local images in `public/projects/my-project/`. A missing cover or body image shows a styled placeholder. Adding the referenced file makes it appear on the next page load after deployment; no component changes are needed. Rebuild and deploy after changing Markdown content or adding assets.

## Desktop controls

Open the desktop with Enter or a swipe up. The intro also links directly to Projects, the résumé PDF and `/preview`. The four published projects follow the résumé. Keep unpublished drafts outside `content/projects/`.

- **Ctrl + K** opens Activities. Search for an app and press Enter. Escape closes the overlay.
- **Ctrl + backtick** cycles through windows. Drag a title bar to either side to tile a window or to the top to maximize it.
- **Drive** starts from the yellow car or with WASD on the desktop. Steer with WASD or the arrow keys. Press F at a highlighted stop to open it, or Escape to return to your windows.
- **Town lighting** fades to night after two minutes of active driving. Use the moon or sun beside Drive or in the driving controls to switch manually, including during races. The desktop theme stays independent.
- **Files** supports project folders, list view, breadcrumbs and left/right history navigation. On phones, use the bottom bar and More.
- **Terminal** supports `help`, `about`, `skills`, `projects`, `contact` and `clear`. Commands display portfolio content locally.
- **Appearance** saves theme, accent, wallpaper and reduced motion preferences on this device. Use the tray for quick settings.

## Town circuit

Open **Town circuit** in the central playground or press **P** near the checkered line by Home. Follow the gold arrows for three laps using keyboard or touch controls. Auto Drive is disabled while racing. The clock keeps running during off-track recovery. A five-minute limit bounds the replay size.

The leaderboard shows the five fastest players by total race time. Each of the three laps requires 24 ordered checkpoints and a forward finish crossing. The server measures travel during replay and excludes recovery jumps. The distance floor allows 15% for inside lines. The time floor uses that distance, acceleration from rest and top speed.

The Node.js route at `/api/laps` records a single-use start, checks the finish against server time, and replays the controls. Network latency has a small allowance. A verified finish gives the player ten minutes to submit a public name. Only the fastest time per name counts. The server keeps a fingerprint of each claimed replay to reject exact duplicates. Names are case-insensitive and are not authenticated accounts.

### Leaderboard storage

Local development uses SQLite at `.race-data/laps.sqlite`. Set `RACE_DATA_DIR` to use another persistent directory. For a shared leaderboard on Vercel, connect [Turso](https://vercel.com/marketplace/tursocloud) to the portfolio project, check that production has both server-only variables below, then redeploy.

- `TURSO_DATABASE_URL` is the database URL starting with `libsql://` or `https://`.
- `TURSO_AUTH_TOKEN` must allow reads, writes and initial table creation.

Use a separate database for previews if you want to keep test scores out of production. Tables are created on first use. Existing local scores stay in the local file. Check that `GET /api/laps` returns a JSON array after deploying.

Opening the desktop requests the standings. The server retries transient database errors twice and timestamps race requests before database access. No scheduled requests are needed. When storage is unavailable or Vercel lacks credentials, the API returns 503 and players can still drive unranked laps. Offline laps cannot be submitted later.

## Snake

Start with Play, Space or a direction. Steer with arrow keys, WASD, swipes or the directional buttons. Space pauses or resumes. Switching windows, hiding the page or losing focus pauses play. Restart resets the board and keeps the best score on the device.

## Preview, animation, and audio

Use the **Read as a page** link inside Files to read the portfolio at `/preview`, without desktop windows. The preview and desktop share project content, experience, and skills.

The lock screen slides away to reveal the desktop and honors reduced-motion preferences. Tap, lock, and unlock sounds are generated locally through Web Audio; no MP3 downloads are needed. Mute sounds from the top bar or Appearance. The preference is stored on the visitor’s device.
