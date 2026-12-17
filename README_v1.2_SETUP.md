# PROJECT AWAKENING v1.2 — Private Single-User Cloud

This build keeps GitHub Pages as the PWA frontend and adds Google sign-in + Cloud Firestore sync. It is designed for one owner only.

## Important architecture
- GitHub Pages: public static app files only. Do not place private records, passwords, service-account keys, or API secrets in this repository.
- Firebase Authentication: Google sign-in.
- Cloud Firestore: one private state document under `users/{UID}/private/state`.
- Firestore Security Rules: hard-lock access to the owner's Firebase Authentication UID. The frontend UID check is only a usability check; the rules are the actual access control.
- The previous v1.1 localStorage state is imported automatically on the first successful sign-in if the cloud state document does not exist. After successful import, the old `awakening_v01_state` localStorage key is removed from that browser.
- Data is not persistently cached in localStorage in this build. An internet connection is required to load/save cloud data. Do not expect offline editing/sync yet.

## 1. Create a Firebase project (free Spark plan)
1. Open https://console.firebase.google.com/ and create a project named `project-awakening` (or another name).
2. Keep the project on the **Spark** plan. Do not add billing or upgrade to Blaze for this setup.
3. In Project Overview, add a **Web app**. Register it as `Hunter System Web`.
4. Copy the Firebase web config values (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`). These web config values are identifiers, not database access secrets; access is protected by Auth and Firestore Rules.

## 2. Enable Google sign-in
1. Firebase Console → Build → Authentication → Get started.
2. Sign-in method → Google → Enable → Save.
3. Authentication → Settings → Authorized domains. Add `raihanrhiduan97-oss.github.io` if it is not already listed.

## 3. Create Firestore
1. Firebase Console → Build → Firestore Database → Create database.
2. Choose **Production mode**.
3. Choose a region close to Malaysia if available (for example, Singapore if offered). Region cannot easily be changed later.
4. Create the database. Do not add any public test rules.

## 4. Add the frontend configuration
1. Open `firebase-config.js` in the repository.
2. Replace each `REPLACE_...` value with the web app config from Step 1.
3. Leave `AWAKENING_OWNER_UID` temporarily as `REPLACE_WITH_YOUR_FIREBASE_AUTH_UID`.
4. Commit and push/upload the updated files to the root of the existing `project-awakening` GitHub repository.

## 5. Get your Firebase Auth UID
1. Open the GitHub Pages app and tap **Continue with Google**.
2. Sign in with the Google account you intend to use only for Hunter System.
3. The login screen will display your UID while keeping you signed in. Open Firebase Console → Authentication → Users.
4. Find the Google account and copy its **User UID**.
5. Put that UID into `AWAKENING_OWNER_UID` in `firebase-config.js` and commit the change.

## 6. Lock Firestore to your UID
1. Firebase Console → Firestore Database → Rules.
2. Replace `YOUR_FIREBASE_AUTH_UID` in `firestore.rules` with the exact same UID.
3. Publish the rules.
4. Reload the GitHub Pages app and sign in again.

The only permitted document path is `users/<your-uid>/private/state`. All other Firestore paths are denied. Never use `allow read, write: if true` or broad `request.auth != null` rules.

## 7. Verify
- Sign in with the authorised Google account: app should load.
- Sign in with a different Google account: app should reject it.
- Check Firestore Data: one state document should appear under `users/<uid>/private/state`.
- Check the document is inaccessible when signed out or signed in as another account.
- Use Settings → Export backup to download a JSON backup.

## Data and privacy notes
- Firebase web config is visible in the browser and in the public GitHub repository. That is expected. Never put service-account JSON, private keys, OAuth client secrets, or passwords in the frontend.
- Firestore Rules are the security boundary. The UID check in the JavaScript is not sufficient on its own.
- The previous localStorage copy is removed after a successful first migration, but the browser may retain old cached app assets until refreshed. The migration does not delete any downloaded/exported backup files.
- Cloud Firestore document size is limited. This app stops cloud writes before the 1 MiB document limit; very large mission evidence images should not be stored in the state document.
- Firebase Spark has free quotas, not unlimited capacity. If a quota is exceeded, service can be paused until the next quota period. Review current pricing/quotas in Firebase Console.
- This is a personal-use security setup, not a formal security audit. Keep the Google account protected with a strong password and 2-Step Verification.

## Troubleshooting
- `auth/unauthorized-domain`: add the exact GitHub Pages hostname under Authentication → Settings → Authorized domains.
- `Missing or insufficient permissions`: UID in `firebase-config.js` and `firestore.rules` do not match, or the rules were not published.
- Google sign-in does not return: allow pop-ups/redirects and third-party sign-in for Firebase/Google in the browser; then retry.
- Data does not sync: check the Cloud status at the top of the app and browser internet connection.
