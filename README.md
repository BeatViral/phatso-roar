# PHATSO Roar

PHATSO Roar is a PHATSO-branded listening layer for online video. A user pastes a supported YouTube URL, the app extracts the YouTube video ID, loads the official YouTube embedded player, controls the YouTube player volume through a large PHATSO Loudness control, and generates shareable PHATSO Roar links plus iframe embed code.

## What It Does

- Loads YouTube videos with the official YouTube IFrame Player API.
- Supports `?v=VIDEO_ID` share links and optional `&vol=80` starting volume.
- Provides a full PHATSO-style landing page, player wrapper, Roar amount slider, mute/unmute, reset, Roar link copy, and embed code copy.
- Supports `&embed=1` compact embed mode.
- Runs as a static site with no backend, no database, no build system, and no package manager.

## Deploy On GitHub Pages

1. Create a new GitHub repository for this standalone product.
2. Add `index.html`, `styles.css`, `app.js`, and `README.md` to the repository root.
3. Commit and push the files.
4. In GitHub, open the repository settings.
5. Go to Pages.
6. Choose the branch you want to publish, usually `main`, and select the repository root.
7. Save. GitHub Pages will publish the PHATSO Roar site.

## Compliance Note

PHATSO Roar only uses the official YouTube embedded player and the official YouTube IFrame Player API. It does not download, extract, separate, isolate, intercept, or process YouTube audio/video streams. The loudness control only calls the YouTube player volume API through `player.setVolume(value)`, and mute/unmute only uses `player.mute()` and `player.unMute()`.

## Future Roadmap

1. PHATSO Leveller DAW plugin
2. PHATSO Roar web player
3. PHATSO Leveller Chrome extension using user-activated tab audio capture
4. PHATSO creator-platform licensing/bundle pathway
