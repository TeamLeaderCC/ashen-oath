# Upload ASHEN OATH 0.7.0 using GitHub in a browser

## Quick deploy (recommended)
1. Extract this ZIP on your computer.
2. Open `dist/ASHEN-OATH-0.7.0-standalone.html`.
3. Rename a copy to `index.html`.
4. Open the repository `TeamLeaderCC/ashen-oath` on GitHub and stay at the repository root.
5. Choose **Add file → Upload files** and upload the new `index.html`.
6. Commit to branch `main` with message `Release ASHEN OATH 0.7.0 Oathbound Edition`.
7. Wait for the Vercel deployment to report **Ready**. Then open the site and hard-refresh with `Ctrl + Shift + R`.
8. Confirm the header shows `v0.7.0 · OATHBOUND EDITION`.

The standalone HTML embeds CSS, JavaScript, arena art, title art, and all 0.7.0 motion/VFX atlases. It is a single-file deploy. Keep the existing modular folders in the repository; do not delete them.

## Full source upload
If you want the complete maintainable source in GitHub, extract the `ashen-oath-0.7.0` folder and upload its **contents** to the repository root, preserving `assets/`, `css/`, `data/`, `docs/`, `js/`, `scripts/`, `tests/` and `dist/`. Do not upload the outer folder as an extra nested level. `index.html` must remain at the repository root.

The archive itself is not a Vercel source root; upload its extracted files/folders.
