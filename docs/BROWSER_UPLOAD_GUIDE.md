# Browser-only GitHub Upload Guide — 0.5.0

## Recommended: replace only the root entrypoint with the single-file build

This is the simplest path when working from GitHub in a browser and avoiding folder uploads.

1. Download `dist/ASHEN-OATH-standalone-0.5.0.html` from the release package.
2. Rename the downloaded file to **`index.html`** on your computer.
3. Open the GitHub repository `TeamLeaderCC/ashen-oath` and return to the repository root (the page that lists `assets`, `css`, `data`, `docs`, `js`, etc.).
4. Select **Add file → Upload files**.
5. Drag the new `index.html` into the upload area. It has the same root path/name as the old entrypoint, so the commit replaces the previous entrypoint.
6. Use commit message `Release ASHEN OATH 0.5.0 RC` and commit to `main`.
7. Wait for Vercel's automatic deployment to finish, then open the production URL and press `Ctrl + Shift + R`.

The standalone `index.html` embeds CSS, JavaScript, favicon, arena art, actor atlas, title portrait and Duelist animation. Existing `assets/`, `css/`, `data/` and `js/` folders may remain in the repository; this one-file entrypoint does not depend on them. Keep them as editable source for future modular development.

## Full modular source upload

Use this when you want the repository files to match the complete source package:

1. Extract `ASHEN-OATH-0.5.0-full-project.zip` on your computer.
2. Open the extracted `ashen-oath-0.5.0` directory.
3. In GitHub's repository root, use **Add file → Upload files** and upload the project contents while preserving their folder paths. `index.html` must be directly in the repository root, not inside a second nested project folder.
4. Commit and let Vercel deploy.

If the browser uploader does not preserve directory paths for your browser/session, use the single-file entrypoint method above; it avoids the folder-upload issue.

## Vercel static settings

- Framework Preset: Other
- Root Directory: `.`
- Build Command: empty
- Output Directory: `.`
- Install Command: empty

No server-side API or runtime dependency is required.
