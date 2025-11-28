
import 'server-only';
import { initializeApp, getApp, getApps, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { firebaseConfig } from './config';

// This is a server-only file.

let app: App;
let auth: Auth;
let firestore: Firestore;

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  : undefined;

function initializeFirebase() {
  if (getApps().length === 0) {
    app = initializeApp({
      credential: {
        projectId: firebaseConfig.projectId,
        clientEmail: serviceAccount.client_email,
        privateKey: serviceAccount.private_key,
      },
      databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`,
    });
  } else {
    app = getApp();
  }
  auth = getAuth(app);
  firestore = getFirestore(app);
  return { app, auth, firestore };
}

export { initializeFirebase };
