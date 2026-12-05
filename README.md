# Stats tracker

Track GAA match stats live from the sideline. An installable web app that works offline; all data stays on the phone.

## Files
- `index.html`, `styles.css`, `app.js`: the app (same as the original Stats tracker artifact)
- `manifest.webmanifest`, `icons/`: name and icon for "Add to Home Screen"
- `sw.js`: offline support. **Bump `VERSION` in `sw.js` whenever any file changes**, or phones keep the old copy.

## Run locally
`python3 -m http.server 8000` in this folder, then open http://localhost:8000

## Install on a phone
- iPhone (Safari): Share, then Add to Home Screen
- Android (Chrome): menu, then Install app
