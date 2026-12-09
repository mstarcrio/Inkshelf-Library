# InkShelf — Firebase Cloud Sync Edition

Personal manga tracker with AniList/MAL search, collection management, local JSON backups and optional Firebase login + cloud syncing.

**Start with `FIREBASE_SETUP.md`.**

## Files

- `index.html`, `styles.css`, `app.js`: website
- `firebase-config.js`: *fill in your Firebase web app config before uploading*
- `firebase-sync.js`: Firebase Authentication and Firestore sync bridge
- `firestore.rules`: paste into Firebase Firestore > Rules and Publish
- `FIREBASE_SETUP.md`: step-by-step guide
- `.nojekyll`: GitHub Pages static site setting

The library still works with local storage even if Firebase isn't configured.
