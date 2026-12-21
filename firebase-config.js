// Firebase web configuration is public by design. Firestore Security Rules protect the data.
// Replace values from Firebase Console > Project settings > Your apps.
window.AWAKENING_FIREBASE_CONFIG = {
  apiKey: "REPLACE_API_KEY",
  authDomain: "REPLACE_PROJECT_ID.firebaseapp.com",
  projectId: "REPLACE_PROJECT_ID",
  storageBucket: "REPLACE_PROJECT_ID.appspot.com",
  messagingSenderId: "REPLACE_SENDER_ID",
  appId: "REPLACE_APP_ID"
};
// Copy your Firebase Authentication UID here after the first Google sign-in.
// This value is not a secret; the same UID must be enforced in Firestore Security Rules.
window.AWAKENING_OWNER_UID = "pupm7J9MJ4b1Mn0JgMmcX0bvHoT2";
