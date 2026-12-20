# Upload ASHEN OATH 0.6.0 via GitHub browser only

## Easiest path: one-file standalone

1. Download `dist/ASHEN-OATH-0.6.0-standalone.html`.
2. Rename it to `index.html` on your computer.
3. Open `https://github.com/TeamLeaderCC/ashen-oath`.
4. Go to the repository root (breadcrumb should show only `ashen-oath`, not inside `css`, `js`, or another folder).
5. Choose **Add file → Upload files**.
6. Drag the new `index.html` into the upload area. GitHub should show that the existing root `index.html` is being updated.
7. Enter commit message `Release ASHEN OATH 0.6.0 — Ascended Edition` and commit to `main`.
8. Open Vercel → Deployments and confirm the latest commit has status **Ready**.
9. Visit the production URL and hard-refresh with `Ctrl + Shift + R`.
10. Confirm the title screen says `ASCENDED EDITION 0.6.0`.

The standalone file embeds the CSS, JavaScript, favicon, arena art, actor atlas, Duelist walk sheet, and cinematic title art. Existing modular folders can remain in the repository; the standalone `index.html` will not need them to run.

## Full modular project

For future source development, extract `ASHEN-OATH-0.6.0-full-project.zip` locally and upload the **contents** of the `ashen-oath-0.6.0` folder to the repository root, preserving the folders `assets`, `css`, `data`, `docs`, `js`, `scripts`, `tests`, and `dist`. Do not upload the ZIP itself and do not create a nested `ashen-oath-0.6.0/ashen-oath-0.6.0/` folder in the repository.

## Verify deployment

- The public page should show version `v0.6.0 · ASCENDED EDITION` in the app header while playing.
- The title menu should use the full cinematic cathedral art and show `ASCENDED EDITION 0.6.0` at top right.
- Open **THE REFUGE** and confirm four character cards appear.
- Start a run, choose **MULAI TANPA PACT**, and check that the timer advances and enemies spawn.

If the title still shows 0.4.0 or 0.5.0 after a hard refresh, the latest file has not reached the production deployment yet.
