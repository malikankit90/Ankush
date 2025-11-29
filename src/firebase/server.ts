
import 'server-only';
import { initializeApp, getApp, getApps, type App, type ServiceAccount, cert } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { firebaseConfig } from './config';

// This is a server-only file.

let app: App;
let auth: Auth;
let firestore: Firestore;

const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;

function initializeFirebase() {
  if (!serviceAccountString) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT environment variable is not set. Please add it to your .env file.');
  }
  
  const serviceAccount: ServiceAccount = JSON.parse(serviceAccountString);

  if (getApps().length === 0) {
    app = initializeApp({
      credential: cert(serviceAccount),
      databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`,
      projectId: firebaseConfig.projectId,
    });
  } else {
    app = getApp();
  }
  auth = getAuth(app);
  firestore = getFirestore(app);
  return { app, auth, firestore };
}

export { initializeFirebase };
