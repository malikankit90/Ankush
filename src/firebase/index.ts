
import {initializeApp, getApp, getApps, type FirebaseApp} from 'firebase/app';
import {getAuth, type Auth} from 'firebase/auth';
import {getFirestore, type Firestore} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import {firebaseConfig} from './config';

let app: FirebaseApp;
let auth: Auth;
let firestore: Firestore;
let storage: FirebaseStorage;

function initializeFirebase() {
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }
  auth = getAuth(app);
  firestore = getFirestore(app);
  storage = getStorage(app);
  return {app, auth, firestore, storage};
}

// Export the initialization function
export {initializeFirebase};

// Export hooks and providers
export * from './provider';
export * from './client-provider';
export * from './auth/use-user';
