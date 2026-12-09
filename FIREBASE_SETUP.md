# InkShelf: connect Firebase to your existing GitHub Pages site

Your site stays at https://mstarcrio.github.io/Inkshelf-Library/

## BEFORE UPLOADING: Back up

On the existing InkShelf website on your Mac, open Settings and click Export JSON. Keep the file outside your repository (Documents, iCloud Drive or external disk).

## 1. Firebase console

1. Visit https://console.firebase.google.com/ and create a project named InkShelf (Spark/free; Analytics not needed).
2. In **Build > Firestore Database**, create a **Standard** database. Select a region, then **Start in production mode**.
3. In **Build > Authentication > Sign-in method**, enable **Email/Password**.
4. In **Authentication > Users**, choose **Add user**. Enter **your own email and a strong NEW password**. Do not use your Google or GitHub password, and never put this password in a GitHub file.
5. In **Authentication > Settings > Authorized domains**, add `mstarcrio.github.io` (the hostname, no `https://` or `/Inkshelf-Library/`). If it is already listed, do not add it again.
6. In **Firestore Database > Rules**, paste the entire contents of `firestore.rules`, then click **Publish**. These rules permit access to `users/{your UID}/library/*` only when signed in as that exact user.
7. Return to **Project overview > Project settings > General**. Under **Your apps**, register a **Web** app (`</>`), nickname `InkShelf Web`. Firebase Hosting is NOT needed; uncheck/skip it.
8. Copy Firebase's `firebaseConfig` object values into `firebase-config.js` (apiKey, authDomain, projectId, appId, plus any other config fields Firebase provides). Do not paste the surrounding `const firebaseConfig =` text. Never add an admin service account key or password.

## 2. Update the SAME GitHub repository

1. In https://github.com/mstarcrio/Inkshelf-Library click **Add file > Upload files**.
2. Drag **all the files inside** this ZIP archive (not the ZIP itself). Include `index.html`, `app.js`, `styles.css`, `firebase-config.js`, `firebase-sync.js`, and `.nojekyll`.
3. Commit changes to the existing `main` branch. If prompted to replace files, confirm. GitHub Pages will publish the update automatically.
4. Open your existing URL in Safari or Chrome.

## 3. Initial sync: Mac FIRST, iPhone SECOND

1. On your Mac, open **Settings > Cloud sync**. Log in with the email/password you created in Firebase Authentication.
2. Make sure your manga appear in this Mac browser. Click **Upload this device's library to cloud**. Confirm. This initializes the cloud with your existing collection.
3. On your iPhone, open InkShelf at the same site. Go to Settings and log in with the **same** account. Click **Use cloud library on this device**.
4. Test a chapter update on one device; it should appear on the other device with both open and connected.

## Notes / safety

- **Never delete the original GitHub repo.** Continue using GitHub Pages.
- The Firebase web config is public by design. Your login password and admin keys are private. Rules are the protection.
- Local browser backups continue. Edits are queued to Firebase while online. For offline edits, reconnect and verify syncing before using another device.
- This lightweight personal sync version stores the whole library in one Firestore document. Firestore has a 1 MiB document limit; this app rejects unusually large libraries (~850 KiB). Make JSON backups.
- The last saved snapshot wins if you edit on two devices at nearly the same time; do not edit the same title simultaneously.
- Reset library, restoring a JSON backup, or manually uploading a device library while cloud sync is active can overwrite cloud data. Export backup first.
- If your existing GitHub repo has changed since the original InkShelf package, compare files before uploading rather than blindly overwriting newer customizations.
- Firebase must be reachable for initial sign-in and active cloud syncing. If a request fails, a local copy remains in localStorage; check the sync state before using another device.
